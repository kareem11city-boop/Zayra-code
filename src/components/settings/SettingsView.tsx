import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../lib/i18n';
import { BrandVoiceTone } from '../../types';
import defaultShowcaseImg from '../../assets/images/zayra_brand_showcase_1797478761310.jpg';
import {
  Settings,
  User,
  Palette,
  Bot,
  Sliders,
  Bell,
  Save,
  Moon,
  Sun,
  Sparkles,
  Key,
  ExternalLink,
  CheckCircle2,
  Loader2,
  Eye,
  EyeOff,
} from 'lucide-react';

interface SettingsViewProps {
  onOpenTokenGuide?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ onOpenTokenGuide }) => {
  const {
    user,
    activeBrand,
    updateBrand,
    theme,
    toggleTheme,
    automationSettings,
    updateAutomationSettings,
    addToast,
    openTokenGuide,
    tokensConfig,
    savePlatformTokens,
  } = useApp();
  const { language, setLanguage, t } = useI18n();
  const triggerGuide = onOpenTokenGuide || openTokenGuide;

  const [activeSection, setActiveSection] = useState<
    'tokens' | 'brand' | 'ai' | 'automation' | 'appearance' | 'notifications' | 'account'
  >('tokens');

  const [localBrandName, setLocalBrandName] = useState(activeBrand.name);
  const [localTone, setLocalTone] = useState<BrandVoiceTone>(activeBrand.brandVoice.primaryTone);
  const [localPillars, setLocalPillars] = useState(activeBrand.strategy.contentPillars.join('\n'));
  const [localSpecialty, setLocalSpecialty] = useState(activeBrand.specialty);

  const [fbToken, setFbToken] = useState<string>(() => tokensConfig.facebook?.accessToken || localStorage.getItem('zayra_fb_token') || '');
  const [fbPageId, setFbPageId] = useState<string>(() => tokensConfig.facebook?.pageId || localStorage.getItem('zayra_fb_page_id') || '');
  const [igToken, setIgToken] = useState<string>(() => tokensConfig.instagram?.accessToken || '');
  const [igAccountId, setIgAccountId] = useState<string>(() => tokensConfig.instagram?.pageId || localStorage.getItem('zayra_ig_id') || '');
  const [ttClientKey, setTtClientKey] = useState<string>(() => tokensConfig.tiktok?.accessToken || '');
  const [scClientId, setScClientId] = useState<string>(() => tokensConfig.snapchat?.accessToken || '');
  const [isVerifyingToken, setIsVerifyingToken] = useState(false);
  const [showTokensMask, setShowTokensMask] = useState(false);
  const [verifiedPageData, setVerifiedPageData] = useState<{
    id: string;
    name: string;
    category: string;
    fanCount: number;
    avatarUrl?: string;
  } | null>(null);

  const [creativityLevel, setCreativityLevel] = useState<'conservative' | 'balanced' | 'viral'>('viral');

  const handleSaveBrand = () => {
    updateBrand({
      name: localBrandName,
      specialty: localSpecialty,
      brandVoice: {
        ...activeBrand.brandVoice,
        primaryTone: localTone,
      },
      strategy: {
        ...activeBrand.strategy,
        contentPillars: localPillars.split('\n').filter(Boolean),
      },
    });
  };

  const handleVerifyAndSaveTokens = async () => {
    if (!fbToken.trim() && !igToken.trim()) {
      addToast({
        type: 'warning',
        title: 'يرجى إدخال رمز الوصول (Page Access Token)',
        message: 'يمكنك اتباع الخطوات في دليل التوكن لاستخراجه.',
      });
      return;
    }

    const activeToken = fbToken.trim() || igToken.trim();
    const targetPlatform = fbToken.trim() ? 'facebook' : 'instagram';
    const targetPageId = fbToken.trim() ? fbPageId.trim() : igAccountId.trim();

    setIsVerifyingToken(true);
    try {
      const res = await fetch('/api/tokens/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          platform: targetPlatform,
          token: activeToken,
          pageId: targetPageId || undefined,
          pageName: activeBrand.name,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success || !data.page) {
        throw new Error(data.error || 'تعذر التحقق من التوكن');
      }

      setVerifiedPageData(data.page);
      localStorage.setItem('zayra_fb_token', fbToken.trim());
      if (fbPageId) localStorage.setItem('zayra_fb_page_id', fbPageId.trim());
      if (igAccountId) localStorage.setItem('zayra_ig_id', igAccountId.trim());

      updateBrand({
        name: data.page.name || activeBrand.name,
        specialty: data.page.category || activeBrand.specialty,
      });

      // Persist to Cloud SQL
      if (user?.id) {
        await fetch('/api/user/pages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userUid: user.id,
            platform: targetPlatform,
            pageId: data.page.id || targetPageId || `page_${Date.now()}`,
            pageName: data.page.name || activeBrand.name,
            category: data.page.category || 'Business Account',
            accessToken: activeToken,
            followersCount: data.page.fanCount || 0,
            fanCount: data.page.fanCount || 0,
          }),
        });
      }

      savePlatformTokens({
        ...tokensConfig,
        facebook: fbToken.trim()
          ? {
              accessToken: fbToken.trim(),
              pageId: fbPageId.trim() || data.page.id,
              pageName: data.page.name,
              category: data.page.category,
              lastVerified: new Date().toISOString(),
              status: 'valid',
            }
          : tokensConfig.facebook,
        instagram:
          igToken.trim() || igAccountId.trim()
            ? {
                accessToken: igToken.trim() || fbToken.trim(),
                pageId: igAccountId.trim() || data.page.id,
                pageName: data.page.name,
                lastVerified: new Date().toISOString(),
                status: igToken.trim() ? 'valid' : tokensConfig.instagram.status,
              }
            : tokensConfig.instagram,
        tiktok: ttClientKey.trim()
          ? {
              accessToken: ttClientKey.trim(),
              pageId: tokensConfig.tiktok.pageId || 'tiktok_account',
              lastVerified: new Date().toISOString(),
              status: 'valid',
            }
          : tokensConfig.tiktok,
        snapchat: scClientId.trim()
          ? {
              accessToken: scClientId.trim(),
              pageId: tokensConfig.snapchat.pageId || 'snap_account',
              lastVerified: new Date().toISOString(),
              status: 'valid',
            }
          : tokensConfig.snapchat,
        isLiveVerified: true,
        updatedAt: new Date().toISOString(),
      });

      addToast({
        type: 'success',
        title: 'تم فحص التوكن وربط الصفحة بنجاح',
        message: `تم توثيق «${data.page.name}» وحفظ التوكن في قاعدة البيانات.`,
      });
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'فشل التحقق من التوكن',
        message: err.message,
      });
    } finally {
      setIsVerifyingToken(false);
    }
  };

  const sectionsList: Array<{ id: typeof activeSection; label: string; icon: React.ReactNode }> = [
    { id: 'tokens', label: 'إدارة توكنات الصفحات (Tokens)', icon: <Key className="w-4 h-4 text-[#C87D55]" /> },
    { id: 'brand', label: 'هوية العلامة التجارية', icon: <Sparkles className="w-4 h-4 text-[#C87D55]" /> },
    { id: 'ai', label: 'تفضيلات محرك الذكاء الاصطناعي', icon: <Bot className="w-4 h-4 text-[#C87D55]" /> },
    { id: 'automation', label: 'قواعد الأتمتة والموافقة', icon: <Sliders className="w-4 h-4 text-[#C87D55]" /> },
    { id: 'appearance', label: 'المظهر واللغة', icon: <Palette className="w-4 h-4 text-[#C87D55]" /> },
    { id: 'notifications', label: 'تنبيهات الإشعارات', icon: <Bell className="w-4 h-4 text-[#C87D55]" /> },
    { id: 'account', label: 'معلومات الحساب والباقة', icon: <User className="w-4 h-4 text-[#C87D55]" /> },
  ];

  return (
    <div className="space-y-6 pb-16 text-right">
      <div className="p-6 rounded-3xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] space-y-1">
        <h1 className="text-2xl font-black flex items-center gap-2">
          <Settings className="w-6 h-6 text-[#C87D55]" />
          <span>{t('nav.settings')}</span>
        </h1>
        <p className="text-xs sm:text-sm text-[#68635B] dark:text-[#A19E95]">
          أضف توكن صفحتك الرسمي أو عدّل إعدادات علامتك التجارية وتفضيلات النشر.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 p-3 rounded-3xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] space-y-1 self-start">
          {sectionsList.map((sec) => (
            <button
              key={sec.id}
              onClick={() => setActiveSection(sec.id)}
              className={`w-full flex items-center gap-2.5 px-4 py-3 rounded-2xl text-xs font-bold transition text-right ${
                activeSection === sec.id
                  ? 'bg-[#C87D55]/15 text-[#C87D55] border border-[#C87D55]/30'
                  : 'text-[#68635B] dark:text-[#A19E95] hover:bg-black/[0.04] dark:hover:bg-white/[0.04]'
              }`}
            >
              {sec.icon}
              <span className="truncate">{sec.label}</span>
            </button>
          ))}
        </div>

        <div className="lg:col-span-8 p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] space-y-6">
          {activeSection === 'tokens' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-black/[0.08] dark:border-[#F5F2EB]/[0.08] pb-4">
                <div>
                  <h2 className="text-base font-bold flex items-center gap-2">
                    <Key className="w-5 h-5 text-[#C87D55]" />
                    <span>إضافة وتوثيق توكن الصفحة (Page Access Token)</span>
                  </h2>
                  <p className="text-xs text-[#68635B] dark:text-[#A19E95] mt-0.5">
                    أدخل التوكن الخاص بصفحتك للربط المباشر وإدارة المنشورات الحقيقية.
                  </p>
                </div>

                <button
                  onClick={triggerGuide}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#C87D55]/15 border border-[#C87D55]/30 text-[#C87D55] text-xs font-bold whitespace-nowrap shrink-0"
                >
                  <Key className="w-3.5 h-3.5" />
                  <span>دليل استخراج التوكن</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>

              {verifiedPageData && (
                <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={verifiedPageData.avatarUrl || defaultShowcaseImg}
                      alt={verifiedPageData.name}
                      className="w-10 h-10 rounded-xl object-cover"
                    />
                    <div>
                      <div className="font-bold text-sm flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        <span>{verifiedPageData.name}</span>
                      </div>
                      <div className="text-xs text-[#68635B] dark:text-[#A19E95]">
                        {verifiedPageData.category} · {verifiedPageData.fanCount.toLocaleString()} متابع
                      </div>
                    </div>
                  </div>
                  <span className="font-mono-num text-[11px] text-emerald-500">ID: {verifiedPageData.id}</span>
                </div>
              )}

              <div className="space-y-4 p-5 rounded-2xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08]">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs">فيسبوك وإنستغرام (Meta Graph API)</span>
                  <button
                    type="button"
                    onClick={() => setShowTokensMask(!showTokensMask)}
                    className="text-xs text-[#68635B] dark:text-[#A19E95] hover:text-[#C87D55] flex items-center gap-1"
                  >
                    {showTokensMask ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{showTokensMask ? 'إخفاء' : 'إظهار'}</span>
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5">Facebook Page Access Token:</label>
                  <input
                    type={showTokensMask ? 'text' : 'password'}
                    value={fbToken}
                    onChange={(e) => setFbToken(e.target.value)}
                    placeholder="EAAGm0PX4ZC8sBO..."
                    className="w-full px-3.5 py-2.5 text-xs font-mono-num bg-white dark:bg-[#16161A] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] rounded-xl focus:outline-none focus:border-[#C87D55]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Facebook Page ID:</label>
                    <input
                      type="text"
                      value={fbPageId}
                      onChange={(e) => setFbPageId(e.target.value)}
                      placeholder="1092837482910"
                      className="w-full px-3.5 py-2 text-xs font-mono-num bg-white dark:bg-[#16161A] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] rounded-xl focus:outline-none focus:border-[#C87D55]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Instagram Business Account ID:</label>
                    <input
                      type="text"
                      value={igAccountId}
                      onChange={(e) => setIgAccountId(e.target.value)}
                      placeholder="178414002938472"
                      className="w-full px-3.5 py-2 text-xs font-mono-num bg-white dark:bg-[#16161A] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] rounded-xl focus:outline-none focus:border-[#C87D55]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5">Instagram Token (إذا كان منفصلاً):</label>
                  <input
                    type={showTokensMask ? 'text' : 'password'}
                    value={igToken}
                    onChange={(e) => setIgToken(e.target.value)}
                    placeholder="اختياري..."
                    className="w-full px-3.5 py-2 text-xs font-mono-num bg-white dark:bg-[#16161A] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] rounded-xl focus:outline-none focus:border-[#C87D55]"
                  />
                </div>
              </div>

              <div className="space-y-3 p-5 rounded-2xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08]">
                <span className="font-bold text-xs block">تيك توك وسناب شات</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">TikTok Access Token / Key:</label>
                    <input
                      type={showTokensMask ? 'text' : 'password'}
                      value={ttClientKey}
                      onChange={(e) => setTtClientKey(e.target.value)}
                      placeholder="aw12..."
                      className="w-full px-3.5 py-2 text-xs font-mono-num bg-white dark:bg-[#16161A] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] rounded-xl focus:outline-none focus:border-[#C87D55]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Snapchat Token / Client ID:</label>
                    <input
                      type={showTokensMask ? 'text' : 'password'}
                      value={scClientId}
                      onChange={(e) => setScClientId(e.target.value)}
                      placeholder="snap-..."
                      className="w-full px-3.5 py-2 text-xs font-mono-num bg-white dark:bg-[#16161A] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] rounded-xl focus:outline-none focus:border-[#C87D55]"
                    />
                  </div>
                </div>
              </div>

              <button
                onClick={handleVerifyAndSaveTokens}
                disabled={isVerifyingToken}
                className="w-full py-3.5 rounded-2xl bg-[#C87D55] hover:bg-[#D99B72] text-[#0E0E10] font-black text-xs sm:text-sm transition active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isVerifyingToken ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>جارٍ التحقق من التوكن وحفظ الصفحة...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>فحص التوكن وحفظ الإعدادات</span>
                  </>
                )}
              </button>
            </div>
          )}

          {activeSection === 'brand' && (
            <div className="space-y-5">
              <h2 className="text-base font-bold border-b border-black/[0.08] dark:border-[#F5F2EB]/[0.08] pb-3">
                إعدادات هوية العلامة التجارية
              </h2>

              <div>
                <label className="block text-xs font-semibold mb-1.5">اسم العلامة التجارية</label>
                <input
                  type="text"
                  value={localBrandName}
                  onChange={(e) => setLocalBrandName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] rounded-xl focus:outline-none focus:border-[#C87D55] font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">التخصص والمنتجات الرئيسية</label>
                <input
                  type="text"
                  value={localSpecialty}
                  onChange={(e) => setLocalSpecialty(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] rounded-xl focus:outline-none focus:border-[#C87D55]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">نبرة العلامة التجارية</label>
                <select
                  value={localTone}
                  onChange={(e: any) => setLocalTone(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] rounded-xl focus:outline-none focus:border-[#C87D55]"
                >
                  <option value="luxury">فاخر وراقٍ (Luxury)</option>
                  <option value="friendly">ودود ومضياف (Friendly)</option>
                  <option value="bold">جريء ومبتكر (Bold)</option>
                  <option value="professional">احترافي ومؤسسي (Professional)</option>
                  <option value="casual">عفوي وبسيط (Casual)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">ركائز المحتوى (سطر لكل ركيزة)</label>
                <textarea
                  rows={4}
                  value={localPillars}
                  onChange={(e) => setLocalPillars(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] rounded-xl focus:outline-none focus:border-[#C87D55]"
                />
              </div>

              <button
                onClick={handleSaveBrand}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#C87D55] hover:bg-[#D99B72] text-[#0E0E10] font-bold text-xs transition"
              >
                <Save className="w-4 h-4" />
                <span>حفظ الهوية</span>
              </button>
            </div>
          )}

          {activeSection === 'ai' && (
            <div className="space-y-5">
              <h2 className="text-base font-bold border-b border-black/[0.08] dark:border-[#F5F2EB]/[0.08] pb-3">
                إعدادات محرك الذكاء الاصطناعي
              </h2>

              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: 'conservative', label: 'رصين ومباشر' },
                  { id: 'balanced', label: 'متوازن' },
                  { id: 'viral', label: 'إبداعي جريء' },
                ].map((lvl) => (
                  <button
                    key={lvl.id}
                    onClick={() => setCreativityLevel(lvl.id as any)}
                    className={`p-3 rounded-xl border text-xs font-bold transition ${
                      creativityLevel === lvl.id
                        ? 'bg-[#C87D55]/15 border-[#C87D55] text-[#C87D55]'
                        : 'bg-[#FAF8F4] dark:bg-[#0E0E10] border-black/[0.08] dark:border-[#F5F2EB]/[0.08]'
                    }`}
                  >
                    {lvl.label}
                  </button>
                ))}
              </div>

              <div className="p-4 rounded-2xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] space-y-1 text-xs">
                <span className="font-bold text-[#C87D55]">المحرك النشط: Google Gemini 4 Hydrogen</span>
                <p className="text-[#68635B] dark:text-[#A19E95]">
                  تُنفّذ جميع طلبات التوليد عبر الخادم الآمن ويتم تسجيل الاستهلاك الشهري بدقة لكل حساب.
                </p>
              </div>
            </div>
          )}

          {activeSection === 'automation' && (
            <div className="space-y-4">
              <h2 className="text-base font-bold border-b border-black/[0.08] dark:border-[#F5F2EB]/[0.08] pb-3">
                قواعد الأتمتة والموافقة
              </h2>
              <div className="flex items-center justify-between p-4 rounded-2xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08]">
                <div>
                  <div className="font-bold text-xs">النشر التلقائي للمنشورات المجدولة</div>
                  <div className="text-[11px] text-[#68635B] dark:text-[#A19E95] mt-0.5">
                    نشر المحتوى المجدول تلقائياً في الموعد المحدد
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={automationSettings.autoPublishEnabled}
                  onChange={(e) => updateAutomationSettings({ autoPublishEnabled: e.target.checked })}
                  className="w-4 h-4 accent-[#C87D55]"
                />
              </div>

              <div className="flex items-center justify-between p-4 rounded-2xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08]">
                <div>
                  <div className="font-bold text-xs">اعتماد بشري قبل الرد على التعليقات</div>
                  <div className="text-[11px] text-[#68635B] dark:text-[#A19E95] mt-0.5">
                    عدم إرسال أي رد إلا بعد موافقتك
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={automationSettings.requireApproval}
                  onChange={(e) => updateAutomationSettings({ requireApproval: e.target.checked })}
                  className="w-4 h-4 accent-[#C87D55]"
                />
              </div>
            </div>
          )}

          {activeSection === 'appearance' && (
            <div className="space-y-5">
              <h2 className="text-base font-bold border-b border-black/[0.08] dark:border-[#F5F2EB]/[0.08] pb-3">
                المظهر واللغة
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setLanguage('ar')}
                  className={`p-4 rounded-2xl border text-right transition ${
                    language === 'ar'
                      ? 'bg-[#C87D55]/15 border-[#C87D55] text-[#C87D55] font-bold'
                      : 'bg-[#FAF8F4] dark:bg-[#0E0E10] border-black/[0.08] dark:border-[#F5F2EB]/[0.08]'
                  }`}
                >
                  <div className="font-bold text-sm">العربية (RTL)</div>
                  <div className="text-[10px] opacity-75 mt-1">خط Cairo</div>
                </button>
                <button
                  onClick={() => setLanguage('en')}
                  className={`p-4 rounded-2xl border text-left transition ${
                    language === 'en'
                      ? 'bg-[#C87D55]/15 border-[#C87D55] text-[#C87D55] font-bold'
                      : 'bg-[#FAF8F4] dark:bg-[#0E0E10] border-black/[0.08] dark:border-[#F5F2EB]/[0.08]'
                  }`}
                >
                  <div className="font-bold text-sm">English (LTR)</div>
                  <div className="text-[10px] opacity-75 mt-1">Plus Jakarta Sans</div>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => theme !== 'dark' && toggleTheme()}
                  className={`p-4 rounded-2xl border flex items-center gap-3 transition ${
                    theme === 'dark'
                      ? 'bg-[#C87D55]/15 border-[#C87D55] font-bold'
                      : 'bg-[#FAF8F4] dark:bg-[#0E0E10] border-black/[0.08] dark:border-[#F5F2EB]/[0.08]'
                  }`}
                >
                  <Moon className="w-5 h-5 text-[#C87D55]" />
                  <span className="text-xs">الوضع الداكن (Charcoal)</span>
                </button>
                <button
                  onClick={() => theme !== 'light' && toggleTheme()}
                  className={`p-4 rounded-2xl border flex items-center gap-3 transition ${
                    theme === 'light'
                      ? 'bg-[#C87D55]/15 border-[#C87D55] font-bold'
                      : 'bg-[#FAF8F4] dark:bg-[#0E0E10] border-black/[0.08] dark:border-[#F5F2EB]/[0.08]'
                  }`}
                >
                  <Sun className="w-5 h-5 text-[#C87D55]" />
                  <span className="text-xs">الوضع الفاتح (Pearl Ivory)</span>
                </button>
              </div>
            </div>
          )}

          {activeSection === 'notifications' && (
            <div className="space-y-4">
              <h2 className="text-base font-bold border-b border-black/[0.08] dark:border-[#F5F2EB]/[0.08] pb-3">
                تنبيهات الإشعارات
              </h2>
              {[
                { title: 'إشعارات التعليقات الجديدة', key: 'commentAlerts' as const },
                { title: 'تحديثات الحملات الإعلانية', key: 'campaignAlerts' as const },
                { title: 'إشعارات نجاح النشر المجدول', key: 'inAppAlerts' as const },
              ].map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between p-3.5 rounded-2xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08]"
                >
                  <span className="text-xs font-semibold">{item.title}</span>
                  <input
                    type="checkbox"
                    checked={automationSettings.notificationPreferences[item.key]}
                    onChange={(e) =>
                      updateAutomationSettings({
                        notificationPreferences: {
                          ...automationSettings.notificationPreferences,
                          [item.key]: e.target.checked,
                        },
                      })
                    }
                    className="w-4 h-4 accent-[#C87D55]"
                  />
                </div>
              ))}
            </div>
          )}

          {activeSection === 'account' && (
            <div className="space-y-4">
              <h2 className="text-base font-bold border-b border-black/[0.08] dark:border-[#F5F2EB]/[0.08] pb-3">
                بيانات الحساب والباقة
              </h2>
              <div className="p-4 rounded-2xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#68635B] dark:text-[#A19E95]">الاسم:</span>
                  <span className="font-bold">{user?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#68635B] dark:text-[#A19E95]">البريد الإلكتروني:</span>
                  <span className="font-mono-num font-bold">{user?.email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#68635B] dark:text-[#A19E95]">الباقة الحالية:</span>
                  <span className="text-[#C87D55] font-extrabold uppercase">
                    Zayra {user?.plan || 'Starter'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#68635B] dark:text-[#A19E95]">الحصة الشهرية للذكاء الاصطناعي:</span>
                  <span className="font-mono-num font-bold">{user?.aiQuotaMonthly || 50} رصيد</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
