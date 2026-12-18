import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../lib/i18n';
import {
  PostFormat,
  SocialPlatform,
  ContentItem,
} from '../../types';
import { AIContentService } from '../../services/aiService';
import zayraShowcaseImg from '../../assets/images/zayra_brand_showcase_1797478761310.jpg';
import zayraReelImg from '../../assets/images/zayra_social_reel_1797478759470.jpg';
import zayraHeroImg from '../../assets/images/zayra_hero_studio_1797478758244.jpg';
import {
  Sparkles,
  RefreshCw,
  Copy,
  CalendarCheck,
  Send,
  Save,
  Check,
  Smartphone,
  Flame,
  Layers,
  Palette,
  Image as ImageIcon,
  Share2,
  Clock,
  Eye,
  Sliders,
  Maximize2,
  Tag,
  Hash,
  Compass,
} from 'lucide-react';

export const DesignMediaStudio: React.FC = () => {
  const {
    activeBrand,
    socialAccounts,
    addContentItem,
    publishPostNow,
    studioPreload,
    setStudioPreload,
    addToast,
  } = useApp();
  const { t, language } = useI18n();

  // Generator inputs
  const [platform, setPlatform] = useState<SocialPlatform>('instagram');
  const [format, setFormat] = useState<PostFormat>('instagram_reel');
  const [goal, setGoal] = useState<string>('تفاعل وفيرال (Viral Reach & Shares)');
  const [topic, setTopic] = useState<string>('');
  const [productOrService, setProductOrService] = useState<string>('');
  const [tone, setTone] = useState<string>(activeBrand.brandVoice.primaryTone || 'friendly');
  const [audience, setAudience] = useState<string>(activeBrand.targetAudience.location || '');

  // Handle incoming preloads from Opportunities or Quick Actions
  useEffect(() => {
    if (studioPreload) {
      if (studioPreload.topic) setTopic(studioPreload.topic);
      if (studioPreload.platform) setPlatform(studioPreload.platform);
      if (studioPreload.format) setFormat(studioPreload.format);
      setStudioPreload(null);
    }
  }, [studioPreload, setStudioPreload]);

  // Loading & generation state
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedData, setGeneratedData] = useState<{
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
  }>({
    postIdea: 'فكرة منشور تسويقي مخصص لهوية علامتك التجارية في زايرا ستوديو.',
    hook: 'اكتب الهوك الجاذب لأول 3 ثوانٍ أو اضغط إعادة التوليد الذكي...',
    caption: 'اكتب نص المنشور أو استخدم محرك Gemini 4 Hydrogen لصياغة محتوى متوافق مع علامتك التجارية.',
    headline: activeBrand.name || 'Zayra Studio',
    cta: 'تواصل معنا عبر الرسائل أو الرابط في البايو',
    hashtags: ['#ZayraStudio', '#تسويق_رقمي', '#محتوى_إبداعي'],
    keywords: ['محتوى إبداعي', 'تسويق رقمي'],
    visualConcept: {
      creativeBrief: 'اضغط على زر التوليد بالذكاء الاصطناعي للحصول على توجيهات التصوير والإضاءة والسيناريو الكامل.',
      visualPrompt:
        'Editorial luxury brand photography, warm copper lighting highlights, slate backdrop, crisp commercial composition.',
      layoutStyle: 'Editorial Copper & Slate',
      colorPalette: ['#C87D55', '#16161A', '#F5F2EB'],
      recommendedMedia: 'reel_video',
    },
  });

  // Editable fields in Content Editor
  const [editableHook, setEditableHook] = useState(generatedData.hook);
  const [editableCaption, setEditableCaption] = useState(generatedData.caption);
  const [editableHeadline, setEditableHeadline] = useState(generatedData.headline);
  const [editableCta, setEditableCta] = useState(generatedData.cta);
  const [editableHashtags, setEditableHashtags] = useState(generatedData.hashtags.join(' '));
  const [selectedPreviewPlatform, setSelectedPreviewPlatform] = useState<SocialPlatform>(platform);

  // Sync editable fields when new data is generated
  useEffect(() => {
    setEditableHook(generatedData.hook);
    setEditableCaption(generatedData.caption);
    setEditableHeadline(generatedData.headline);
    setEditableCta(generatedData.cta);
    setEditableHashtags(generatedData.hashtags.join(' '));
    setSelectedPreviewPlatform(platform);
  }, [generatedData, platform]);

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const data = await AIContentService.generateContent({
        brandContext: activeBrand,
        platform,
        format,
        goal,
        topic,
        productOrService,
        tone,
        audience,
        lang: language,
      });
      setGeneratedData(data);
      addToast({
        type: 'success',
        title: 'تم توليد المحتوى والتصميم الذكي',
        message: 'تم تجهيز الهوك، الكابشن، الوسوم، والمفهوم البصري بنجاح.',
      });
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'تنبيه التوليد',
        message: err.message,
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveDraft = () => {
    addContentItem({
      brandId: activeBrand.id,
      workspaceId: activeBrand.workspaceId,
      title: editableHeadline || topic,
      topic,
      platform,
      format,
      goal,
      hook: editableHook,
      caption: editableCaption,
      headline: editableHeadline,
      cta: editableCta,
      hashtags: editableHashtags.split(' ').filter(Boolean),
      keywords: generatedData.keywords,
      visualConcept: generatedData.visualConcept,
      imageUrl: zayraShowcaseImg,
      status: 'draft',
    });
  };

  const handleSchedulePost = () => {
    // Set for tomorrow evening peak
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(20, 30, 0, 0);

    addContentItem({
      brandId: activeBrand.id,
      workspaceId: activeBrand.workspaceId,
      title: editableHeadline || topic,
      topic,
      platform,
      format,
      goal,
      hook: editableHook,
      caption: editableCaption,
      headline: editableHeadline,
      cta: editableCta,
      hashtags: editableHashtags.split(' ').filter(Boolean),
      keywords: generatedData.keywords,
      visualConcept: generatedData.visualConcept,
      imageUrl: zayraShowcaseImg,
      status: 'scheduled',
      scheduledFor: tomorrow.toISOString(),
    });
  };

  const handlePublishNow = async () => {
    const item = addContentItem({
      brandId: activeBrand.id,
      workspaceId: activeBrand.workspaceId,
      title: editableHeadline || topic,
      topic,
      platform,
      format,
      goal,
      hook: editableHook,
      caption: editableCaption,
      headline: editableHeadline,
      cta: editableCta,
      hashtags: editableHashtags.split(' ').filter(Boolean),
      keywords: generatedData.keywords,
      visualConcept: generatedData.visualConcept,
      imageUrl: zayraShowcaseImg,
      status: 'draft',
    });
    await publishPostNow(item.id);
  };

  const handleCopyCaption = () => {
    const fullText = `${editableHook}\n\n${editableCaption}\n\n${editableCta}\n\n${editableHashtags}`;
    navigator.clipboard.writeText(fullText);
    addToast({
      type: 'success',
      title: 'تم نسخ المحتوى بالكامل إلى الحافظة',
    });
  };

  const formatsList: Array<{ id: PostFormat; label: string }> = [
    { id: 'instagram_reel', label: 'إنستغرام ريلز (Reel)' },
    { id: 'tiktok_video', label: 'تيك توك فيروسي (TikTok)' },
    { id: 'instagram_post', label: 'منشور إنستغرام (Post)' },
    { id: 'story', label: 'ستوري تفاعلي (Story)' },
    { id: 'facebook_post', label: 'منشور فيسبوك (Facebook)' },
    { id: 'promotional_offer', label: 'عرض أو خصم ترويجي (Offer)' },
    { id: 'ugc_concept', label: 'محتوى مستخدم (UGC Concept)' },
    { id: 'educational_post', label: 'محتوى تعليمي وشرح قيمة (Educational)' },
    { id: 'snapchat_content', label: 'محتوى سناب شات' },
  ];

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-400 uppercase tracking-wider">
            <Sparkles className="w-4 h-4" />
            <span>AI Content & Media Studio</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white">{t('nav.studio')}</h1>
          <p className="text-xs sm:text-sm text-slate-400">
            توليد أفكار المحتوى الفيروسي، كتابة الكابشن والهوكات الذكية، وتصميم المفاهيم البصرية لكافة المنصات.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleGenerate}
            disabled={isGenerating}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-extrabold text-xs shadow-lg shadow-amber-500/20 transition active:scale-95 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
            <span>{isGenerating ? 'جاري التوليد بالذكاء الاصطناعي...' : t('action.regenerate')}</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Studio Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: AI Parameters & Content Editor (7 Cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Generator Configuration Panel */}
          <div className="p-5 sm:p-6 rounded-3xl bg-slate-900/90 border border-slate-800 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <span className="text-sm font-bold text-white flex items-center gap-2">
                <Sliders className="w-4 h-4 text-amber-400" />
                <span>إعدادات التوليد الذكي (AI Prompt Matrix)</span>
              </span>
              <span className="text-[11px] font-mono-num text-slate-400">Gemini 4 Hydrogen Contextual</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Platform */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">المنصة المستهدفة</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['instagram', 'tiktok', 'facebook', 'snapchat'] as SocialPlatform[]).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPlatform(p)}
                      className={`py-2 rounded-xl text-xs font-bold transition capitalize ${
                        platform === p
                          ? 'bg-amber-500 text-slate-950 shadow'
                          : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              {/* Format */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">صيغة ونوع المحتوى</label>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value as PostFormat)}
                  className="w-full px-3 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500 font-medium"
                >
                  {formatsList.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Topic */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">موضوع المنشور أو زاوية التناول</label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500 font-medium"
                  placeholder="مثال: إبراز ميزة المنتج الجديد أو قصة نجاح عميل"
                />
              </div>

              {/* Featured product */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">المنتج أو الخدمة المميزة</label>
                <input
                  type="text"
                  value={productOrService}
                  onChange={(e) => setProductOrService(e.target.value)}
                  placeholder="مثال: الباقة المتكاملة / المنتج الأكثر طلباً"
                  className="w-full px-3.5 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              {/* Goal */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">هدف المنشور</label>
                <select
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500"
                >
                  <option value="تفاعل وفيرال (Viral Reach & Shares)">تفاعل وفيرال (Viral Reach & Shares)</option>
                  <option value="حجوزات وزيارة الفرع أو المتجر (Bookings & Visits)">حجوزات وزيارة الفرع أو المتجر (Bookings & Visits)</option>
                  <option value="عرض حصري وتخفيض (Promotional Discount)">عرض حصري وتخفيض (Promotional Discount)</option>
                  <option value="توعية وبناء علامة (Brand Awareness)">توعية وبناء علامة (Brand Awareness)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Interactive Content Editor */}
          <div className="p-5 sm:p-6 rounded-3xl bg-slate-900/90 border border-slate-800 space-y-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <span className="text-sm font-bold text-white flex items-center gap-2">
                <Flame className="w-4 h-4 text-orange-400" />
                <span>محرر المحتوى والهوكات الفيروسية</span>
              </span>
              <button
                onClick={handleCopyCaption}
                className="flex items-center gap-1.5 px-3 py-1 text-xs text-amber-400 hover:text-amber-300 bg-amber-500/10 rounded-lg border border-amber-500/20 font-bold transition"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{t('action.copy')}</span>
              </button>
            </div>

            {/* Hook Editor */}
            <div>
              <label className="block text-xs font-bold text-amber-400 mb-1.5 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>الهوك الأول (أول 3 ثوانٍ - Scroll-Stopper Hook)</span>
              </label>
              <input
                type="text"
                value={editableHook}
                onChange={(e) => setEditableHook(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm font-bold bg-amber-500/5 border border-amber-500/30 rounded-xl text-amber-200 focus:outline-none focus:border-amber-400"
              />
            </div>

            {/* Caption Editor */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">نص المنشور الكامل (Caption)</label>
              <textarea
                rows={6}
                value={editableCaption}
                onChange={(e) => setEditableCaption(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500 leading-relaxed font-sans"
              />
            </div>

            {/* Headline & CTA in 2-cols */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">العنوان البصري (Headline)</label>
                <input
                  type="text"
                  value={editableHeadline}
                  onChange={(e) => setEditableHeadline(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">الدعوة للإجراء (Call to Action)</label>
                <input
                  type="text"
                  value={editableCta}
                  onChange={(e) => setEditableCta(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            {/* Hashtag Editor */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Hash className="w-3.5 h-3.5 text-amber-400" />
                <span>الهاشتاقات المستهدفة لخوارزميات المنصة</span>
              </label>
              <textarea
                rows={2}
                value={editableHashtags}
                onChange={(e) => setEditableHashtags(e.target.value)}
                className="w-full px-3.5 py-2 text-xs font-mono bg-slate-950 border border-slate-800 rounded-xl text-amber-300 focus:outline-none focus:border-amber-500"
              />
            </div>

            {/* Actions Bar */}
            <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800">
              <button
                onClick={handleSaveDraft}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition"
              >
                <Save className="w-4 h-4 text-slate-400" />
                <span>{t('action.save')}</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleSchedulePost}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/30 text-blue-300 text-xs font-bold transition"
                >
                  <CalendarCheck className="w-4 h-4" />
                  <span>{t('action.schedule_post')}</span>
                </button>

                <button
                  onClick={handlePublishNow}
                  className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 text-xs font-extrabold shadow-md shadow-amber-500/20 hover:from-amber-400 hover:to-orange-400 transition active:scale-95"
                >
                  <Send className="w-4 h-4" />
                  <span>{t('action.publish_now')}</span>
                </button>
              </div>
            </div>
          </div>

          {/* AI Design & Visual Concept Brief */}
          <div className="p-5 sm:p-6 rounded-3xl bg-slate-900/90 border border-slate-800 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <span className="text-sm font-bold text-white flex items-center gap-2">
                <Palette className="w-4 h-4 text-amber-400" />
                <span>المفهوم البصري وتوجيهات التصوير (AI Visual Concept)</span>
              </span>
              <span className="text-xs px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 font-bold">
                {generatedData.visualConcept?.layoutStyle || 'Cinematic Macro'}
              </span>
            </div>

            <div className="space-y-3">
              <div>
                <span className="text-xs font-semibold text-slate-400">توجيهات الإخراج والتصوير (Creative Brief):</span>
                <p className="text-xs text-slate-200 mt-1 leading-relaxed bg-slate-950 p-3 rounded-xl border border-slate-800">
                  {generatedData.visualConcept?.creativeBrief}
                </p>
              </div>

              <div>
                <span className="text-xs font-semibold text-slate-400">برومبت التوليد الفني (Image/Video Prompt):</span>
                <p className="text-xs text-slate-300 mt-1 font-mono bg-slate-950 p-3 rounded-xl border border-slate-800">
                  {generatedData.visualConcept?.visualPrompt}
                </p>
              </div>

              <div>
                <span className="text-xs font-semibold text-slate-400 mb-1.5 block">لوحة الألوان الموصى بها (Color Palette):</span>
                <div className="flex items-center gap-3">
                  {(generatedData.visualConcept?.colorPalette || ['#F59E0B', '#B45309', '#1E293B']).map((color, i) => (
                    <div key={i} className="flex items-center gap-1.5">
                      <div className="w-5 h-5 rounded-md border border-white/20 shadow-sm" style={{ backgroundColor: color }} />
                      <span className="text-[11px] font-mono text-slate-400">{color}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Multi-Platform Interactive Live Preview (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="sticky top-20 p-5 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <span className="text-sm font-bold text-white flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-amber-400" />
                <span>معاينة المنصات الحية (Live Mockup)</span>
              </span>
              <span className="text-[11px] text-emerald-400 font-bold">معاينة فورية</span>
            </div>

            {/* Platform Mockup Tabs */}
            <div className="grid grid-cols-4 gap-1 p-1 bg-slate-950 rounded-2xl border border-slate-800 text-xs font-bold">
              {[
                { id: 'instagram' as SocialPlatform, label: 'Instagram' },
                { id: 'tiktok' as SocialPlatform, label: 'TikTok' },
                { id: 'facebook' as SocialPlatform, label: 'Facebook' },
                { id: 'snapchat' as SocialPlatform, label: 'Snapchat' },
              ].map((p) => (
                <button
                  key={p.id}
                  onClick={() => setSelectedPreviewPlatform(p.id)}
                  className={`py-1.5 rounded-xl transition ${
                    selectedPreviewPlatform === p.id
                      ? 'bg-[#C87D55] text-[#0E0E10] font-bold shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* Phone Screen Mockup Frame */}
            {(() => {
              const previewAccount = socialAccounts.find((a) => a.platform === selectedPreviewPlatform);
              const previewName = previewAccount?.accountName || activeBrand.name || 'Zayra Studio';
              const previewHandle = previewAccount?.handle || activeBrand.name || 'zayra.studio';
              const previewAvatar = previewAccount?.avatarUrl || zayraShowcaseImg;

              return (
                <div className="mx-auto max-w-[340px] rounded-[36px] bg-slate-950 border-[6px] border-slate-800 shadow-2xl overflow-hidden relative">
                  <div className="absolute top-2 left-1/2 -translate-x-1/2 w-20 h-4 bg-slate-800 rounded-full z-20" />

                  {/* INSTAGRAM MOCKUP */}
                  {selectedPreviewPlatform === 'instagram' && (
                    <div className="pt-8 pb-4 text-slate-100 text-xs flex flex-col justify-between min-h-[520px]">
                      <div className="px-3.5 py-2 flex items-center justify-between border-b border-slate-900">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full p-[2px] bg-gradient-to-tr from-[#C87D55] via-rose-500 to-purple-600">
                            <img
                              src={previewAvatar}
                              alt={previewName}
                              className="w-full h-full rounded-full object-cover border border-slate-950"
                            />
                          </div>
                          <div>
                            <div className="font-bold text-[11px] text-white">{previewHandle}</div>
                            <div className="text-[9px] text-slate-400">{activeBrand.location || 'Studio Preview'}</div>
                          </div>
                        </div>
                        <span className="text-slate-400 font-bold">•••</span>
                      </div>

                      <div className="relative aspect-square w-full bg-slate-900 overflow-hidden">
                        <img
                          src={zayraShowcaseImg}
                          alt={editableHeadline}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute bottom-3 right-3 left-3 p-2.5 rounded-xl bg-slate-950/75 backdrop-blur-md border border-white/10 text-right">
                          <div className="font-bold text-xs text-[#D99B72]">{editableHeadline}</div>
                          <div className="text-[10px] text-white line-clamp-1">{editableHook}</div>
                        </div>
                      </div>

                      <div className="p-3.5 space-y-2">
                        <div className="flex items-center justify-between text-slate-400 font-mono-num text-[11px]">
                          <div className="flex items-center gap-3">
                            <span>إعجاب</span>
                            <span>تعليق</span>
                            <span>مشاركة</span>
                          </div>
                          <span>حفظ</span>
                        </div>

                        <div className="text-[11px] leading-relaxed text-right space-y-1">
                          <p className="font-bold text-white">{previewHandle}</p>
                          <p className="text-[#D99B72] font-bold">{editableHook}</p>
                          <p className="text-slate-300 line-clamp-3">{editableCaption}</p>
                          <p className="text-[#C87D55] text-[10px] font-bold">{editableCta}</p>
                          <p className="text-slate-500 font-mono-num text-[9px]">{editableHashtags}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TIKTOK MOCKUP */}
                  {selectedPreviewPlatform === 'tiktok' && (
                    <div className="relative min-h-[520px] bg-slate-900 flex flex-col justify-end p-4 text-white text-xs overflow-hidden">
                      <img
                        src={zayraReelImg}
                        alt={editableHeadline}
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent pointer-events-none" />

                      <div className="relative z-10 text-right space-y-1.5">
                        <div className="font-bold text-sm text-white">{previewHandle}</div>
                        <div className="font-bold text-[#D99B72] text-xs">{editableHook}</div>
                        <p className="text-slate-200 text-[11px] line-clamp-2">{editableCaption}</p>
                        <div className="text-[10px] text-[#D99B72] font-semibold">{editableCta}</div>
                      </div>
                    </div>
                  )}

                  {/* FACEBOOK MOCKUP */}
                  {selectedPreviewPlatform === 'facebook' && (
                    <div className="pt-8 pb-4 text-slate-100 text-xs flex flex-col justify-between min-h-[520px]">
                      <div className="px-3.5 py-2 flex items-center gap-2.5 border-b border-slate-900">
                        <img
                          src={previewAvatar}
                          alt={previewName}
                          className="w-8 h-8 rounded-full object-cover"
                        />
                        <div>
                          <div className="font-bold text-[11px] text-white">{previewName}</div>
                          <div className="text-[9px] text-slate-400">معاينة النشر المباشر</div>
                        </div>
                      </div>

                      <div className="p-3 text-right space-y-1">
                        <p className="font-bold text-[#D99B72]">{editableHook}</p>
                        <p className="text-slate-300 line-clamp-3">{editableCaption}</p>
                      </div>

                      <div className="aspect-video w-full bg-slate-900 overflow-hidden">
                        <img
                          src={zayraHeroImg}
                          alt={editableHeadline}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="p-3 bg-slate-900/60 border-t border-slate-900 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[9px] text-slate-400 uppercase truncate">{activeBrand.website || 'ZAYRA STUDIO'}</div>
                          <div className="font-bold text-xs text-white truncate">{editableHeadline}</div>
                        </div>
                        <span className="px-3 py-1 bg-[#C87D55] text-[#0E0E10] font-bold rounded-lg text-[10px] shrink-0">
                          تعرّف أكثر
                        </span>
                      </div>
                    </div>
                  )}

                  {/* SNAPCHAT MOCKUP */}
                  {selectedPreviewPlatform === 'snapchat' && (
                    <div className="relative min-h-[520px] bg-slate-900 flex flex-col justify-between p-4 text-white text-xs overflow-hidden">
                      <img
                        src={zayraReelImg}
                        alt={editableHeadline}
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-transparent to-black/80 pointer-events-none" />

                      <div className="relative z-10 flex items-center justify-between pt-4">
                        <span className="font-bold text-xs">{previewName}</span>
                        <span className="text-[10px] text-slate-300">معاينة</span>
                      </div>

                      <div className="relative z-10 text-center my-auto p-4 rounded-2xl bg-black/60 backdrop-blur-md border border-white/20 mx-2">
                        <div className="font-black text-sm text-[#D99B72]">{editableHeadline}</div>
                        <div className="text-xs text-white mt-1">{editableHook}</div>
                      </div>

                      <div className="relative z-10 text-center space-y-1">
                        <div className="p-2 rounded-xl bg-[#C87D55] text-[#0E0E10] font-extrabold text-xs">
                          {editableCta}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      </div>
    </div>
  );
};
