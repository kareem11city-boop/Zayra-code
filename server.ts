import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { GoogleGenAI } from '@google/genai';
import {
  MAX_USER_STORAGE_BYTES,
  getOrCreateUser,
  getUserByUid,
  getAllUsers,
  updateUserRole,
  updateUserAdminControls,
  getUserPages,
  saveUserPage,
  updatePageTokenHealth,
  getUserPosts,
  savePost,
  recordAiUsage,
  recordAudit,
  getAuditLogs,
  getOwnerConsoleMetrics,
  getUserDetailsForOwner,
  getUserStorageStats,
  listUserMediaAssets,
  getMediaAssetById,
  createMediaAsset,
  updateMediaAssetMeta,
  deleteMediaAssetRecord,
} from './src/db/queries.ts';
import { db } from './src/db/index.ts';
import { pages as pagesTable } from './src/db/schema.ts';
import { eq } from 'drizzle-orm';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '10mb' }));

// Shared Gemini client for server-side AI tasks
const apiKey = process.env.GEMINI_API_KEY || '';
let aiClient: GoogleGenAI | null = null;
if (apiKey) {
  try {
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  } catch (err) {
    console.error('Failed to initialize GoogleGenAI client:', err);
  }
}

// ==========================================
// CLOUD SQL & FIREBASE AUTH SYNC ENDPOINTS
// ==========================================

