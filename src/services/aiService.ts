import { Brand, BrandProfile, PostFormat, SocialPlatform, SentimentType, PageScanResult, TodayOpportunity, AdCampaign } from '../types';
import { auth } from '../lib/firebase';

function buildHeaders(): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const uid = auth.currentUser?.uid;
  if (uid) {
    headers['x-user-uid'] = uid;
  }
  return headers;
}

function withUserUid<T extends Record<string, any>>(params: T): T & { userUid?: string } {
  const uid = auth.currentUser?.uid;
  return uid ? { ...params, userUid: uid } : params;
}

export class AIBrandAnalysisService {
  static async analyzeBrand(params: {
    brandInfo: any;
    audience: any;
    voice: any;
    strategy: any;
    lang?: 'ar' | 'en';
  }): Promise<BrandProfile> {
    const res = await fetch('/api/ai/brand-analysis', {
      method: 'POST',
      headers: buildHeaders(),
      body: JSON.stringify(withUserUid(params)),
    });
    const data = await res.json();
    if (!data.success || !data.profile) {
      throw new Error(data.error || 'Failed to analyze brand');
    }
    return data.profile;
  }

  static async scanPage(params: {
    platform: SocialPlatform;
    pageName: string;
    pageUrl?: string;
  }): Promise<PageScanResult> {
    const res = await fetch('/api/ai/page-scan', {
      method: 'POST',
      headers: buildHeaders(),
      body: JSON.stringify(withUserUid(params)),
    });
    const data = await res.json();
    if (!data.success || !data.result) {
      throw new Error(data.error || 'Failed to scan page');
    }
    return data.result;
  }
}

export class AIContentService {
  static async generateContent(params: {
    brandContext: Partial<Brand>;
    platform: SocialPlatform;
    format: PostFormat;
    goal: string;
    topic: string;
    productOrService: string;
    tone?: string;
    audience?: string;
    lang?: 'ar' | 'en';
  }): Promise<{
    postIdea: string;
    hook: string;
    caption: string;
    headline: string;
    cta: string;
    hashtags: string[];
    keywords: string[];
    visualConcept: {
      creativeBrief: string;
      visualPrompt: string;
      layoutStyle: string;
      colorPalette: string[];
      recommendedMedia: 'photo' | 'reel_video' | 'carousel' | 'story_graphic';
    };
  }> {
    const res = await fetch('/api/ai/content-generate', {
      method: 'POST',
      headers: buildHeaders(),
      body: JSON.stringify(withUserUid(params)),
    });
    const data = await res.json();
    if (!data.success || !data.content) {
      throw new Error(data.error || 'Failed to generate content');
    }
    return data.content;
  }
}

export class AIMarketingService {
  static async sendConsultantMessage(params: {
    messages: Array<{ role: 'user' | 'assistant'; content: string }>;
    brandContext: Partial<Brand>;
  }): Promise<string> {
    const res = await fetch('/api/ai/consultant-chat', {
      method: 'POST',
      headers: buildHeaders(),
      body: JSON.stringify(withUserUid(params)),
    });
    const data = await res.json();
    if (!data.success || !data.reply) {
      throw new Error(data.error || 'Failed to get consultant response');
    }
    return data.reply;
  }

  static async generateCampaignStrategy(params: {
    brandContext: Partial<Brand>;
    objective: string;
    productOrService: string;
    budget: number;
    duration: number;
    platforms: SocialPlatform[];
    targetAudience: any;
    lang?: 'ar' | 'en';
  }): Promise<AdCampaign['aiStrategy']> {
    const res = await fetch('/api/ai/campaign-strategy', {
      method: 'POST',
      headers: buildHeaders(),
      body: JSON.stringify(withUserUid(params)),
    });
    const data = await res.json();
    if (!data.success || !data.strategy) {
      throw new Error(data.error || 'Failed to generate ad strategy');
    }
    return data.strategy;
  }
}

export class AIReplyService {
  static async suggestReplies(params: {
    commentText: string;
    brandContext: Partial<Brand>;
    platform?: SocialPlatform;
  }): Promise<{
    sentiment: SentimentType;
    priority: 'high' | 'medium' | 'low';
    suggestedReplies: Array<{ type: 'professional' | 'friendly' | 'concise'; text: string }>;
  }> {
    const res = await fetch('/api/ai/reply-suggest', {
      method: 'POST',
      headers: buildHeaders(),
      body: JSON.stringify(withUserUid(params)),
    });
    const data = await res.json();
    if (!data.success || !data.data) {
      throw new Error(data.error || 'Failed to analyze reply');
    }
    return data.data;
  }
}

export class AITrendService {
  static async fetchOpportunities(params: {
    brandContext: Partial<Brand>;
    lang?: 'ar' | 'en';
  }): Promise<TodayOpportunity[]> {
    const res = await fetch('/api/ai/opportunities', {
      method: 'POST',
      headers: buildHeaders(),
      body: JSON.stringify(withUserUid(params)),
    });
    const data = await res.json();
    if (!data.success || !data.opportunities) {
      throw new Error(data.error || 'Failed to fetch opportunities');
    }
    return data.opportunities;
  }
}

export class AISchedulingService {
  static getRecommendedTime(platform: SocialPlatform, dayOfWeek: number): { time: string; confidence: number; reason: string } {
    const recommendations: Record<SocialPlatform, { time: string; confidence: number; reason: string }> = {
      instagram: { time: '8:45 PM', confidence: 94, reason: 'ذروة تصفح المحتوى المرئي وتفاعل القصص' },
      tiktok: { time: '10:15 PM', confidence: 91, reason: 'ذروة مشاهدة الفيديوهات القصيرة المسائية' },
      facebook: { time: '1:30 PM', confidence: 85, reason: 'ذروة التصفح اليومي وتفاعل العائلات' },
      snapchat: { time: '6:30 PM', confidence: 88, reason: 'نافذة التخطيط المسائي ومشاركة القصص' },
    };
    return recommendations[platform] || { time: '8:00 PM', confidence: 80, reason: 'نافذة النشاط العام للجمهور' };
  }
}

export class AIAnalyticsService {
  static analyzePerformancePattern(postMetrics: { reach: number; engagementRate: number; shares: number }): {
    whyItWorked: string;
    howToRecreate: string;
  } {
    if (postMetrics.shares > 100) {
      return {
        whyItWorked: 'انتشار مرتفع مدفوع بقوة البداية البصرية ودعوة المشاركة الصريحة في أول ثانيتين.',
        howToRecreate: 'أعد استخدام نفس إيقاع المونتاج مع عرض منتج جديد وسؤال تفاعلي واضح في الكابشن.',
      };
    }
    return {
      whyItWorked: 'ارتباط محلي جيد وعرض واضح شجع على الحفظ والتعليق.',
      howToRecreate: 'انشر في نفس التوقيت المسائي مع هوك يبرز القيمة المحدودة زمنياً.',
    };
  }
}
