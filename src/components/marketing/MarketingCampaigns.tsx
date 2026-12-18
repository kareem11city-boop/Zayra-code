import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../lib/i18n';
import {
  AdCampaign,
  SocialPlatform,
} from '../../types';
import { AIMarketingService } from '../../services/aiService';
import {
  Megaphone,
  Sparkles,
  Bot,
  Send,
  DollarSign,
  Calendar,
  Layers,
  CheckCircle,
  AlertTriangle,
  Play,
  Pause,
  ArrowUpRight,
  TrendingUp,
  Target,
  RefreshCw,
  Copy,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
} from 'lucide-react';

export const MarketingCampaigns: React.FC = () => {
  const {
    activeBrand,
    campaigns,
    addCampaign,
    toggleCampaignStatus,
    addToast,
    setActiveView,
  } = useApp();
  const { t, direction, language } = useI18n();

  const [activeTab, setActiveTab] = useState<'campaigns' | 'builder' | 'consultant'>('campaigns');

  // Ad Builder Form State
  const [campaignName, setCampaignName] = useState(`حملة إطلاق عروض ${activeBrand.name || 'العلامة التجارية'}`);
  const [objective, setObjective] = useState<AdCampaign['objective']>('store_visits');
  const [productOrService, setProductOrService] = useState('العرض الترويجي المميز لهذا الأسبوع');
  const [budget, setBudget] = useState<number>(600);
  const [duration, setDuration] = useState<number>(14);
  const [selectedPlatforms, setSelectedPlatforms] = useState<SocialPlatform[]>(['instagram', 'tiktok']);
  const [targetLocations, setTargetLocations] = useState(activeBrand.location || 'الرياض / القاهرة / دبي - استهداف محلي');
  const [ageRange, setAgeRange] = useState('20 - 45 سنة');
  const [isGeneratingStrategy, setIsGeneratingStrategy] = useState(false);
  const [generatedStrategy, setGeneratedStrategy] = useState<AdCampaign['aiStrategy'] | null>(null);
  const [showLaunchConfirmation, setShowLaunchConfirmation] = useState(false);

  // AI Marketing Consultant Chat State
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([
    {
      role: 'assistant',
      content: `مرحباً بك! أنا **مستشار التسويق الذكي (Zayra Studio AI Consultant)** الخاص بـ **${activeBrand.name}**.\n\nأعرف مجالك، هويتك، جمهورك، وأهدافك التسويقية. كيف أساعدك اليوم في تنمية مبيعاتك ووصولك؟`,
    },
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isSendingMessage, setIsSendingMessage] = useState(false);

  const suggestedPrompts = [
    'أعطني 5 أفكار ريلز عالية التحويل تتناسب مع مجال عملي',
    'ما هو التوقيت الأنسب لنشر العروض وإطلاق المنتجات الجديدة؟',
    'كيف أصنع إعلاناً يضاعف الطلبات والحجوزات في منطقتي؟',
    'اقترح خطة محتوى لرفع ثقة العملاء وتحويل المتابعين لمشترين',
  ];

  const handleGenerateStrategy = async () => {
    setIsGeneratingStrategy(true);
    try {
      const strategy = await AIMarketingService.generateCampaignStrategy({
        brandContext: activeBrand,
        objective,
        productOrService,
        budget,
        duration,
        platforms: selectedPlatforms,
        targetAudience: {
          ageRange,
          locations: [targetLocations],
        },
        lang: language,
      });
      setGeneratedStrategy(strategy);
      addToast({
        type: 'success',
        title: 'تم إعداد استراتيجية الحملة بنجاح',
        message: 'تم توزيع الميزانية، اقتراح الجماهير، وصياغة الإعلانات المقنعة.',
      });
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'فشل التوليد',
        message: err.message,
      });
    } finally {
      setIsGeneratingStrategy(false);
    }
  };

  const handleConfirmLaunch = () => {
    if (!generatedStrategy) return;

    const newCampaign: AdCampaign = {
      id: `camp_${Date.now()}`,
      brandId: activeBrand.id,
      name: campaignName,
      objective,
      productOrService,
      budgetTotal: budget,
      budgetDaily: Math.round(budget / duration),
      currency: 'USD',
      durationDays: duration,
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date(Date.now() + duration * 86400000).toISOString().split('T')[0],
      platforms: selectedPlatforms,
      targetAudience: {
        ageRange,
        locations: [targetLocations],
        interests: activeBrand.targetAudience?.interests?.length
          ? activeBrand.targetAudience.interests
          : ['التجارة الحديثة', 'الجودة والقيمة'],
      },
      status: 'active',
      aiStrategy: generatedStrategy,
      metrics: {
        spend: 0,
        impressions: 0,
        clicks: 0,
        ctr: 0,
        cpc: 0,
        conversions: 0,
        roas: 0,
      },
      createdAt: new Date().toISOString(),
    };

    addCampaign(newCampaign);
    setShowLaunchConfirmation(false);
    setActiveTab('campaigns');
  };

  const handleSendConsultantMessage = async (textToSend?: string) => {
    const text = textToSend || inputMessage;
    if (!text.trim() || isSendingMessage) return;

    const newHistory = [...messages, { role: 'user' as const, content: text.trim() }];
    setMessages(newHistory);
    setInputMessage('');
    setIsSendingMessage(true);

    try {
      const reply = await AIMarketingService.sendConsultantMessage({
        messages: newHistory,
        brandContext: activeBrand,
      });
      setMessages([...newHistory, { role: 'assistant', content: reply }]);
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'تنبيه المحادثة',
        message: err.message,
      });
    } finally {
      setIsSendingMessage(false);
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Header with Tab switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-400 uppercase tracking-wider">
            <Megaphone className="w-4 h-4" />
            <span>AI Paid Advertising & Growth Strategy</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white">{t('nav.marketing')}</h1>
          <p className="text-xs sm:text-sm text-slate-400">
            تخطيط الحملات الإعلانية الممولة، تحسين الميزانية، واستشارة الذكاء الاصطناعي لرفع العائد الإعلاني (ROAS).
          </p>
        </div>

        {/* Tab Buttons */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-950 rounded-2xl border border-slate-800 text-xs font-bold">
          <button
            onClick={() => setActiveTab('campaigns')}
            className={`px-4 py-2 rounded-xl transition ${
              activeTab === 'campaigns'
                ? 'bg-amber-500 text-slate-950 shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            الحملات النشطة ({campaigns.length})
          </button>
          <button
            onClick={() => setActiveTab('builder')}
            className={`px-4 py-2 rounded-xl transition flex items-center gap-1.5 ${
              activeTab === 'builder'
                ? 'bg-amber-500 text-slate-950 shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>منشئ الاستراتيجية</span>
          </button>
          <button
            onClick={() => setActiveTab('consultant')}
            className={`px-4 py-2 rounded-xl transition flex items-center gap-1.5 ${
              activeTab === 'consultant'
                ? 'bg-amber-500 text-slate-950 shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            <span>المستشار الذكي</span>
          </button>
        </div>
      </div>

      {/* TAB 1: ACTIVE CAMPAIGNS LIST */}
      {activeTab === 'campaigns' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white">إدارة الحملات الإعلانية الحالية</h2>
            <button
              onClick={() => setActiveTab('builder')}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold hover:bg-amber-400 transition"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>إنشاء خطة حملة جديدة</span>
            </button>
          </div>

          {campaigns.length === 0 ? (
            <div className="p-10 rounded-3xl bg-slate-900/60 border border-dashed border-slate-800 text-center space-y-3">
              <Megaphone className="w-10 h-10 text-[#C87D55] mx-auto" />
              <div className="text-sm font-bold text-white">لا توجد حملات إعلانية نشطة بعد</div>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                استخدم منشئ الاستراتيجية لبناء خطة إعلانية مخصصة بالذكاء الاصطناعي لعلامتك التجارية.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {campaigns.map((camp) => (
                <div
                  key={camp.id}
                  className="p-6 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-2.5 h-2.5 rounded-full ${
                            camp.status === 'active' ? 'bg-emerald-400' : 'bg-amber-500'
                          }`}
                        />
                        <span className="font-black text-base text-white">{camp.name}</span>
                        <span className="text-[11px] px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 font-bold uppercase">
                          {camp.objective}
                        </span>
                      </div>
                    <div className="text-xs text-slate-400">
                      المنتج المميز: <span className="text-amber-400 font-semibold">{camp.productOrService}</span> • المدة: {camp.durationDays} يوم • المنصات: {camp.platforms.join(', ')}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleCampaignStatus(camp.id)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                        camp.status === 'active'
                          ? 'bg-amber-500/10 text-amber-400 border-amber-500/30 hover:bg-amber-500/20'
                          : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
                      }`}
                    >
                      {camp.status === 'active' ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      <span>{camp.status === 'active' ? 'إيقاف مؤقت' : 'تنشيط الحملة'}</span>
                    </button>
                  </div>
                </div>

                {/* Metrics Breakdown */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-1">
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <div className="text-[11px] text-slate-400">الميزانية الإجمالية</div>
                    <div className="text-base font-bold font-mono-num text-white mt-1">${camp.budgetTotal}</div>
                    <div className="text-[10px] font-mono-num text-slate-500">${camp.budgetDaily}/يومياً</div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <div className="text-[11px] text-slate-400">المبلغ المصروف</div>
                    <div className="text-base font-bold font-mono-num text-amber-400 mt-1">${camp.metrics?.spend || 0}</div>
                    <div className="text-[10px] text-slate-500">فعلي مسجل</div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <div className="text-[11px] text-slate-400">مرات الظهور</div>
                    <div className="text-base font-bold font-mono-num text-white mt-1">{(camp.metrics?.impressions || 0).toLocaleString()}</div>
                    <div className="text-[10px] text-slate-500">إجمالي الوصول</div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <div className="text-[11px] text-slate-400">النقرات</div>
                    <div className="text-base font-bold font-mono-num text-white mt-1">{(camp.metrics?.clicks || 0).toLocaleString()}</div>
                    <div className="text-[10px] font-mono-num text-slate-500">CTR {camp.metrics?.ctr || 0}%</div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <div className="text-[11px] text-slate-400">التحويلات</div>
                    <div className="text-base font-bold font-mono-num text-emerald-400 mt-1">{camp.metrics?.conversions || 0}</div>
                    <div className="text-[10px] text-slate-500">نتائج مسجلة</div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <div className="text-[11px] text-slate-400">العائد الإعلاني ROAS</div>
                    <div className="text-base font-bold font-mono-num text-purple-400 mt-1">{camp.metrics?.roas || 0}x</div>
                    <div className="text-[10px] text-slate-500">العائد المسجل</div>
                  </div>
                </div>

                {/* AI Strategy Summary Card */}
                <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/20 text-xs space-y-2">
                  <div className="font-bold text-amber-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>خطة الذكاء الاصطناعي للحملة:</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">{camp.aiStrategy.summary}</p>
                </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: AI CAMPAIGN STRATEGY BUILDER */}
      {activeTab === 'builder' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Builder Form (5 Cols) */}
          <div className="lg:col-span-5 p-6 rounded-3xl bg-slate-900/90 border border-slate-800 space-y-4 shadow-xl">
            <h2 className="text-base font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
              <Target className="w-4 h-4 text-amber-400" />
              <span>محددات الحملة الإعلانية</span>
            </h2>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">اسم الحملة</label>
              <input
                type="text"
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">هدف الحملة الأساسي</label>
              <select
                value={objective}
                onChange={(e: any) => setObjective(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500 font-medium"
              >
                <option value="conversions">مبيعات وتحويلات مباشرة (Direct Conversions)</option>
                <option value="store_visits">حجوزات وزيارات للفرع أو المقر (Bookings & Visits)</option>
                <option value="traffic">زيارات المتجر والواتساب والموقع (Traffic & Leads)</option>
                <option value="leads">جمع بيانات واستفسارات العملاء (Customer Leads)</option>
                <option value="brand_awareness">انتشار وبناء علامة قوية (Brand Awareness)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">المنتج أو العرض المروج له</label>
              <input
                type="text"
                value={productOrService}
                onChange={(e) => setProductOrService(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">الميزانية الإجمالية ($)</label>
                <input
                  type="number"
                  value={budget}
                  onChange={(e) => setBudget(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">مدة الحملة (أيام)</label>
                <input
                  type="number"
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">المنطقة الجغرافية ونطاق الاستهداف</label>
              <input
                type="text"
                value={targetLocations}
                onChange={(e) => setTargetLocations(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <button
              onClick={handleGenerateStrategy}
              disabled={isGeneratingStrategy}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 text-xs font-black shadow-lg shadow-amber-500/20 hover:from-amber-400 hover:to-orange-400 transition active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2 mt-2"
            >
              <Sparkles className={`w-4 h-4 ${isGeneratingStrategy ? 'animate-spin' : ''}`} />
              <span>{isGeneratingStrategy ? 'جاري بناء استراتيجية الحملة...' : 'توليد استراتيجية الحملة الذكية'}</span>
            </button>
          </div>

          {/* Strategy Output (7 Cols) */}
          <div className="lg:col-span-7 space-y-5">
            {generatedStrategy ? (
              <div className="p-6 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-5">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <span className="font-bold text-white text-base">استراتيجية الإعلانات المقترحة</span>
                  <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/20">
                    متوافقة مع معايير Meta و TikTok
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-xs text-slate-200 leading-relaxed">
                  <span className="font-bold text-amber-400">الخطة التكتيكية: </span>
                  {generatedStrategy.summary}
                </div>

                {/* Recommended Budget Split */}
                <div>
                  <div className="text-xs font-bold text-slate-300 mb-2">توزيع الميزانية الموصى به:</div>
                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    {generatedStrategy.recommendedBudgetSplit.map((split, i) => (
                      <div key={i} className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                        <div className="font-bold text-white capitalize">{split.platform}</div>
                        <div className="text-base font-black text-amber-400 my-1">{split.percentage}%</div>
                        <div className="text-[10px] text-slate-500">${split.dailyAmount} / يومياً</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Audiences */}
                <div>
                  <div className="text-xs font-bold text-slate-300 mb-2">شرائح الجمهور المقترحة:</div>
                  <div className="space-y-2">
                    {generatedStrategy.audiences.map((aud, i) => (
                      <div key={i} className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs flex items-center justify-between">
                        <div>
                          <div className="font-bold text-white">{aud.name}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">{aud.description}</div>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-bold text-[10px]">
                          CTR متوقع {aud.expectedCtr}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Ad Copies */}
                <div>
                  <div className="text-xs font-bold text-slate-300 mb-2">النصوص الإعلانية المقترحة (Ad Copies):</div>
                  <div className="space-y-2">
                    {generatedStrategy.adCopies.map((copy, i) => (
                      <div key={i} className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1">
                        <div className="font-bold text-amber-300">{copy.headline}</div>
                        <div className="text-slate-300 leading-relaxed">{copy.primaryText}</div>
                        <div className="text-[10px] text-slate-500 font-bold">زر الإجراء: {copy.callToAction}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Explicit User Confirmation Button before launching */}
                <div className="pt-4 border-t border-slate-800">
                  <button
                    onClick={() => setShowLaunchConfirmation(true)}
                    className="w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm shadow-xl shadow-emerald-500/20 transition active:scale-95 flex items-center justify-center gap-2"
                  >
                    <CheckCircle className="w-5 h-5 stroke-[2.5]" />
                    <span>اعتماد الاستراتيجية وتفعيل الحملة</span>
                  </button>
                  <p className="text-[10px] text-slate-500 text-center mt-2">
                    ⚠️ يتطلب النظام تأكيداً صريحاً قبل إرسال الحملة للحساب الإعلاني لحماية ميزانيتك.
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-12 rounded-3xl bg-slate-900/60 border border-dashed border-slate-800 text-center space-y-3">
                <Target className="w-12 h-12 text-slate-600 mx-auto" />
                <div className="space-y-1">
                  <div className="text-sm font-bold text-slate-300">لم يتم توليد استراتيجية بعد</div>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    حدد الميزانية والهدف واضغط زر التوليد ليقوم الذكاء الاصطناعي بتشريح الجمهور وحساب التوزيع الأنسب.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: ZAYRA STUDIO AI CONSULTANT CHAT */}
      {activeTab === 'consultant' && (
        <div className="max-w-4xl mx-auto rounded-3xl bg-slate-900/90 border border-slate-800 shadow-2xl flex flex-col h-[650px] overflow-hidden">
          {/* Consultant Header */}
          <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#C87D55] to-[#D99B72] flex items-center justify-center text-slate-950 font-bold shadow-md">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-sm text-white">Zayra Studio AI Marketing Consultant</div>
                <div className="text-[10px] text-emerald-400 font-semibold">
                  مرتبط بهوية {activeBrand.name}
                </div>
              </div>
            </div>

            <button
              onClick={() =>
                setMessages([
                  {
                    role: 'assistant',
                    content: `مرحباً بك مجدداً! كيف أساعدك اليوم في تنمية مبيعات وحضور **${activeBrand.name}**؟`,
                  },
                ])
              }
              className="text-xs text-slate-400 hover:text-white px-2.5 py-1 rounded-lg bg-slate-800"
            >
              محادثة جديدة
            </button>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`flex gap-3 max-w-[85%] ${
                  msg.role === 'user' ? 'mr-auto flex-row-reverse text-left' : 'ml-auto text-right'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${
                    msg.role === 'user'
                      ? 'bg-slate-800 text-slate-200'
                      : 'bg-gradient-to-tr from-amber-500 to-orange-500 text-slate-950 shadow-md shadow-amber-500/20'
                  }`}
                >
                  {msg.role === 'user' ? 'أنت' : <Bot className="w-4 h-4" />}
                </div>

                <div
                  className={`p-4 rounded-2xl text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'bg-slate-950 border border-slate-800 text-slate-200 shadow-md'
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))}

            {isSendingMessage && (
              <div className="flex gap-3 max-w-[85%] ml-auto text-right">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-500 text-slate-950 flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4 animate-spin" />
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 text-xs text-slate-400 flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                  <span>المستشار الذكي يحلل بيانات العلامة ويصيغ الرد...</span>
                </div>
              </div>
            )}
          </div>

          {/* Suggested Prompts pills */}
          <div className="px-4 py-2 border-t border-slate-800/80 bg-slate-950/40 flex items-center gap-2 overflow-x-auto text-[11px]">
            <span className="text-slate-500 shrink-0 font-medium">اقتراحات سريعة:</span>
            {suggestedPrompts.map((sp, i) => (
              <button
                key={i}
                onClick={() => handleSendConsultantMessage(sp)}
                className="px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-800 border border-slate-700/60 text-slate-300 hover:text-white transition whitespace-nowrap shrink-0"
              >
                {sp}
              </button>
            ))}
          </div>

          {/* Chat Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendConsultantMessage();
            }}
            className="p-4 border-t border-slate-800 bg-slate-950 flex items-center gap-2"
          >
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder="اسأل المستشار: كيف أروّج لعرضي الجديد؟ أو حلل أداء حسابي..."
              className="flex-1 px-4 py-3 text-xs bg-slate-900 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500"
            />
            <button
              type="submit"
              disabled={isSendingMessage || !inputMessage.trim()}
              className="p-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold transition disabled:opacity-40"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Confirmation Modal for Paid Campaign Launch */}
      {showLaunchConfirmation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <div className="max-w-md w-full p-6 rounded-3xl bg-slate-900 border border-slate-700 shadow-2xl space-y-4 text-right">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <h3 className="text-lg font-black text-white">تأكيد اعتماد وإطلاق الحملة الإعلانية</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                هل أنت متأكد من تفعيل حملة <strong>"{campaignName}"</strong> بميزانية إجمالية{' '}
                <strong>${budget}</strong> على مدار <strong>{duration} يوماً</strong>؟
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-400 space-y-1">
              <div>• الاستهداف: {targetLocations}</div>
              <div>• المنصات: {selectedPlatforms.join(', ')}</div>
              <div>• الإنفاق اليومي المتوقع: ${Math.round(budget / duration)} / يوم</div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={handleConfirmLaunch}
                className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition"
              >
                تأكيد الإطلاق الآن
              </button>
              <button
                onClick={() => setShowLaunchConfirmation(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700 transition"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