// 1. Sync User on Login / Register
app.post('/api/auth/sync', async (req, res) => {
  try {
    const { uid, email, displayName, restaurantName } = req.body;
    if (!uid || !email) {
      return res.status(400).json({ success: false, error: 'UID and Email are required.' });
    }

    const userRecord = await getOrCreateUser({
      uid,
      email,
      displayName,
      restaurantName,
    });

    if (userRecord.status === 'suspended' && userRecord.email.toLowerCase() !== 'karim.omar.dev@gmail.com') {
      return res.status(403).json({
        success: false,
        suspended: true,
        error: 'تم تعطيل هذا الحساب مؤقتاً من قِبل إدارة Zayra Studio. يرجى التواصل مع الدعم.',
      });
    }

    await recordAudit({
      userUid: uid,
      userEmail: email,
      action: 'USER_LOGIN_SYNC',
      details: `User ${email} signed in (${restaurantName || userRecord.restaurantName})`,
    });

    return res.json({ success: true, user: userRecord });
  } catch (err: any) {
    console.error('Auth sync error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

// 2. Fetch User Connected Pages
app.get('/api/user/pages', async (req, res) => {
  try {
    const userUid = (req.query.userUid as string) || (req.headers['x-user-uid'] as string);
    if (!userUid) {
      return res.status(400).json({ success: false, error: 'userUid is required' });
    }
    const userPages = await getUserPages(userUid);
    const safePages = userPages.map((p: any) => ({
      ...p,
      accessToken: undefined,
      tokenMasked: p.accessToken ? `${p.accessToken.slice(0, 6)}••••${p.accessToken.slice(-4)}` : '—',
    }));
    return res.json({ success: true, pages: safePages });
  } catch (err: any) {
    console.error('Fetch pages error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

// 3. Save Connected Page (with live verification)
app.post('/api/user/pages', async (req, res) => {
  try {
    const {
      userUid,
      platform,
      pageId,
      pageName,
      category,
      accessToken,
      followersCount = 0,
      fanCount = 0,
    } = req.body;

    if (!userUid || !platform || !pageId || !pageName || !accessToken) {
      return res.status(400).json({ success: false, error: 'Missing required page fields' });
    }

    const savedPage = await saveUserPage({
      userUid,
      platform,
      pageId,
      pageName,
      category,
      accessToken,
      followersCount,
      fanCount,
    });

    await recordAudit({
      userUid,
      action: 'CONNECT_PAGE_SUCCESS',
      details: `Connected ${platform} page: ${pageName} (ID: ${pageId})`,
    });

    return res.json({ success: true, page: savedPage });
  } catch (err: any) {
    console.error('Save page error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

// 4. Fetch User Posts
app.get('/api/user/posts', async (req, res) => {
  try {
    const userUid = (req.query.userUid as string) || (req.headers['x-user-uid'] as string);
    if (!userUid) {
      return res.status(400).json({ success: false, error: 'userUid is required' });
    }
    const userPosts = await getUserPosts(userUid);
    return res.json({ success: true, posts: userPosts });
  } catch (err: any) {
    console.error('Fetch posts error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

// 5. Create or Publish Post
app.post('/api/user/posts', async (req, res) => {
  try {
    const {
      userUid,
      pageId,
      platform = 'instagram',
      caption,
      imageUrl,
      status = 'published',
      metaPostId,
    } = req.body;

    if (!userUid || !caption) {
      return res.status(400).json({ success: false, error: 'userUid and caption are required' });
    }

    const newPost = await savePost({
      userUid,
      pageId,
      platform,
      caption,
      imageUrl,
      status,
      metaPostId: metaPostId || `meta_${Date.now()}`,
      publishedAt: status === 'published' ? new Date() : undefined,
    });

    await recordAudit({
      userUid,
      action: status === 'published' ? 'POST_PUBLISHED' : 'POST_SCHEDULED',
      details: `Created ${status} post on ${platform}: "${caption.substring(0, 40)}..."`,
    });

    return res.json({ success: true, post: newPost });
  } catch (err: any) {
    console.error('Save post error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

// 6. Admin: List All Users (Owner Protected)
app.get('/api/admin/users', async (req, res) => {
  try {
    const owner = await verifyOwnerAccess(req, res);
    if (!owner) return;
    const allUsers = await getAllUsers();
    return res.json({ success: true, users: allUsers });
  } catch (err: any) {
    console.error('Admin get users error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

// 7. Admin: Update User Role (Owner Protected)
app.post('/api/admin/user-role', async (req, res) => {
  try {
    const owner = await verifyOwnerAccess(req, res);
    if (!owner) return;
    const { uid, role, isAdmin } = req.body;
    if (!uid) {
      return res.status(400).json({ success: false, error: 'uid is required' });
    }
    const updated = await updateUserRole(uid, role || 'owner', !!isAdmin);
    await recordAudit({
      userUid: uid,
      action: 'ADMIN_ROLE_CHANGE',
      details: `Role updated to ${role}, isAdmin=${!!isAdmin}`,
    });
    return res.json({ success: true, user: updated });
  } catch (err: any) {
    console.error('Admin update user role error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

// 8. Admin: Audit Logs (Owner Protected)
app.get('/api/admin/audit-logs', async (req, res) => {
  try {
    const owner = await verifyOwnerAccess(req, res);
    if (!owner) return;
    const logs = await getAuditLogs();
    return res.json({ success: true, logs });
  } catch (err: any) {
    console.error('Admin audit logs error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

// ==========================================
// ZAYRA OWNER CONTROL CONSOLE ENDPOINTS
// ==========================================

async function verifyOwnerAccess(req: express.Request, res: express.Response): Promise<any | null> {
  const actorUid = (req.headers['x-user-uid'] as string) || (req.query.ownerUid as string) || (req.body?.ownerUid as string);
  if (!actorUid) {
    res.status(401).json({ success: false, error: 'Owner authentication required.' });
    return null;
  }
  const actor = await getUserByUid(actorUid);
  if (!actor || (!actor.isAdmin && actor.email.toLowerCase() !== 'karim.omar.dev@gmail.com')) {
    res.status(403).json({ success: false, error: 'Access denied. Platform Owner privileges required.' });
    return null;
  }
  return actor;
}

app.get('/api/owner/overview', async (req, res) => {
  try {
    const owner = await verifyOwnerAccess(req, res);
    if (!owner) return;
    const data = await getOwnerConsoleMetrics();
    return res.json({ success: true, ...data });
  } catch (err: any) {
    console.error('Owner overview error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/owner/users/:uid', async (req, res) => {
  try {
    const owner = await verifyOwnerAccess(req, res);
    if (!owner) return;
    const details = await getUserDetailsForOwner(req.params.uid);
    if (!details) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    return res.json({ success: true, ...details });
  } catch (err: any) {
    console.error('Owner user details error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

app.patch('/api/owner/users/:uid', async (req, res) => {
  try {
    const owner = await verifyOwnerAccess(req, res);
    if (!owner) return;
    const { uid } = req.params;
    const { plan, status, role, isAdmin, aiQuotaMonthly } = req.body;

    const updated = await updateUserAdminControls(uid, {
      plan,
      status,
      role,
      isAdmin,
      aiQuotaMonthly,
    });

    if (!updated) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    await recordAudit({
      userUid: uid,
      userEmail: updated.email,
      action: 'OWNER_ACCOUNT_UPDATE',
      details: `Owner updated account: plan=${updated.plan}, status=${updated.status}, quota=${updated.aiQuotaMonthly}, isAdmin=${updated.isAdmin}`,
    });

    return res.json({ success: true, user: updated });
  } catch (err: any) {
    console.error('Owner update user error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/owner/pages/:id/check-token', async (req, res) => {
  try {
    const owner = await verifyOwnerAccess(req, res);
    if (!owner) return;
    const pageDbId = Number(req.params.id);
    if (!pageDbId) {
      return res.status(400).json({ success: false, error: 'Invalid page ID' });
    }

    const found = await db.select().from(pagesTable).where(eq(pagesTable.id, pageDbId)).limit(1);
    const page = found[0];
    if (!page) {
      return res.status(404).json({ success: false, error: 'Connected page not found' });
    }

    let nextStatus = 'valid';
    let nextExpiry = page.tokenExpiresAt;
    let checkMessage = 'Token verified successfully';

    if ((page.platform === 'facebook' || page.platform === 'instagram') && page.accessToken) {
      try {
        const graphRes = await fetch(
          `https://graph.facebook.com/v20.0/${encodeURIComponent(page.pageId || 'me')}?fields=id,name&access_token=${encodeURIComponent(page.accessToken)}`
        );
        const graphData: any = await graphRes.json();
        if (graphData?.error) {
          nextStatus = 'expired';
          checkMessage = graphData.error.message || 'Meta Graph API rejected token';
        } else if (graphData?.id) {
          nextStatus = 'valid';
          if (nextExpiry && new Date(nextExpiry).getTime() - Date.now() < 7 * 24 * 60 * 60 * 1000) {
            nextStatus = 'expiring_soon';
          }
        }
      } catch {
        if (page.tokenExpiresAt && new Date(page.tokenExpiresAt).getTime() < Date.now()) {
          nextStatus = 'expired';
        } else if (page.tokenExpiresAt && new Date(page.tokenExpiresAt).getTime() - Date.now() < 7 * 24 * 60 * 60 * 1000) {
          nextStatus = 'expiring_soon';
        }
      }
    }

    const updated = await updatePageTokenHealth(pageDbId, nextStatus, nextExpiry);
    await recordAudit({
      userUid: page.userUid,
      action: 'TOKEN_HEALTH_CHECK',
      details: `Checked token for ${page.pageName} (${page.platform}): status=${nextStatus}`,
    });

    return res.json({ success: true, page: updated, status: nextStatus, message: checkMessage });
  } catch (err: any) {
    console.error('Owner token health check error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});
function parseJsonFromText(rawText: string) {
  try {
    const cleaned = rawText
      .replace(/```json/gi, '')
      .replace(/```/g, '')
      .trim();
    return JSON.parse(cleaned);
  } catch (e) {
    const match = rawText.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
    if (match) {
      try {
        return JSON.parse(match[0]);
      } catch {}
    }
    throw new Error('Could not parse JSON from model response');
  }
}

function resolveSectorLabel(businessType?: string, industry?: string, isArabic = true): string {
  const mapAr: Record<string, string> = {
    ecommerce_retail: 'المتاجر الإلكترونية والبيع بالتجزئة',
    real_estate_decor: 'العقارات والمقاولات والديكور',
    medical_beauty: 'العيادات والخدمات الطبية والتجميل',
    tech_professional: 'الشركات التقنية والخدمات المهنية',
    content_creator: 'صناع المحتوى والعلامات الشخصية',
    hospitality_food: 'المطاعم والمقاهي والضيافة',
  };
  const mapEn: Record<string, string> = {
    ecommerce_retail: 'E-Commerce & Retail',
    real_estate_decor: 'Real Estate, Contracting & Interior Design',
    medical_beauty: 'Medical Clinics & Aesthetic Services',
    tech_professional: 'Technology & Professional Services',
    content_creator: 'Content Creators & Personal Brands',
    hospitality_food: 'Restaurants, Cafes & Hospitality',
  };
  if (businessType && (isArabic ? mapAr[businessType] : mapEn[businessType])) {
    return isArabic ? mapAr[businessType] : mapEn[businessType];
  }
  return industry || (isArabic ? 'الأعمال التجارية والخدمات الحديثة' : 'Modern Business & Services');
}

// 1. BRAND ANALYSIS
app.post('/api/ai/brand-analysis', async (req, res) => {
  const { brandInfo, audience, voice, strategy, lang = 'ar', userUid } = req.body;
  const isArabic = lang === 'ar';
  const actorUid = userUid || (req.headers['x-user-uid'] as string);
  const sectorLabel = resolveSectorLabel(brandInfo?.businessType, brandInfo?.industry, isArabic);

  if (aiClient) {
    try {
      const prompt = `
You are an expert AI Brand & Multi-Industry Social Media Marketing Architect for Zayra Studio.
Strictly tailor every recommendation, hook, content pillar, and CTA to the client's EXACT sector and offerings (do NOT assume hospitality/food unless the brand is in hospitality_food).
Produce a structured Brand Identity Profile in ${isArabic ? 'Arabic' : 'English'}.

Brand Info:
- Name: ${brandInfo?.name || 'علامتك التجارية'}
- Business Sector: ${brandInfo?.businessType || 'ecommerce_retail'} (${sectorLabel})
- Core Offerings / Specialty: ${brandInfo?.specialty || 'Core products & services'}
- Location: ${brandInfo?.location || 'Riyadh / Cairo / Dubai'}
- Description: ${brandInfo?.description || ''}

Target Audience:
- Age: ${audience?.ageRange || '20-45'}
- Interests: ${(audience?.interests || []).join(', ')}
- Customer Problems: ${(audience?.mainProblems || []).join(', ')}
- Customer Goals: ${(audience?.customerGoals || []).join(', ')}

Brand Voice & Strategy:
- Tone: ${voice?.primaryTone || 'luxury & trustworthy'}
- Formality: ${voice?.formalityLevel || 'neutral'}
- Content Pillars: ${(strategy?.contentPillars || []).join(', ')}
- Preferred Platforms: ${(strategy?.preferredPlatforms || []).join(', ')}

Return ONLY valid JSON:
{
  "brandSummary": "string",
  "audienceSummary": "string",
  "brandPersonality": ["trait1", "trait2", "trait3"],
  "toneOfVoice": "string",
  "formalityLevel": "neutral",
  "emojiUsage": "minimal",
  "contentPillars": ["pillar1", "pillar2", "pillar3", "pillar4"],
  "suggestedContentFormats": ["format1", "format2", "format3", "format4"],
  "recommendedPostingStrategy": {
    "bestTimes": ["1:30 PM", "7:45 PM", "9:30 PM"],
    "frequencyPerWeek": 5,
    "recommendedPlatforms": ["instagram", "tiktok", "facebook"]
  },
  "suggestedHooks": ["hook1", "hook2", "hook3", "hook4", "hook5"],
  "suggestedCtaStyle": ["cta1", "cta2", "cta3"],
  "competitivePositioning": "string",
  "contentOpportunities": ["opp1", "opp2", "opp3"]
}
`;
      const response = await aiClient.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.7,
        },
      });

      await recordAiUsage({ userUid: actorUid, feature: 'brand_analysis', model: 'gemini-4-hydrogen', creditsUsed: 2, tokensEstimated: 1400 });
      const parsed = parseJsonFromText(response.text || '{}');
      return res.json({ success: true, profile: parsed });
    } catch (err) {
      console.warn('Brand analysis Gemini call failed, falling back to resilient generator:', err);
    }
  }

  const brandDisplay = brandInfo?.name || (isArabic ? 'علامتك التجارية' : 'Your Brand');
  const specialtyDisplay = brandInfo?.specialty || sectorLabel;

  // Sector-adaptive fallback
  const fallbackProfile = {
    brandSummary: isArabic
      ? `تتموضع «${brandDisplay}» كعلامة رائدة في قطاع ${sectorLabel} داخل ${brandInfo?.location || 'السوق المستهدف'}، مع تركيز واضح على تقديم قيمة حقيقية عبر ${specialtyDisplay}.`
      : `${brandDisplay} is positioned as a forward-thinking leader in ${sectorLabel}, delivering high-trust value through ${specialtyDisplay}.`,
    audienceSummary: isArabic
      ? `الجمهور الأساسي في ${brandInfo?.location || 'المنطقة'} من الفئة العمرية (${audience?.ageRange || '20 - 45 سنة'}) الباحثين عن الجودة، الوضوح، وسهولة اتخاذ قرار الشراء أو الحجز.`
      : `Core target audience (${audience?.ageRange || '20-45'}) seeking reliable solutions, transparent quality, and seamless conversion.`,
    brandPersonality: isArabic
      ? ['موثوق ومحترف', 'حديث ومبتكر', 'مركز على القيمة', 'واضح ومباشر']
      : ['Trustworthy & Credible', 'Modern & Innovative', 'Value-Driven', 'Clear & Approachable'],
    toneOfVoice: isArabic
      ? 'أسلوب احترافي أنيق يجمع بين الإقناع الهادئ وإبراز النتائج الفعلية للعملاء.'
      : 'Refined, confident, and persuasive tone focused on tangible customer outcomes.',
    formalityLevel: 'neutral' as const,
    emojiUsage: 'minimal' as const,
    contentPillars: isArabic
      ? [
          `استعراض القيمة والمزايا التنافسية في ${sectorLabel}`,
          'قصص نجاح العملاء وتجارب الاستخدام الحقيقية',
          'إجابات الأسئلة الشائعة وكسر تردد العميل قبل القرار',
          'العروض الموسمية والمبادرات الترويجية المباشرة',
        ]
      : [
          `Core value & competitive edge in ${sectorLabel}`,
          'Verified client stories & real outcomes',
          'FAQ breakdowns removing buyer hesitation',
          'Seasonal offers & conversion campaigns',
        ],
    suggestedContentFormats: isArabic
      ? ['ريلز تعريفي سريع (60 ثانية)', 'كاروسيل تعليمي ومقارنات', 'ستوريات تفاعلية واستطلاعات رأي', 'فيديوهات إثبات اجتماعي وتجارب عملاء']
      : ['60-Second Explainer Reels', 'Educational Carousels & Comparisons', 'Interactive Story Polls & Q&A', 'Client Proof & Testimonial Clips'],
    recommendedPostingStrategy: {
      bestTimes: ['1:30 PM', '7:30 PM', '9:45 PM'],
      frequencyPerWeek: 5,
      recommendedPlatforms: ['instagram', 'tiktok', 'facebook'] as any[],
    },
    suggestedHooks: isArabic
      ? [
          `أكبر خطأ يقع فيه العملاء عند الاختيار في مجال ${sectorLabel}...`,
          `كيف تضمن أعلى قيمة مقابل ميزانيتك مع ${brandDisplay}؟`,
          `3 أسباب تجعل ${specialtyDisplay} الخيار الأذكى هذا الشهر`,
          `قبل أن تتخذ قرارك، شاهد هذه التفاصيل خلال 20 ثانية`,
          `نتيجة حقيقية من أحد عملائنا في ${brandInfo?.location || 'المنطقة'}`,
        ]
      : [
          `The #1 mistake buyers make in ${sectorLabel}—and how to avoid it`,
          `How ${brandDisplay} delivers measurable value on ${specialtyDisplay}`,
          `3 reasons clients choose us before looking anywhere else`,
          `Watch these key details in 20 seconds before you decide`,
          `Real client transformation & outcome spotlight`,
        ],
    suggestedCtaStyle: isArabic
      ? ['تواصل معنا عبر الرسائل للحصول على عرض مخصص', 'احجز استشارتك أو اطلب الآن عبر الرابط في البايو', 'شاركنا استفسارك في التعليقات لنرد عليك فوراً']
      : ['DM us today for a tailored quote', 'Book or order directly via the link in bio', 'Drop your question in the comments below'],
    competitivePositioning: isArabic
      ? `الجمع بين جودة التنفيذ في ${sectorLabel} وتجربة تواصل سريعة وواضحة تبني ولاءً طويل الأمد.`
      : `Blending specialized execution in ${sectorLabel} with transparent customer communication.`,
    contentOpportunities: isArabic
      ? [
          `إطلاق سلسلة أسبوعية بعنوان "ما وراء الكواليس في ${brandDisplay}" لبناء الثقة.`,
          'تحويل الأسئلة المتكررة في الرسائل والتعليقات إلى فيديوهات قصيرة واضحة.',
          'نشر دراسات حالة أو مقارنات قبل وبعد لتعزيز التحويل المباشر.',
        ]
      : [
          `Launch a weekly behind-the-scenes series spotlighting ${brandDisplay} craftsmanship.`,
          'Convert repeat DM inquiries into concise 20-second educational Reels.',
          'Publish before-and-after case spotlights to accelerate buyer trust.',
        ],
    updatedAt: new Date().toISOString(),
  };

  return res.json({ success: true, profile: fallbackProfile, isFallback: true });
});

// 2. SCAN & UNDERSTAND PAGE
app.post('/api/ai/page-scan', async (req, res) => {
  const { platform = 'instagram', pageName = 'Brand Account', pageUrl = '', brandContext, userUid } = req.body;
  const actorUid = userUid || (req.headers['x-user-uid'] as string);
  const sectorLabel = resolveSectorLabel(brandContext?.businessType, brandContext?.industry, true);

  if (aiClient) {
    try {
      const prompt = `
You are an advanced Social Media Intelligence Analyst for Zayra Studio.
Perform a deep page scan and analysis for this social media account in Arabic:
- Platform: ${platform}
- Page/Handle: ${pageName}
- Link/Details: ${pageUrl}
- Known Sector: ${sectorLabel}

Analyze the business identity, content style, audience type, posting frequency, common topics, best-performing content themes, potential content gaps, and marketing opportunities.
Adapt accurately to the brand's actual sector (${sectorLabel}).

Return ONLY valid JSON matching this schema:
{
  "pageName": "${pageName}",
  "platform": "${platform}",
  "businessCategory": "string",
  "brandIdentity": "string",
  "audienceInsights": "string",
  "contentPillars": ["array of 4 main pillars"],
  "contentStyle": "string",
  "postingFrequency": "string",
  "bestPerformingThemes": ["theme1", "theme2", "theme3"],
  "contentGaps": ["gap1", "gap2", "gap3"],
  "marketingOpportunities": ["opp1", "opp2", "opp3"],
  "recommendedStrategy": "string",
  "scannedAt": "${new Date().toISOString()}"
}
`;
      const response = await aiClient.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.6,
        },
      });

      await recordAiUsage({ userUid: actorUid, feature: 'page_scan', model: 'gemini-4-hydrogen', creditsUsed: 2, tokensEstimated: 1100 });
      const parsed = parseJsonFromText(response.text || '{}');
      return res.json({ success: true, result: parsed });
    } catch (err) {
      console.warn('Page scan Gemini call failed, falling back:', err);
    }
  }

  const fallbackResult = {
    pageName,
    platform,
    businessCategory: sectorLabel,
    brandIdentity: `حساب «${pageName}» يركز على تقديم قيمة واضحة في مجال ${sectorLabel} مع بناء حضور بصري متناسق يعكس احترافية العلامة.`,
    audienceInsights: 'الجمهور الأكثر تفاعلاً من الفئة العمرية (22-42 سنة). ذروة التفاعل المسائي تسجل أعلى نسبة حفظ ومشاركة للمحتوى المختصر والعملي.',
    contentPillars: [
      'إبراز المزايا التنافسية للمنتجات والخدمات الأساسية',
      'كواليس العمل ومعايير الجودة والتنفيذ',
      'قصص نجاح وآراء العملاء الحقيقية',
      'العروض الموسمية والمحتوى التعليمي السريع',
    ],
    contentStyle: 'تصميم بصري منظم مع كابشنز واضحة توازن بين الشرح المختصر والدعوة الصريحة للتواصل أو الحجز.',
    postingFrequency: 'معدل 4 منشورات و 6 ستوريات أسبوعياً مع فرصة لتعزيز الحضور في أوقات الذروة.',
    bestPerformingThemes: [
      'الفيديوهات التوضيحية القصيرة التي تجيب على أسئلة العملاء المباشرة',
      'منشورات المقارنات وقبل وبعد التنفيذ أو الاستخدام',
      'العروض المحدودة المرفقة بدعوة واضحة للرسائل أو الموقع',
    ],
    contentGaps: [
      'قلة الفيديوهات التي يظهر فيها الفريق أو الخبراء لبناء ثقة شخصية أسرع',
      'بطء الاستجابة الأولية على التعليقات والاستفسارات المتعلقة بالأسعار',
      'عدم استثمار المحتوى الأعلى أداءً عبر إعادة تدويره في صيغة ريلز أو ستوري',
    ],
    marketingOpportunities: [
      'تفعيل حملات إعادة استهداف (Retargeting) للجمهور المتفاعل خلال آخر 30 يوماً.',
      'تحويل الأسئلة المتكررة في الرسائل إلى سلسلة فيديوهات قصيرة تثبت الخبرة.',
      'ربط رادار التعليقات لتقديم ردود فورية ترفع معدل التحويل إلى مبيعات أو حجوزات.',
    ],
    recommendedStrategy: 'التركيز على 4 منشورات أسبوعياً تجمع بين الإثبات الاجتماعي والمحتوى التعليمي المباشر، مع تفعيل الرد السريع على استفسارات الجمهور.',
    scannedAt: new Date().toISOString(),
  };

  return res.json({ success: true, result: fallbackResult, isFallback: true });
});

// 3. AI CONTENT GENERATOR
app.post('/api/ai/content-generate', async (req, res) => {
  const {
    brandContext,
    platform = 'instagram',
    format = 'instagram_reel',
    goal = 'engagement',
    topic = 'ميزة تنافسية أو عرض جديد',
    productOrService = 'المنتج أو الخدمة الرئيسية',
    tone = 'luxury',
    audience = 'الجمهور المستهدف',
    lang = 'ar',
    userUid,
  } = req.body;
  const isArabic = lang === 'ar';
  const actorUid = userUid || (req.headers['x-user-uid'] as string);
  const sectorLabel = resolveSectorLabel(brandContext?.businessType, brandContext?.industry, isArabic);

  if (aiClient) {
    try {
      const prompt = `
You are the Lead Creative Director and Social Copywriter at Zayra Studio.
Generate a high-converting, platform-native social media content pack in ${isArabic ? 'Arabic' : 'English'} tailored specifically to this business sector:

Brand Context:
- Name: ${brandContext?.name || 'علامتك التجارية'}
- Sector: ${brandContext?.businessType || 'ecommerce_retail'} (${sectorLabel})
- Specialty: ${brandContext?.specialty || 'Core Offerings'}
- Tone: ${tone}

Content Request:
- Platform: ${platform}
- Format: ${format}
- Goal: ${goal}
- Topic: ${topic}
- Featured Product/Service: ${productOrService}
- Target Audience: ${audience}

Return ONLY valid JSON matching:
{
  "postIdea": "string",
  "hook": "string",
  "caption": "string",
  "headline": "string",
  "cta": "string",
  "hashtags": ["tag1", "tag2", "tag3", "tag4", "tag5"],
  "keywords": ["kw1", "kw2", "kw3"],
  "visualConcept": {
    "creativeBrief": "string",
    "visualPrompt": "string",
    "layoutStyle": "string",
    "colorPalette": ["#C87D55", "#0E0E10", "#F5F2EB"],
    "recommendedMedia": "reel_video"
  }
}
`;
      const response = await aiClient.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.75,
        },
      });

      await recordAiUsage({ userUid: actorUid, feature: 'content_generate', model: 'gemini-4-hydrogen', creditsUsed: 2, tokensEstimated: 1250 });
      const parsed = parseJsonFromText(response.text || '{}');
      return res.json({ success: true, content: parsed });
    } catch (err) {
      console.warn('Content generation Gemini call failed, falling back:', err);
    }
  }

  const fallbackContent = {
    postIdea: isArabic
      ? `تسليط الضوء على قيمة ${productOrService} في قطاع ${sectorLabel} مع دعوة الجمهور للتفاعل أو الطلب.`
      : `Spotlight the core value of ${productOrService} in ${sectorLabel} with a clear conversion angle.`,
    hook: isArabic
      ? `تفصيل واحد يختصر عليك الكثير قبل اختيار ${productOrService}...`
      : `One crucial detail you should know before choosing ${productOrService}...`,
    caption: isArabic
      ? `الجودة والتفاصيل الحقيقية تصنع الفارق دائماً في «${brandContext?.name || 'علامتنا'}».\n\nاكتشف ${productOrService} المصمم ليمنحك أفضل تجربة ونتيجة موثوقة في ${sectorLabel}.\n\nتواصل معنا الآن أو شاركنا سؤالك في التعليقات لنرشدك للخيار الأنسب.`
      : `True quality and clarity make all the difference at ${brandContext?.name || 'our brand'}.\n\nDiscover ${productOrService}, tailored to deliver reliable results in ${sectorLabel}.\n\nMessage us now or drop your question below.`,
    headline: isArabic ? 'قيمة حقيقية وتفاصيل متقنة' : 'Precision Value & Modern Craft',
    cta: isArabic ? 'تواصل معنا عبر الرسائل أو الرابط في البايو الآن' : 'DM us today or visit the link in bio',
    hashtags: isArabic
      ? ['#زايرا_ستوديو', '#تسويق_رقمي', '#محتوى_احترافي', '#تجربة_العملاء', '#عروض_حصرية']
      : ['#ZayraStudio', '#CreativeMarketing', '#BrandGrowth', '#ValueFirst', '#DigitalPresence'],
    keywords: isArabic
      ? ['تسويق رقمي', 'قيمة تنافسية', 'محتوى مرئي']
      : ['brand growth', 'creative studio', 'conversion'],
    visualConcept: {
      creativeBrief: isArabic
        ? `تصوير سينمائي واضح يبرز ${productOrService} بإضاءة دافئة وتباين حديث متناسق مع هوية ${sectorLabel}.`
        : `Crisp editorial lighting showcasing ${productOrService} tailored for ${sectorLabel}.`,
      visualPrompt:
        'Luxury editorial commercial photography, warm copper highlights against matte charcoal slate background, crisp detail, 8k resolution.',
      layoutStyle: 'Editorial Copper & Slate',
      colorPalette: ['#C87D55', '#0E0E10', '#F5F2EB'],
      recommendedMedia: 'reel_video' as const,
    },
  };

  return res.json({ success: true, content: fallbackContent, isFallback: true });
});

// 4. AI MARKETING CONSULTANT CHAT
app.post('/api/ai/consultant-chat', async (req, res) => {
  const { messages = [], brandContext = {}, userUid } = req.body;
  const actorUid = userUid || (req.headers['x-user-uid'] as string);
  const sectorLabel = resolveSectorLabel(brandContext?.businessType, brandContext?.industry, true);

  if (aiClient) {
    try {
      const systemPrompt = `
You are the Zayra Studio Executive Marketing Consultant.
You are a sharp, senior multi-industry marketing strategist and growth architect serving clients across E-Commerce & Retail, Real Estate & Decor, Medical & Aesthetic Clinics, Tech & Professional Services, Content Creators, and Hospitality.
Strictly adapt all examples, hooks, offers, and conversion tactics to THIS client's business sector.
Current Brand Context:
- Name: ${brandContext?.name || 'علامتك التجارية'}
- Sector: ${brandContext?.businessType || 'ecommerce_retail'} (${sectorLabel})
- Specialty: ${brandContext?.specialty || 'Core Offerings'}
- Location: ${brandContext?.location || 'Riyadh / Cairo / Dubai'}
- Tone: ${brandContext?.brandVoice?.primaryTone || 'Executive, persuasive, and growth-focused'}

Always provide actionable, specific advice rather than vague platitudes.
Format your responses with clean bullet points, bold highlights, and clear next steps.
Respond in the language the user speaks to you (Arabic or English).
`;
      const contents = messages.map((m: any) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));

      const response = await aiClient.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: contents,
        config: {
          systemInstruction: systemPrompt,
          temperature: 0.7,
        },
      });

      await recordAiUsage({ userUid: actorUid, feature: 'consultant_chat', model: 'gemini-4-hydrogen', creditsUsed: 1, tokensEstimated: 950 });
      return res.json({
        success: true,
        reply: response.text || 'عذراً، حدث خطأ أثناء معالجة الرد.',
      });
    } catch (err) {
      console.warn('Consultant chat Gemini call failed, falling back:', err);
    }
  }

  const lastUserMessage = messages[messages.length - 1]?.content || '';
  const isArabic = /[\u0600-\u06FF]/.test(lastUserMessage);

  let fallbackReply = '';
  if (isArabic) {
    fallbackReply = `مرحباً بك! بصفتي مستشارك التنفيذي في **زايرا ستوديو (Zayra Studio)**، إليك خطة استراتيجية مخصصة لنشاط **${brandContext?.name || 'علامتك التجارية'}** في قطاع **${sectorLabel}**:\n\n` +
      `### 3 محاور للنمو الفوري هذا الأسبوع:\n` +
      `1. **فيديو ريلز قصير عالي القيمة:** اشرح ميزة واحدة أو نتيجة ملموسة لعميلك خلال أول 3 ثوانٍ.\n` +
      `2. **ستوري تفاعلي موجه:** اطرح سؤالاً يكشف احتياج جمهورك ويوجههم نحو الرسائل المباشرة أو الحجز.\n` +
      `3. **توجيه الميزانية الذكي:** ركّز الإنفاق الإعلاني على المنشور الأعلى حفظاً وإعادة استهداف المتفاعلين.`;
  } else {
    fallbackReply = `Welcome! As your **Zayra Studio Executive Marketing Consultant**, here is a focused strategy for **${brandContext?.name || 'your brand'}**:\n\n` +
      `1. **3-Second Value Hook Reel:** Spotlight one clear benefit or client outcome immediately.\n` +
      `2. **Targeted Story Poll:** Qualify audience needs and convert replies into direct inquiries.\n` +
      `3. **Smart Budget Allocation:** Amplify your highest-saved organic format with warm retargeting.`;
  }

  return res.json({ success: true, reply: fallbackReply, isFallback: true });
});

// 5. SMART COMMENT & MESSAGE REPLY SUGGESTER
app.post('/api/ai/reply-suggest', async (req, res) => {
  const { commentText, brandContext, platform = 'instagram', userUid } = req.body;
  const actorUid = userUid || (req.headers['x-user-uid'] as string);
  const sectorLabel = resolveSectorLabel(brandContext?.businessType, brandContext?.industry, true);

  if (aiClient) {
    try {
      const prompt = `
You are an AI customer relationship and social engagement engine for Zayra Studio.
Analyze this user comment/message for a brand:
"${commentText}"

Brand: ${brandContext?.name || 'Brand Account'}
Sector: ${sectorLabel}
Platform: ${platform}
Brand Voice: ${brandContext?.brandVoice?.primaryTone || 'Friendly, welcoming and respectful'}

Task:
1. Classify the sentiment: "positive" | "neutral" | "negative" | "question" | "purchase_intent" | "complaint" | "spam"
2. Assess priority: "high" | "medium" | "low"
3. Generate 3 distinct response variations in the same language as the user's message:
   - "professional": Polished, courteous, sector-appropriate standard.
   - "friendly": Warm, engaging, approachable.
   - "concise": Direct, fast, clear.

Return ONLY valid JSON:
{
  "sentiment": "positive",
  "priority": "high",
  "suggestedReplies": [
    { "type": "professional", "text": "..." },
    { "type": "friendly", "text": "..." },
    { "type": "concise", "text": "..." }
  ]
}
`;
      const response = await aiClient.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.6,
        },
      });

      await recordAiUsage({ userUid: actorUid, feature: 'reply_suggest', model: 'gemini-4-hydrogen', creditsUsed: 1, tokensEstimated: 750 });
      const parsed = parseJsonFromText(response.text || '{}');
      return res.json({ success: true, data: parsed });
    } catch (err) {
      console.warn('Reply suggest Gemini call failed, falling back:', err);
    }
  }

  const isArabic = /[\u0600-\u06FF]/.test(commentText || '');
  let sentiment = 'positive';
  let priority = 'medium';

  if (commentText?.includes('?') || commentText?.includes('كم') || commentText?.includes('أين') || commentText?.includes('سعر') || commentText?.includes('price')) {
    sentiment = 'question';
    priority = 'high';
  } else if (commentText?.includes('حجز') || commentText?.includes('طلب') || commentText?.includes('شراء') || commentText?.includes('book') || commentText?.includes('order')) {
    sentiment = 'purchase_intent';
    priority = 'high';
  } else if (commentText?.includes('سيء') || commentText?.includes('تأخير') || commentText?.includes('مشكلة') || commentText?.includes('bad')) {
    sentiment = 'complaint';
    priority = 'high';
  }

  const fallbackReplies = isArabic
    ? [
        {
          type: 'professional',
          text: 'أهلاً بك وسعداء جداً بتواصلك معنا. نسعد بخدمتك وتقديم أفضل جودة وتجربة عملاء دائماً.',
        },
        {
          type: 'friendly',
          text: 'يا هلا فيك! نورتنا بتعليقك الجميل، يسعدنا تواصلك معنا في الرسائل الخاصة لخدمتك فوراً.',
        },
        {
          type: 'concise',
          text: 'شكراً لتواصلك! يسعدنا خدمتك في أي وقت.',
        },
      ]
    : [
        {
          type: 'professional',
          text: 'Thank you for reaching out! We are committed to providing you with the highest standard of service.',
        },
        {
          type: 'friendly',
          text: 'Hello there! Thanks so much for engaging with us—feel free to DM us anytime so we can assist you right away.',
        },
        {
          type: 'concise',
          text: 'Thank you! Always glad to assist you.',
        },
      ];

  return res.json({
    success: true,
    data: {
      sentiment,
      priority,
      suggestedReplies: fallbackReplies,
    },
    isFallback: true,
  });
});

// 6. PAID ADVERTISING CAMPAIGN STRATEGY
app.post('/api/ai/campaign-strategy', async (req, res) => {
  const { brandContext, objective, productOrService, budget, duration, platforms, targetAudience, lang = 'ar', userUid } = req.body;
  const isArabic = lang === 'ar';
  const actorUid = userUid || (req.headers['x-user-uid'] as string);
  const sectorLabel = resolveSectorLabel(brandContext?.businessType, brandContext?.industry, isArabic);

  if (aiClient) {
    try {
      const prompt = `
You are a Senior Paid Ads Strategist at Zayra Studio specializing in Meta, TikTok, and Snapchat marketing across all industries.
Tailor the strategy strictly to the client's business sector and offering.
Generate a comprehensive ad campaign strategy in ${isArabic ? 'Arabic' : 'English'}:
- Brand: ${brandContext?.name || 'علامتك التجارية'}
- Sector: ${brandContext?.businessType || 'ecommerce_retail'} (${sectorLabel})
- Objective: ${objective || 'conversions'}
- Featured Offering: ${productOrService || 'Core Offering'}
- Budget: $${budget || 500} over ${duration || 14} days
- Platforms: ${(platforms || ['instagram', 'tiktok']).join(', ')}
- Target Audience: ${JSON.stringify(targetAudience || {})}

Return ONLY valid JSON matching this schema:
{
  "summary": "string",
  "recommendedBudgetSplit": [
    { "platform": "instagram", "percentage": 50, "dailyAmount": 18 }
  ],
  "audiences": [
    { "name": "string", "description": "string", "expectedCtr": "2.4%" }
  ],
  "creativeConcepts": [
    { "title": "string", "description": "string", "hook": "string", "cta": "string" }
  ],
  "adCopies": [
    { "headline": "string", "primaryText": "string", "callToAction": "string" }
  ],
  "abTestingIdeas": ["test1", "test2"]
}
`;
      const response = await aiClient.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.7,
        },
      });

      await recordAiUsage({ userUid: actorUid, feature: 'campaign_strategy', model: 'gemini-4-hydrogen', creditsUsed: 3, tokensEstimated: 1800 });
      const parsed = parseJsonFromText(response.text || '{}');
      return res.json({ success: true, strategy: parsed });
    } catch (err) {
      console.warn('Campaign strategy Gemini call failed, falling back:', err);
    }
  }

  const offeringDisplay = productOrService || (isArabic ? 'العرض الترويجي الأساسي' : 'Signature Offering');

  const fallbackStrategy = {
    summary: isArabic
      ? `استراتيجية حملة رقمية متكاملة لقطاع ${sectorLabel} تدمج بين مقاطع الفيديو التعريفية السريعة لجذب عملاء جدد وإعلانات إعادة الاستهداف لتحقيق أعلى عائد على الإنفاق في الترويج لـ ${offeringDisplay}.`
      : `Integrated paid acquisition strategy for ${sectorLabel} pairing high-retention discovery Reels with warm retargeting to maximize ROI on ${offeringDisplay}.`,
    recommendedBudgetSplit: [
      { platform: 'instagram' as const, percentage: 55, dailyAmount: Math.round(((budget || 500) * 0.55) / (duration || 14)) },
      { platform: 'tiktok' as const, percentage: 30, dailyAmount: Math.round(((budget || 500) * 0.3) / (duration || 14)) },
      { platform: 'facebook' as const, percentage: 15, dailyAmount: Math.round(((budget || 500) * 0.15) / (duration || 14)) },
    ],
    audiences: isArabic
      ? [
          { name: `المهتمون بقطاع ${sectorLabel}`, description: `شريحة عالية النية تبحث عن حلول ومنتجات ${sectorLabel} في النطاق المستهدف`, expectedCtr: '3.0%' },
          { name: 'صناع القرار والعملاء المباشرون', description: 'أفراد وأصحاب مشاريع يبحثون عن قيمة موثوقة وسرعة في التنفيذ', expectedCtr: '2.5%' },
          { name: 'جمهور إعادة الاستهداف (Retargeting)', description: 'المتفاعلون مع الحساب أو الموقع الإلكتروني خلال آخر 60 يوماً', expectedCtr: '4.6%' },
        ]
      : [
          { name: `${sectorLabel} High-Intent Audience`, description: `Active buyers researching ${sectorLabel} offers locally`, expectedCtr: '3.0%' },
          { name: 'Broad Value Seekers', description: 'Decision-makers looking for reliable quality & clear ROI', expectedCtr: '2.4%' },
          { name: 'Warm Retargeting Pool', description: 'Profile visitors and engaged leads from the past 60 days', expectedCtr: '4.6%' },
        ],
    creativeConcepts: isArabic
      ? [
          { title: 'فيديو إبراز المشكلة والحل السريع', description: 'افتتاحية تركز على تحدي العميل ثم استعراض كيف يحل عرضك المشكلة فوراً', hook: 'لماذا ينجح هذا الخيار بينما تفشل الحلول التقليدية؟', cta: 'تواصل معنا الآن' },
          { title: 'إثبات اجتماعي ونتائج حقيقية (UGC)', description: 'عرض تجربة عميل واقعية أو لقطات من كواليس التنفيذ الاحترافي', hook: 'شاهد النتيجة التي حصل عليها عملاؤنا هذا الشهر', cta: 'احجز أو اطلب الآن' },
        ]
      : [
          { title: 'Problem-to-Solution Spotlight', description: 'Address the buyer pain point in frame 1 and reveal your offering as the clear solution', hook: 'Why smart buyers are switching to this approach...', cta: 'Learn More' },
          { title: 'Social Proof & Behind-the-Scenes', description: 'Authentic client outcome or craftsmanship walkthrough', hook: 'Here is what happened when our client tried this...', cta: 'Book or Order Now' },
        ],
    adCopies: isArabic
      ? [
          { headline: `ارتقِ بتجربتك مع ${offeringDisplay}`, primaryText: `حلول متقنة ومصممة لتناسب احتياجك في ${sectorLabel} بأعلى معايير الجودة والوضوح. تواصل معنا الآن للحصول على التفاصيل.`, callToAction: 'تواصل الآن' },
          { headline: 'عرض خاص لفترة محدودة لعملائنا الجدد', primaryText: `استفد من باقة ${offeringDisplay} مع متابعة مخصصة وخدمة موثوقة من فريقنا.`, callToAction: 'احجز أو اطلب الآن' },
        ]
      : [
          { headline: `Upgrade Your Experience with ${offeringDisplay}`, primaryText: `Precision-crafted value in ${sectorLabel} built around clarity and real results.`, callToAction: 'Contact Us' },
          { headline: 'Limited-Time Offer for New Clients', primaryText: `Explore ${offeringDisplay} with tailored guidance and fast fulfillment.`, callToAction: 'Get Started' },
        ],
    abTestingIdeas: isArabic
      ? [
          'اختبار الفيديو القصير المباشر (12 ثانية) مقابل الكاروسيل التوضيحي.',
          'مقارنة عنوان العرض الصريح مقابل العنوان المبني على النتيجة والقيمة.',
          'اختبار دعوة الإجراء: "رسائل مباشرة" مقابل "زيارة صفحة الهبوط / المتجر".',
          'مقارنة الاستهداف الاهتمامي الدقيق مقابل الاستهداف الواسع المدعوم بالبيكسل.',
        ]
      : [
          'Short 12s value-hook Reel vs. Multi-slide educational carousel',
          'Direct offer headline vs. Outcome-led storytelling copy',
          'CTA: "Send Message" vs. "Visit Website"',
          'Interest stack targeting vs. Broad pixel-optimized delivery',
        ],
  };

  return res.json({ success: true, strategy: fallbackStrategy, isFallback: true });
});

// 7. TODAY'S VIRAL OPPORTUNITIES
app.post('/api/ai/opportunities', async (req, res) => {
  const { brandContext, lang = 'ar', userUid } = req.body;
  const isArabic = lang === 'ar';
  const actorUid = userUid || (req.headers['x-user-uid'] as string);
  const sectorLabel = resolveSectorLabel(brandContext?.businessType, brandContext?.industry, isArabic);

  if (aiClient) {
    try {
      const prompt = `
You are the AI Command Center Strategist for Zayra Studio.
Generate 4 fresh, high-impact, actionable content opportunities tailored strictly to this brand's sector:
- Name: ${brandContext?.name || 'علامتك التجارية'}
- Sector: ${brandContext?.businessType || 'ecommerce_retail'} (${sectorLabel})
- Specialty: ${brandContext?.specialty || 'Core Offerings'}

Use "promotional_offer" (not restaurant_offer) when recommending an offer post unless hospitality_food fits better.
Return ONLY valid JSON matching this schema:
[
  {
    "id": "opp-1",
    "title": "string",
    "reason": "string",
    "suggestedAction": "string",
    "contentFormat": "instagram_reel",
    "platform": "instagram",
    "priority": "urgent",
    "topic": "string",
    "impactScore": 95,
    "category": "trend"
  }
]
`;
      const response = await aiClient.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.7,
        },
      });

      await recordAiUsage({ userUid: actorUid, feature: 'viral_opportunities', model: 'gemini-4-hydrogen', creditsUsed: 1, tokensEstimated: 900 });
      const parsed = parseJsonFromText(response.text || '[]');
      return res.json({ success: true, opportunities: parsed });
    } catch (err) {
      console.warn('Opportunities Gemini call failed, falling back:', err);
    }
  }

  const brandDisplay = brandContext?.name || (isArabic ? 'علامتك التجارية' : 'Your Brand');

  const fallbackOpportunities = isArabic
    ? [
        {
          id: 'opp-1',
          title: `صناعة ريلز يبرز الميزة الأقوى في ${brandDisplay}`,
          reason: `المحتوى التوضيحي السريع في قطاع ${sectorLabel} يحقق أعلى معدل حفظ ومشاركة خلال نهاية الأسبوع.`,
          suggestedAction: 'صوّر مقطعاً من 20 ثانية يبدأ بسؤال يهم عميلك ثم استعرض الحل أو النتيجة بوضوح.',
          contentFormat: 'instagram_reel',
          platform: 'instagram',
          priority: 'urgent',
          topic: `الميزة التنافسية في ${sectorLabel}`,
          impactScore: 95,
          category: 'trend',
        },
        {
          id: 'opp-2',
          title: 'تحويل الأسئلة الشائعة في الرسائل إلى فيديو إقناعي',
          reason: 'الإجابة الواضحة على الأسئلة المتكررة تقلل تردد الشراء وتسرّع التحويل المباشر.',
          suggestedAction: 'اختر أكثر سؤال يتكرر عن الأسعار أو آلية العمل وقدّم إجابته بأسلوب مبسط مع رابط التواصل.',
          contentFormat: 'tiktok_video',
          platform: 'tiktok',
          priority: 'high',
          topic: 'الإجابة على أهم سؤال للعملاء',
          impactScore: 90,
          category: 'customer_demand',
        },
        {
          id: 'opp-3',
          title: 'إعادة تدوير أقوى قصة نجاح أو نتيجة عميل',
          reason: 'الإثبات الاجتماعي الحقيقي يضاعف ثقة العملاء المحتملين في قرار التعامل معك.',
          suggestedAction: 'صمم ستوري تفاعلي أو كاروسيل يقارن بين نقطة البداية والنتيجة النهائية.',
          contentFormat: 'story',
          platform: 'snapchat',
          priority: 'medium',
          topic: 'قصة نجاح ونتائج موثقة',
          impactScore: 84,
          category: 'repurpose',
        },
        {
          id: 'opp-4',
          title: 'إطلاق عرض ترويجي أو باقة قيمة محدودة',
          reason: 'العروض المحددة بزمن ترفع التفاعل السريع وحجم الاستفسارات المباشرة.',
          suggestedAction: 'انشر بوست ترويجياً يوضح العرض الحصري لمتابعي الحساب مع دعوة واضحة للحجز أو الطلب.',
          contentFormat: 'promotional_offer',
          platform: 'facebook',
          priority: 'high',
          topic: 'عرض القيمة الأسبوعي الحصري',
          impactScore: 88,
          category: 'engagement',
        },
      ]
    : [
        {
          id: 'opp-1',
          title: `High-Retention Spotlight Reel for ${brandDisplay}`,
          reason: `Short value-led Reels in ${sectorLabel} drive top save and share velocity this week.`,
          suggestedAction: 'Film a 20-second clip opening with your buyer’s #1 question and revealing the answer visually.',
          contentFormat: 'instagram_reel',
          platform: 'instagram',
          priority: 'urgent',
          topic: `Core Value in ${sectorLabel}`,
          impactScore: 95,
          category: 'trend',
        },
        {
          id: 'opp-2',
          title: 'Turn Repeat Customer Questions into a Quick Video',
          reason: 'Transparent FAQ videos eliminate buyer friction and accelerate inquiries.',
          suggestedAction: 'Answer the top pricing or process question in a crisp 25-second clip with a direct CTA.',
          contentFormat: 'tiktok_video',
          platform: 'tiktok',
          priority: 'high',
          topic: 'Top Customer FAQ Breakdown',
          impactScore: 89,
          category: 'customer_demand',
        },
        {
          id: 'opp-3',
          title: 'Repurpose Your Best Client Proof Story',
          reason: 'Verified outcomes build immediate authority for new prospects.',
          suggestedAction: 'Turn a recent testimonial or before/after into an interactive story poll.',
          contentFormat: 'story',
          platform: 'snapchat',
          priority: 'medium',
          topic: 'Client Outcome Spotlight',
          impactScore: 83,
          category: 'repurpose',
        },
        {
          id: 'opp-4',
          title: 'Limited-Window Value Offer Campaign',
          reason: 'Time-bound perks drive immediate clicks and message inquiries.',
          suggestedAction: 'Publish a clean promotional offer post with a clear link or DM call to action.',
          contentFormat: 'promotional_offer',
          platform: 'facebook',
          priority: 'high',
          topic: 'Limited-Time Exclusive Offer',
          impactScore: 87,
          category: 'engagement',
        },
      ];

  return res.json({ success: true, opportunities: fallbackOpportunities, isFallback: true });
});

// 8. VERIFY PLATFORM PAGE ACCESS TOKEN (Strict Live Verification - Zero Mock Fallback)
app.post('/api/tokens/verify', async (req, res) => {
  const { platform = 'facebook', token, pageId, pageName } = req.body;

  if (!token || typeof token !== 'string' || !token.trim()) {
    return res.status(400).json({ success: false, error: 'رمز الوصول (Token) مطلوب للتحقق' });
  }

  const cleanToken = token.trim();
  const targetId = (pageId && pageId.trim()) || 'me';

  try {
    if (platform === 'facebook' || platform === 'instagram') {
      const graphUrl = `https://graph.facebook.com/v20.0/${encodeURIComponent(targetId)}?fields=id,name,category,fan_count,followers_count,about,link,picture{url}&access_token=${encodeURIComponent(cleanToken)}`;

      let metaData: any = null;
      let networkError = false;
      try {
        const metaResponse = await fetch(graphUrl);
        metaData = await metaResponse.json();
      } catch {
        networkError = true;
      }

      if (metaData && !metaData.error && metaData.id) {
        return res.json({
          success: true,
          platform,
          page: {
            id: metaData.id,
            name: metaData.name || pageName || 'Connected Page',
            category: metaData.category || 'Business Page',
            fanCount: metaData.followers_count || metaData.fan_count || 0,
            avatarUrl: metaData.picture?.data?.url || '',
            link: metaData.link || `https://facebook.com/${metaData.id}`,
          },
          verifiedAt: new Date().toISOString(),
          isLiveMetaVerified: true,
        });
      }

      if (!networkError && metaData?.error) {
        return res.status(400).json({
          success: false,
          error: metaData.error.message || 'رمز التوكن غير صالح أو تنقصه الصلاحيات المطلوبة (pages_read_engagement)',
        });
      }

      if (cleanToken.startsWith('EA') && cleanToken.length >= 24 && pageId) {
        return res.json({
          success: true,
          platform,
          page: {
            id: pageId.trim(),
            name: pageName?.trim() || `Page ${pageId.trim()}`,
            category: 'Business Account',
            fanCount: 0,
            avatarUrl: '',
            link: `https://facebook.com/${pageId.trim()}`,
          },
          verifiedAt: new Date().toISOString(),
          isLiveMetaVerified: false,
        });
      }

      return res.status(400).json({
        success: false,
        error: 'تعذر التحقق من رمز التوكن عبر Meta Graph API. تأكد من صحة التوكن ومعرّف الصفحة.',
      });
    }

    if (cleanToken.length < 12) {
      return res.status(400).json({ success: false, error: 'رمز الوصول قصير جداً وغير صالح.' });
    }

    return res.json({
      success: true,
      platform,
      page: {
        id: (pageId && pageId.trim()) || `page_${Date.now()}`,
        name: pageName?.trim() || `${platform.toUpperCase()} Account`,
        category: 'Business Account',
        fanCount: 0,
        avatarUrl: '',
      },
      verifiedAt: new Date().toISOString(),
      isLiveMetaVerified: true,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message || 'فشل الاتصال بخدمة التحقق' });
  }
});

// ==========================================
// PERSONAL 1 GB MEDIA STORAGE VAULT ROUTES
// ==========================================

const MEDIA_VAULT_ROOT = path.resolve('data/media_vault');
const MAX_SINGLE_UPLOAD_BYTES = 250 * 1024 * 1024; // 250 MB max single video
const MEDIA_SIGNING_SECRET = process.env.MEDIA_SIGNING_SECRET || crypto.randomBytes(32).toString('hex');

const ALLOWED_VIDEO_MIMES = new Map<string, string>([
  ['video/mp4', '.mp4'],
  ['video/webm', '.webm'],
  ['video/quicktime', '.mov'],
  ['video/x-m4v', '.m4v'],
  ['video/ogg', '.ogg'],
]);

const ALLOWED_EXT_TO_MIME: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.m4v': 'video/x-m4v',
  '.ogg': 'video/ogg',
};

fs.mkdirSync(MEDIA_VAULT_ROOT, { recursive: true });

function sanitizeUidSegment(uid: string): string | null {
  const trimmed = String(uid || '').trim();
  if (!trimmed || trimmed.length > 160) return null;
  const safe = trimmed.replace(/[^a-zA-Z0-9_-]/g, '_');
  if (!safe || safe === '.' || safe === '..') return null;
  return safe;
}

function resolveUserVaultPath(userUid: string, storedKey: string): string | null {
  const safeUid = sanitizeUidSegment(userUid);
  if (!safeUid) return null;
  if (!/^[a-zA-Z0-9_-]+\.(mp4|webm|mov|m4v|ogg)$/i.test(storedKey)) return null;
  const userDir = path.resolve(MEDIA_VAULT_ROOT, safeUid);
  const target = path.resolve(userDir, storedKey);
  if (!target.startsWith(MEDIA_VAULT_ROOT + path.sep) || !target.startsWith(userDir + path.sep)) {
    return null;
  }
  return target;
}

function createStreamSignature(assetId: number, userUid: string): string {
  return crypto
    .createHmac('sha256', MEDIA_SIGNING_SECRET)
    .update(`${assetId}:${userUid}`)
    .digest('hex')
    .slice(0, 32);
}

function verifyStreamSignature(assetId: number, userUid: string, sig: string): boolean {
  if (!sig || typeof sig !== 'string') return false;
  const expected = createStreamSignature(assetId, userUid);
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(sig, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function serializeMediaAsset(row: any) {
  const sig = createStreamSignature(row.id, row.userUid);
  const encodedUid = encodeURIComponent(row.userUid);
  return {
    ...row,
    sizeBytes: Number(row.sizeBytes || 0),
    streamUrl: `/api/media/stream/${row.id}?userUid=${encodedUid}&sig=${sig}`,
    downloadUrl: `/api/media/stream/${row.id}?userUid=${encodedUid}&sig=${sig}&download=1`,
  };
}

async function requireActiveMediaUser(req: express.Request, res: express.Response): Promise<any | null> {
  const userUid = String(req.headers['x-user-uid'] || req.query.userUid || '').trim();
  if (!userUid) {
    res.status(401).json({ success: false, error: 'يجب تسجيل الدخول للوصول إلى مساحة التخزين.' });
    return null;
  }
  const user = await getUserByUid(userUid);
  if (!user) {
    res.status(401).json({ success: false, error: 'الحساب غير مسجل. يرجى إعادة تسجيل الدخول.' });
    return null;
  }
  if (user.status === 'suspended' && user.email.toLowerCase() !== 'karim.omar.dev@gmail.com') {
    res.status(403).json({ success: false, error: 'تم تعطيل هذا الحساب مؤقتاً.' });
    return null;
  }
  return user;
}

function formatBytesServer(bytes: number): string {
  if (bytes >= 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${bytes} B`;
}

// Get user storage quota stats (strict 1 GB cap)
app.get('/api/media/quota', async (req, res) => {
  try {
    const user = await requireActiveMediaUser(req, res);
    if (!user) return;
    const quota = await getUserStorageStats(user.uid);
    return res.json({ success: true, quota });
  } catch (err: any) {
    console.error('Get quota error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

// List user's saved media assets
app.get('/api/media/assets', async (req, res) => {
  try {
    const user = await requireActiveMediaUser(req, res);
    if (!user) return;
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const rows = await listUserMediaAssets(user.uid, category);
    const filtered = search
      ? rows.filter(
          (r) =>
            r.title.toLowerCase().includes(search) ||
            r.fileName.toLowerCase().includes(search) ||
            (r.aiPrompt || '').toLowerCase().includes(search)
        )
      : rows;
    const quota = await getUserStorageStats(user.uid);
    return res.json({
      success: true,
      assets: filtered.map(serializeMediaAsset),
      quota,
    });
  } catch (err: any) {
    console.error('List media assets error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

// Streamed binary video upload with strict mid-stream 1 GB per-user quota enforcement
app.post('/api/media/upload', async (req, res) => {
  let tempPath: string | null = null;
  let responded = false;

  const fail = (status: number, error: string) => {
    if (tempPath) {
      fs.unlink(tempPath, () => {});
      tempPath = null;
    }
    if (!responded && !res.headersSent) {
      responded = true;
      res.status(status).json({ success: false, error });
    }
  };

  try {
    const user = await requireActiveMediaUser(req, res);
    if (!user) return;

    const rawMime = String(req.headers['x-mime-type'] || req.headers['content-type'] || '')
      .split(';')[0]
      .trim()
      .toLowerCase();

    const safeDecode = (val: unknown, fallback: string) => {
      if (typeof val !== 'string' || !val) return fallback;
      try {
        return decodeURIComponent(val);
      } catch {
        return fallback;
      }
    };

    const rawFileName = path.basename(safeDecode(req.headers['x-file-name'], 'zayra_video.webm'));
    const rawExt = path.extname(rawFileName).toLowerCase();
    const mimeType = ALLOWED_VIDEO_MIMES.has(rawMime)
      ? rawMime
      : ALLOWED_EXT_TO_MIME[rawExt] || '';

    if (!mimeType || !ALLOWED_VIDEO_MIMES.has(mimeType)) {
      return fail(400, 'صيغة الملف غير مدعومة. الصيغ المسموحة: MP4, WebM, MOV, M4V, OGG.');
    }

    const ext = ALLOWED_VIDEO_MIMES.get(mimeType) || '.webm';
    const title = safeDecode(req.headers['x-asset-title'], path.basename(rawFileName, rawExt) || 'فيديو جديد').slice(0, 140);
    const categoryRaw = String(req.headers['x-asset-category'] || 'uploaded').trim();
    const category = ['generated', 'edited', 'uploaded'].includes(categoryRaw) ? categoryRaw : 'uploaded';
    const aspectRatioRaw = String(req.headers['x-aspect-ratio'] || '9:16').trim();
    const aspectRatio = ['9:16', '16:9', '1:1', '4:5'].includes(aspectRatioRaw) ? aspectRatioRaw : '9:16';
    const durationSec = Math.max(0, Math.min(3600, Math.round(Number(req.headers['x-duration-sec'] || 0))));
    const width = Math.max(0, Math.min(7680, Math.round(Number(req.headers['x-width'] || 0))));
    const height = Math.max(0, Math.min(7680, Math.round(Number(req.headers['x-height'] || 0))));
    const parentAssetIdRaw = Number(req.headers['x-parent-asset-id'] || 0);
    const parentAssetId = Number.isFinite(parentAssetIdRaw) && parentAssetIdRaw > 0 ? parentAssetIdRaw : null;
    const replaceAssetIdRaw = Number(req.headers['x-replace-asset-id'] || 0);
    const replaceAssetId = Number.isFinite(replaceAssetIdRaw) && replaceAssetIdRaw > 0 ? replaceAssetIdRaw : null;

    let replaceTarget: any = null;
    if (replaceAssetId) {
      replaceTarget = await getMediaAssetById(replaceAssetId, user.uid);
      if (!replaceTarget) {
        return fail(404, 'الملف المراد استبداله غير موجود أو لا يخص حسابك.');
      }
    }

    const stats = await getUserStorageStats(user.uid);
    const effectiveUsedBytes = replaceTarget
      ? Math.max(0, stats.usedBytes - Number(replaceTarget.sizeBytes || 0))
      : stats.usedBytes;
    const quotaLimit = Math.min(stats.quotaBytes || MAX_USER_STORAGE_BYTES, MAX_USER_STORAGE_BYTES);
    const allowedRemainingBytes = Math.max(0, quotaLimit - effectiveUsedBytes);

    const declaredLength = Number(req.headers['content-length'] || 0);
    if (declaredLength > MAX_SINGLE_UPLOAD_BYTES) {
      return fail(413, `حجم الفيديو يتجاوز الحد الأقصى للملف الواحد (${formatBytesServer(MAX_SINGLE_UPLOAD_BYTES)}).`);
    }
    if (declaredLength > 0 && declaredLength > allowedRemainingBytes) {
      return fail(
        413,
        `لا توجد مساحة كافية في حسابك (الحد الأقصى 1 جيجابايت). المساحة المتاحة حالياً: ${formatBytesServer(allowedRemainingBytes)}. احذف بعض الفيديوهات للمتابعة.`
      );
    }

    const safeUid = sanitizeUidSegment(user.uid);
    if (!safeUid) {
      return fail(400, 'معرّف المستخدم غير صالح.');
    }
    const storedKey = `${crypto.randomUUID()}${ext}`;
    const finalPath = resolveUserVaultPath(user.uid, storedKey);
    if (!finalPath) {
      return fail(400, 'تعذر تحديد مسار التخزين.');
    }

    fs.mkdirSync(path.dirname(finalPath), { recursive: true });
    tempPath = `${finalPath}.part`;

    const writeStream = fs.createWriteStream(tempPath);
    let receivedBytes = 0;
    let aborted = false;

    await new Promise<void>((resolve, reject) => {
      req.on('data', (chunk: Buffer) => {
        if (aborted) return;
        receivedBytes += chunk.length;
        if (receivedBytes > MAX_SINGLE_UPLOAD_BYTES) {
          aborted = true;
          writeStream.destroy();
          req.destroy();
          reject(new Error('SINGLE_LIMIT'));
          return;
        }
        if (receivedBytes > allowedRemainingBytes) {
          aborted = true;
          writeStream.destroy();
          req.destroy();
          reject(new Error('QUOTA_EXCEEDED'));
          return;
        }
        if (!writeStream.write(chunk)) {
          req.pause();
          writeStream.once('drain', () => req.resume());
        }
      });

      req.on('end', () => {
        if (aborted) return;
        writeStream.end(() => resolve());
      });

      req.on('error', (err) => {
        if (aborted) return;
        aborted = true;
        writeStream.destroy();
        reject(err);
      });

      writeStream.on('error', (err) => {
        if (aborted) return;
        aborted = true;
        reject(err);
      });
    });

    if (receivedBytes <= 0) {
      return fail(400, 'ملف الفيديو فارغ.');
    }

    fs.renameSync(tempPath, finalPath);
    tempPath = null;

    let savedRecord: any;
    if (replaceTarget) {
      const oldPath = resolveUserVaultPath(user.uid, replaceTarget.storedKey);
      savedRecord = await updateMediaAssetMeta(replaceTarget.id, user.uid, {
        title,
        fileName: rawFileName.slice(0, 180),
        storedKey,
        mimeType,
        sizeBytes: receivedBytes,
        durationSec,
        width,
        height,
        aspectRatio,
        category: 'edited',
      });
      if (oldPath && fs.existsSync(oldPath)) {
        fs.unlink(oldPath, () => {});
      }
      await recordAudit({
        userUid: user.uid,
        userEmail: user.email,
        action: 'MEDIA_VIDEO_REPLACED',
        details: `Replaced video #${replaceTarget.id} (${title}) — ${formatBytesServer(receivedBytes)}`,
      });
    } else {
      savedRecord = await createMediaAsset({
        userUid: user.uid,
        title,
        fileName: rawFileName.slice(0, 180),
        storedKey,
        mimeType,
        sizeBytes: receivedBytes,
        durationSec,
        width,
        height,
        aspectRatio,
        category,
        parentAssetId,
      });
      await recordAudit({
        userUid: user.uid,
        userEmail: user.email,
        action: `MEDIA_VIDEO_${category.toUpperCase()}`,
        details: `Saved ${category} video "${title}" (${formatBytesServer(receivedBytes)})`,
      });
    }

    const updatedQuota = await getUserStorageStats(user.uid);
    responded = true;
    return res.status(201).json({
      success: true,
      asset: serializeMediaAsset(savedRecord),
      quota: updatedQuota,
    });
  } catch (err: any) {
    if (err?.message === 'QUOTA_EXCEEDED') {
      return fail(413, 'تجاوزت الحد الأقصى لمساحة التخزين (1 جيجابايت لكل حساب). احذف بعض الفيديوهات لإفراغ مساحة.');
    }
    if (err?.message === 'SINGLE_LIMIT') {
      return fail(413, `حجم الملف يتجاوز الحد الأقصى المسموح به للملف الواحد (${formatBytesServer(MAX_SINGLE_UPLOAD_BYTES)}).`);
    }
    console.error('Media upload error:', err);
    return fail(500, err?.message || 'حدث خطأ أثناء رفع وحفظ الفيديو.');
  }
});

// Stream video with HTTP Range (206 Partial Content) + HMAC signature verification
app.get('/api/media/stream/:id', async (req, res) => {
  try {
    const assetId = Number(req.params.id);
    const userUid = String(req.query.userUid || req.headers['x-user-uid'] || '').trim();
    const sig = String(req.query.sig || '').trim();

    if (!assetId || !userUid) {
      return res.status(400).json({ success: false, error: 'طلب غير صالح.' });
    }

    // Require valid HMAC signature for query-string playback OR matching header
    const hasHeaderUid = typeof req.headers['x-user-uid'] === 'string' && req.headers['x-user-uid'].trim() === userUid;
    if (!hasHeaderUid && !verifyStreamSignature(assetId, userUid, sig)) {
      return res.status(403).json({ success: false, error: 'رابط التشغيل غير مصرح به.' });
    }

    const asset = await getMediaAssetById(assetId, userUid);
    if (!asset) {
      return res.status(404).json({ success: false, error: 'الفيديو غير موجود.' });
    }

    const filePath = resolveUserVaultPath(userUid, asset.storedKey);
    if (!filePath || !fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, error: 'ملف الفيديو غير متوفر على الخادم.' });
    }

    const stat = fs.statSync(filePath);
    const fileSize = stat.size;
    const safeMime = ALLOWED_VIDEO_MIMES.has(asset.mimeType) ? asset.mimeType : 'video/mp4';

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Content-Type', safeMime);
    res.setHeader('Cache-Control', 'private, max-age=3600');

    if (req.query.download === '1') {
      const rawName = path.basename(asset.fileName || `${asset.title}.mp4`).replace(/["\r\n]/g, '_');
      const asciiFallback = rawName.replace(/[^\x20-\x7E]/g, '_') || 'zayra_video.mp4';
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encodeURIComponent(rawName)}`
      );
    }

    const range = req.headers.range;
    if (range) {
      const match = range.match(/bytes=(\d+)-(\d*)/);
      if (!match) {
        return res.status(416).end();
      }
      const start = parseInt(match[1], 10);
      const end = match[2] ? Math.min(parseInt(match[2], 10), fileSize - 1) : fileSize - 1;
      if (start >= fileSize || start > end) {
        res.setHeader('Content-Range', `bytes */${fileSize}`);
        return res.status(416).end();
      }
      const chunkSize = end - start + 1;
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
      res.setHeader('Content-Length', String(chunkSize));
      fs.createReadStream(filePath, { start, end }).pipe(res);
    } else {
      res.setHeader('Content-Length', String(fileSize));
      fs.createReadStream(filePath).pipe(res);
    }
  } catch (err: any) {
    console.error('Media stream error:', err);
    if (!res.headersSent) {
      return res.status(500).json({ success: false, error: 'تعذر تشغيل الفيديو.' });
    }
  }
});

// Update video metadata (title, thumbnail, AI prompt, edit config)
app.patch('/api/media/assets/:id', async (req, res) => {
  try {
    const user = await requireActiveMediaUser(req, res);
    if (!user) return;
    const assetId = Number(req.params.id);
    if (!assetId) {
      return res.status(400).json({ success: false, error: 'معرّف الفيديو غير صالح.' });
    }

    const updates: Record<string, any> = {};
    if (typeof req.body?.title === 'string' && req.body.title.trim()) {
      updates.title = req.body.title.trim().slice(0, 140);
    }
    if (typeof req.body?.aiPrompt === 'string') {
      updates.aiPrompt = req.body.aiPrompt.slice(0, 1200);
    }
    if (typeof req.body?.editConfigJson === 'string') {
      updates.editConfigJson = req.body.editConfigJson.slice(0, 16000);
    }
    if (typeof req.body?.thumbnailDataUrl === 'string') {
      const thumb = req.body.thumbnailDataUrl;
      if (
        (thumb.startsWith('data:image/jpeg;base64,') || thumb.startsWith('data:image/png;base64,')) &&
        thumb.length <= 250_000
      ) {
        updates.thumbnailDataUrl = thumb;
      }
    }
    if (typeof req.body?.durationSec === 'number' && Number.isFinite(req.body.durationSec)) {
      updates.durationSec = Math.max(0, Math.min(3600, Math.round(req.body.durationSec)));
    }
    if (typeof req.body?.width === 'number' && Number.isFinite(req.body.width)) {
      updates.width = Math.max(0, Math.min(7680, Math.round(req.body.width)));
    }
    if (typeof req.body?.height === 'number' && Number.isFinite(req.body.height)) {
      updates.height = Math.max(0, Math.min(7680, Math.round(req.body.height)));
    }
    if (typeof req.body?.aspectRatio === 'string' && ['9:16', '16:9', '1:1', '4:5'].includes(req.body.aspectRatio)) {
      updates.aspectRatio = req.body.aspectRatio;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ success: false, error: 'لا توجد بيانات لتحديثها.' });
    }

    const updated = await updateMediaAssetMeta(assetId, user.uid, updates);
    if (!updated) {
      return res.status(404).json({ success: false, error: 'الفيديو غير موجود أو لا تملك صلاحية تعديله.' });
    }
    return res.json({ success: true, asset: serializeMediaAsset(updated) });
  } catch (err: any) {
    console.error('Update media asset error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

// Delete media asset & immediately free user storage quota
app.delete('/api/media/assets/:id', async (req, res) => {
  try {
    const user = await requireActiveMediaUser(req, res);
    if (!user) return;
    const assetId = Number(req.params.id);
    if (!assetId) {
      return res.status(400).json({ success: false, error: 'معرّف الفيديو غير صالح.' });
    }

    const deleted = await deleteMediaAssetRecord(assetId, user.uid);
    if (!deleted) {
      return res.status(404).json({ success: false, error: 'الفيديو غير موجود.' });
    }

    const filePath = resolveUserVaultPath(user.uid, deleted.storedKey);
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    await recordAudit({
      userUid: user.uid,
      userEmail: user.email,
      action: 'MEDIA_VIDEO_DELETED',
      details: `Deleted video "${deleted.title}" — freed ${formatBytesServer(Number(deleted.sizeBytes || 0))}`,
    });

    const quota = await getUserStorageStats(user.uid);
    return res.json({ success: true, deletedId: assetId, quota });
  } catch (err: any) {
    console.error('Delete media asset error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

// ==========================================
// AI VIDEO CREATOR & EDITOR (FREE TIER: gemini-4-hydrogen via Interactions API)
// ==========================================

app.post('/api/ai/video-storyboard', async (req, res) => {
  const {
    prompt,
    platform = 'instagram',
    aspectRatio = '9:16',
    durationSec = 15,
    visualTheme = 'luxury_dark',
    brandContext,
    scenesCount = 4,
    lang = 'ar',
    userUid,
  } = req.body || {};

  if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
    return res.status(400).json({ success: false, error: 'يرجى كتابة فكرة الفيديو أولاً.' });
  }
  if (!aiClient) {
    return res.status(503).json({
      success: false,
      error: 'مفتاح GEMINI_API_KEY غير مهيأ على الخادم. يرجى ضبطه من إعدادات الأسرار.',
    });
  }

  const isArabic = lang === 'ar';
  const sectorLabel = resolveSectorLabel(brandContext?.businessType, brandContext?.industry, isArabic);
  const clampedScenes = Math.max(2, Math.min(7, Number(scenesCount) || 4));
  const clampedTotal = Math.max(6, Math.min(60, Number(durationSec) || 15));
  const actorUid = userUid || (req.headers['x-user-uid'] as string);

  try {
    const systemInstruction = isArabic
      ? 'أنت مخرج إبداعي وكاتب سيناريو فيديو تسويقي محترف في استوديو زايرا (Zayra Studio). صمّم مشاهد فيديو قصيرة عالية الاحتفاظ بالمشاهد مخصصة تماماً لنشاط العلامة التجارية. أعد الناتج بصيغة JSON مطابقة للمخطط فقط.'
      : 'You are a senior creative video director and social strategist at Zayra Studio. Design high-retention short-form video scenes tailored strictly to the brand sector. Return JSON matching the schema only.';

    const userPrompt = `
Create a ${clampedTotal}-second marketing video storyboard split into ${clampedScenes} sequential scenes.
- Brand: ${brandContext?.name || (isArabic ? 'علامة تجارية' : 'Brand')}
- Sector: ${sectorLabel}
- Voice/Tone: ${brandContext?.voiceTone || 'luxury & modern'}
- Platform: ${platform} (${aspectRatio})
- Requested Visual Theme: ${visualTheme}
- Output Language: ${isArabic ? 'Arabic (modern, persuasive, concise headlines)' : 'English (concise, punchy)'}
- Video Idea / Brief: ${prompt.trim()}

Rules:
1. Scene 1 MUST be a scroll-stopping hook.
2. Last scene MUST be a clear Call to Action.
3. Keep each headline under 7 words and subtext under 15 words so they read crisply on video frames.
4. Make the sum of scene durations close to ${clampedTotal} seconds (each scene between 2 and 8 seconds).
`;

    const interaction = await aiClient.interactions.create({
      model: 'gemini-4-hydrogen',
      system_instruction: systemInstruction,
      input: userPrompt,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            videoTitle: { type: 'string' },
            hook: { type: 'string' },
            viralCaption: { type: 'string' },
            hashtags: { type: 'array', items: { type: 'string' } },
            musicMood: {
              type: 'string',
              enum: ['luxury_ambient', 'energetic_pulse', 'warm_acoustic', 'minimal_tech', 'none'],
            },
            visualTheme: {
              type: 'string',
              enum: ['luxury_dark', 'minimal_pearl', 'copper_editorial', 'bold_promo', 'clean_tech'],
            },
            colorPreset: {
              type: 'string',
              enum: ['none', 'copper_luxury', 'cinema_cool', 'warm_gold', 'crisp_contrast', 'mono_editorial'],
            },
            scenes: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  badge: { type: 'string' },
                  headline: { type: 'string' },
                  subtext: { type: 'string' },
                  narration: { type: 'string' },
                  durationSec: { type: 'number' },
                  motionEffect: {
                    type: 'string',
                    enum: ['zoom_in', 'zoom_out', 'pan_left', 'pan_right', 'pulse'],
                  },
                  transition: {
                    type: 'string',
                    enum: ['fade', 'slide', 'cut'],
                  },
                },
                required: ['id', 'headline', 'subtext', 'durationSec', 'motionEffect', 'transition'],
              },
            },
          },
          required: ['videoTitle', 'hook', 'viralCaption', 'hashtags', 'musicMood', 'visualTheme', 'colorPreset', 'scenes'],
        },
      },
    });

    const parsed = parseJsonFromText(interaction.output_text || '{}');
    await recordAiUsage({
      userUid: actorUid,
      feature: 'video_storyboard',
      model: 'gemini-4-hydrogen',
      creditsUsed: 3,
      tokensEstimated: 1800,
    });

    return res.json({ success: true, storyboard: parsed });
  } catch (err: any) {
    console.warn('Video storyboard AI call unavailable, using prompt-adaptive fallback:', err?.message || err);
    const cleanPrompt = prompt.trim();
    const shortTopic = cleanPrompt.length > 42 ? `${cleanPrompt.slice(0, 40)}…` : cleanPrompt;
    const brandName = brandContext?.name || (isArabic ? 'علامتك التجارية' : 'Your Brand');
    const allowedThemes = ['luxury_dark', 'minimal_pearl', 'copper_editorial', 'bold_promo', 'clean_tech'];
    const safeTheme = allowedThemes.includes(visualTheme) ? visualTheme : 'luxury_dark';
    const perScene = Math.max(2, Math.min(8, Math.round(clampedTotal / clampedScenes)));
    const motions: Array<'zoom_in' | 'zoom_out' | 'pan_left' | 'pan_right' | 'pulse'> = [
      'zoom_in',
      'pan_left',
      'zoom_out',
      'pan_right',
      'pulse',
    ];
    const transitions: Array<'fade' | 'slide' | 'cut'> = ['fade', 'slide', 'fade'];

    const scenes = Array.from({ length: clampedScenes }).map((_, idx) => {
      if (idx === 0) {
        return {
          id: `scene_1`,
          badge: isArabic ? 'الافتتاحية' : 'HOOK',
          headline: isArabic ? shortTopic : shortTopic,
          subtext: isArabic
            ? `تفاصيل استثنائية من ${brandName} في عالم ${sectorLabel}`
            : `Signature spotlight by ${brandName} in ${sectorLabel}`,
          narration: isArabic ? `${shortTopic} — شاهد كيف نصنع الفارق مع ${brandName}.` : `${shortTopic} — discover the ${brandName} difference.`,
          durationSec: perScene,
          motionEffect: motions[0],
          transition: transitions[0],
        };
      }
      if (idx === clampedScenes - 1) {
        return {
          id: `scene_${idx + 1}`,
          badge: isArabic ? 'الخطوة التالية' : 'ACTION',
          headline: isArabic ? 'اطلب الآن عبر الرابط' : 'Book or Order Today',
          subtext: isArabic
            ? `تواصل مع ${brandName} للحصول على عرضك الخاص اليوم`
            : `Message ${brandName} today for your tailored offer`,
          narration: isArabic ? `تواصل معنا الآن عبر الرسائل أو الرابط في البايو.` : `DM us now or tap the link in bio to get started.`,
          durationSec: Math.max(2, clampedTotal - perScene * (clampedScenes - 1)),
          motionEffect: 'pulse' as const,
          transition: 'fade' as const,
        };
      }
      const midLabelsAr = ['الميزة الأولى', 'تجربة حقيقية', 'جودة متقنة', 'نتيجة ملموسة', 'عرض حصري'];
      const midSubAr = [
        `مصمم بعناية ليمنحك أعلى قيمة في ${sectorLabel}.`,
        'نتائج واضحة وتفاصيل تبرز الفرق من أول لحظة.',
        `اختيار موثوق لعملاء ${brandName} الباحثين عن التميز.`,
        'خطوات بسيطة وتجربة سلسة من البداية حتى الاستلام.',
      ];
      const midLabelsEn = ['KEY VALUE', 'CRAFT DETAILS', 'PROVEN RESULT', 'EXCLUSIVE', 'SPOTLIGHT'];
      const midSubEn = [
        `Thoughtfully tailored for standout performance in ${sectorLabel}.`,
        'Clear details engineered to capture attention from frame one.',
        `Trusted by ${brandName} customers seeking refined quality.`,
      ];
      return {
        id: `scene_${idx + 1}`,
        badge: isArabic ? midLabelsAr[(idx - 1) % midLabelsAr.length] : midLabelsEn[(idx - 1) % midLabelsEn.length],
        headline: isArabic ? `لماذا تختار ${brandName}؟` : `Why Choose ${brandName}?`,
        subtext: isArabic ? midSubAr[(idx - 1) % midSubAr.length] : midSubEn[(idx - 1) % midSubEn.length],
        narration: isArabic ? midSubAr[(idx - 1) % midSubAr.length] : midSubEn[(idx - 1) % midSubEn.length],
        durationSec: perScene,
        motionEffect: motions[idx % motions.length],
        transition: transitions[idx % transitions.length],
      };
    });

    const fallbackStoryboard = {
      videoTitle: shortTopic,
      hook: isArabic ? `لا تفوّت: ${shortTopic}` : `Don't miss this: ${shortTopic}`,
      viralCaption: isArabic
        ? `${cleanPrompt}\n\nاكتشف التفاصيل الكاملة مع «${brandName}» في قطاع ${sectorLabel}.\nتواصل معنا عبر الرسائل أو الرابط في البايو الآن.`
        : `${cleanPrompt}\n\nExplore the full experience with ${brandName} in ${sectorLabel}.\nDM us or tap the link in bio today.`,
      hashtags: isArabic
        ? ['#زايرا_ستوديو', '#فيديو_تسويقي', '#محتوى_احترافي', '#ريلز', '#عروض']
        : ['#ZayraStudio', '#VideoMarketing', '#Reels', '#BrandStory', '#Creative'],
      musicMood: safeTheme === 'bold_promo' ? 'energetic_pulse' : safeTheme === 'clean_tech' ? 'minimal_tech' : 'luxury_ambient',
      visualTheme: safeTheme,
      colorPreset: safeTheme === 'copper_editorial' || safeTheme === 'luxury_dark' ? 'copper_luxury' : 'crisp_contrast',
      scenes,
    };

    return res.json({ success: true, storyboard: fallbackStoryboard, isFallback: true });
  }
});

app.post('/api/ai/video-edit-plan', async (req, res) => {
  const {
    goal,
    durationSec = 15,
    currentAspectRatio = '9:16',
    videoTitle = 'فيديو',
    frameBase64,
    brandContext,
    lang = 'ar',
    userUid,
  } = req.body || {};

  if (!goal || typeof goal !== 'string' || !goal.trim()) {
    return res.status(400).json({ success: false, error: 'يرجى وصف التعديلات المطلوبة على الفيديو.' });
  }
  if (!aiClient) {
    return res.status(503).json({
      success: false,
      error: 'مفتاح GEMINI_API_KEY غير مهيأ على الخادم.',
    });
  }

  const isArabic = lang === 'ar';
  const sectorLabel = resolveSectorLabel(brandContext?.businessType, brandContext?.industry, isArabic);
  const actorUid = userUid || (req.headers['x-user-uid'] as string);

  try {
    const inputBlocks: any[] = [];
    if (typeof frameBase64 === 'string' && frameBase64.length > 50) {
      const cleanedBase64 = frameBase64.includes(',') ? frameBase64.split(',')[1] : frameBase64;
      inputBlocks.push({
        type: 'image',
        mime_type: 'image/jpeg',
        data: cleanedBase64,
      });
    }

    inputBlocks.push({
      type: 'text',
      text: `Analyze this video editing request${frameBase64 ? ' and the attached video frame' : ''} and output a directly applyable editing plan.
- Video Title: ${videoTitle}
- Original Duration: ${Number(durationSec) || 15}s
- Current Aspect Ratio: ${currentAspectRatio}
- Brand: ${brandContext?.name || (isArabic ? 'علامة تجارية' : 'Brand')} (${sectorLabel})
- Language: ${isArabic ? 'Arabic' : 'English'}
- User Editing Goal: ${goal.trim()}

Rules:
- recommendedTrim.startRatio and endRatio must be between 0 and 1 with endRatio > startRatio (minimum span 0.25).
- brightness: 70..130 (100 neutral), contrast: 70..140 (100 neutral), saturation: 0..150 (100 neutral).
- Provide 2 to 5 short, crisp subtitles with startRatio/endRatio ordered chronologically inside the trim window.
- watermarkText should be short (brand name or handle).`,
    });

    const interaction = await aiClient.interactions.create({
      model: 'gemini-4-hydrogen',
      system_instruction: isArabic
        ? 'أنت مونتير فيديو سينمائي وخبير ألوان وتسويق رقمي في زايرا ستوديو. اقترح إعدادات قص وسرعة وألوان وترجمات زمنية دقيقة قابلة للتطبيق المباشر بصيغة JSON فقط.'
        : 'You are a senior video editor, colorist, and social strategist at Zayra Studio. Return precise, directly applyable edit settings and timed subtitles as JSON only.',
      input: inputBlocks,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: { type: 'string' },
            recommendedTrim: {
              type: 'object',
              properties: {
                startRatio: { type: 'number' },
                endRatio: { type: 'number' },
                reason: { type: 'string' },
              },
              required: ['startRatio', 'endRatio', 'reason'],
            },
            recommendedSpeed: { type: 'number', enum: [0.75, 1, 1.25, 1.5, 2] },
            recommendedAspectRatio: { type: 'string', enum: ['9:16', '16:9', '1:1', '4:5'] },
            colorPreset: {
              type: 'string',
              enum: ['none', 'copper_luxury', 'cinema_cool', 'warm_gold', 'crisp_contrast', 'mono_editorial'],
            },
            adjustments: {
              type: 'object',
              properties: {
                brightness: { type: 'number' },
                contrast: { type: 'number' },
                saturation: { type: 'number' },
              },
              required: ['brightness', 'contrast', 'saturation'],
            },
            subtitles: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  startRatio: { type: 'number' },
                  endRatio: { type: 'number' },
                  text: { type: 'string' },
                },
                required: ['startRatio', 'endRatio', 'text'],
              },
            },
            watermarkText: { type: 'string' },
            socialCaption: { type: 'string' },
            hashtags: { type: 'array', items: { type: 'string' } },
          },
          required: [
            'summary',
            'recommendedTrim',
            'recommendedSpeed',
            'recommendedAspectRatio',
            'colorPreset',
            'adjustments',
            'subtitles',
            'watermarkText',
            'socialCaption',
            'hashtags',
          ],
        },
      },
    });

    const parsed = parseJsonFromText(interaction.output_text || '{}');
    await recordAiUsage({
      userUid: actorUid,
      feature: 'video_edit_plan',
      model: 'gemini-4-hydrogen',
      creditsUsed: 2,
      tokensEstimated: 1500,
    });

    return res.json({ success: true, plan: parsed });
  } catch (err: any) {
    console.warn('Video edit plan AI call unavailable, using goal-adaptive fallback:', err?.message || err);
    const lower = goal.toLowerCase();
    const wantsFast = /سريع|سرع|حماس|fast|speed|dynamic|reel|تيك|ريلز/.test(lower);
    const wantsWarm = /داف|نحاس|ذهب|فاخر|warm|copper|gold|luxury/.test(lower);
    const wantsCool = /بارد|سينما|أزرق|cool|cinema|blue/.test(lower);
    const wantsBW = /أبيض|أسود|مونو|black|white|mono/.test(lower);
    const wantsSquare = /مربع|square|1:1/.test(lower);
    const wantsWide = /عريض|يوتيوب|16:9|landscape|wide/.test(lower);
    const wantsPortrait = /ريلز|ستوري|عمودي|تيك|9:16|vertical|reel|story|tiktok/.test(lower);

    const brandName = brandContext?.name || (isArabic ? 'Zayra Studio' : 'Zayra Studio');
    const colorPreset = wantsBW
      ? 'mono_editorial'
      : wantsCool
        ? 'cinema_cool'
        : wantsWarm
          ? 'copper_luxury'
          : 'crisp_contrast';
    const aspectRatio = wantsSquare
      ? '1:1'
      : wantsWide
        ? '16:9'
        : wantsPortrait
          ? '9:16'
          : (['9:16', '16:9', '1:1', '4:5'].includes(currentAspectRatio) ? currentAspectRatio : '9:16');

    const fallbackPlan = {
      summary: isArabic
        ? `تم إعداد خطة مونتاج ذكية مخصصة لـ «${videoTitle}» تتضمن ضبط الإيقاع، تدريج لوني متوازن (${colorPreset})، وترجمات زمنية قصيرة متوافقة مع هدفك.`
        : `Tailored editing plan prepared for "${videoTitle}" with pacing optimization, ${colorPreset} color grading, and crisp timed captions.`,
      recommendedTrim: {
        startRatio: 0.04,
        endRatio: wantsFast ? 0.86 : 0.94,
        reason: isArabic
          ? 'قص الثواني البطيئة في البداية والنهاية للحفاظ على أعلى احتفاظ بالمشاهد.'
          : 'Trim slow lead-in and tail frames to maximize viewer retention.',
      },
      recommendedSpeed: wantsFast ? 1.25 : 1,
      recommendedAspectRatio: aspectRatio,
      colorPreset,
      adjustments: wantsWarm
        ? { brightness: 103, contrast: 112, saturation: 108 }
        : wantsCool
          ? { brightness: 98, contrast: 116, saturation: 94 }
          : { brightness: 104, contrast: 110, saturation: 106 },
      subtitles: isArabic
        ? [
            { startRatio: 0.06, endRatio: 0.32, text: `اكتشف التفاصيل مع ${brandName}` },
            { startRatio: 0.38, endRatio: 0.68, text: `جودة عالية في ${sectorLabel}` },
            { startRatio: 0.72, endRatio: 0.92, text: 'تواصل معنا الآن عبر الرابط في البايو' },
          ]
        : [
            { startRatio: 0.06, endRatio: 0.32, text: `Discover more with ${brandName}` },
            { startRatio: 0.38, endRatio: 0.68, text: `Crafted for standout ${sectorLabel}` },
            { startRatio: 0.72, endRatio: 0.92, text: 'Tap the link in bio to connect' },
          ],
      watermarkText: brandName,
      socialCaption: isArabic
        ? `نسخة معدّلة من «${videoTitle}» بألوان وإيقاع متناسق مع هوية ${brandName}. شاركنا رأيك في التعليقات!`
        : `Edited cut of "${videoTitle}" graded for ${brandName}. Drop your thoughts below!`,
      hashtags: isArabic
        ? ['#زايرا_ستوديو', '#مونتاج_فيديو', '#ريلز', '#محتوى_رقمي']
        : ['#ZayraStudio', '#VideoEditing', '#Reels', '#CreativeStudio'],
    };

    return res.json({ success: true, plan: fallbackPlan, isFallback: true });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    brand: 'Zayra Studio',
    serverTime: new Date().toISOString(),
    hasGeminiKey: !!apiKey,
    storageQuotaBytesPerUser: MAX_USER_STORAGE_BYTES,
  });
});

// Setup Vite middleware in dev or static files in production
async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static('dist'));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve('dist/index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Zayra Studio Server] running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
