import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../lib/i18n';
import defaultShowcaseImg from '../../assets/images/zayra_brand_showcase_1797478761310.jpg';
import {
  Sparkles,
  ShieldCheck,
  Key,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Building,
  Layers,
  Check,
  RefreshCw,
  Zap,
} from 'lucide-react';
import { SocialPlatform } from '../../types';

interface PageConnectWizardProps {
  onCompleted?: () => void;
}

export const PageConnectWizard: React.FC<PageConnectWizardProps> = ({ onCompleted }) => {
  const { user, openTokenGuide, addToast, savePlatformTokens, tokensConfig } = useApp();
  const { direction } = useI18n();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [platform, setPlatform] = useState<SocialPlatform>('facebook');
  const [pageName, setPageName] = useState(user?.companyName || '');
  const [category, setCategory] = useState('المتاجر الإلكترونية والبيع بالتجزئة · E-Commerce');
  const [pageId, setPageId] = useState('');
  const [token, setToken] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifiedPageData, setVerifiedPageData] = useState<any>(null);

  const platformsList = [
    { id: 'facebook' as SocialPlatform, name: 'فيسبوك (Facebook Pages)', subtitle: 'Meta Graph API' },
    { id: 'instagram' as SocialPlatform, name: 'إنستغرام (Instagram Business)', subtitle: 'Reels & Posts' },
    { id: 'tiktok' as SocialPlatform, name: 'تيك توك (TikTok Business)', subtitle: 'Short Video' },
    { id: 'snapchat' as SocialPlatform, name: 'سناب شات (Snapchat)', subtitle: 'Stories & Spotlight' },
  ];

  const handleVerifyAndSave = async () => {
    if (!token.trim()) {
      setVerifyError('يرجى إدخال رمز وصول الصفحة (Page Access Token)');
      return;
    }

    setIsVerifying(true);
    setVerifyError(null);

    try {
      const verifyRes = await fetch('/api/tokens/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          platform,
          token: token.trim(),
          pageId: pageId.trim() || undefined,
          pageName: pageName.trim() || undefined,
        }),
      });

      const verifyData = await verifyRes.json();

      if (!verifyRes.ok || !verifyData.success) {
        throw new Error(verifyData.error || 'فشل التحقق من التوكن. تأكد من صلاحية الرمز والأذونات.');
      }

      const verified = verifyData.page;
      setVerifiedPageData(verified);

      if (user?.id) {
        await fetch('/api/user/pages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userUid: user.id,
            platform,
            pageId: verified.id || pageId || `page_${Date.now()}`,
            pageName: verified.name || pageName || 'صفحة رسمية',
            category: verified.category || category,
            accessToken: token.trim(),
            followersCount: verified.fanCount || 0,
            fanCount: verified.fanCount || 0,
          }),
        });
      }

      savePlatformTokens({
        ...tokensConfig,
        [platform]: {
          accessToken: token.trim(),
          pageId: verified.id || pageId || '',
          pageName: verified.name || pageName || '',
          category: verified.category || category,
          lastVerified: new Date().toISOString(),
          status: 'valid',
        },
      });

      addToast({
        type: 'success',
        title: 'تم ربط صفحتك بنجاح',
        message: `أصبحت صفحة «${verified.name || pageName}» جاهزة للإدارة والنشر.`,
      });

      setStep(4);
    } catch (err: any) {
      setVerifyError(err.message || 'تعذر التحقق من التوكن.');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="bg-white dark:bg-[#16161A] border border-[#C87D55]/35 rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden mb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-black/[0.08] dark:border-[#F5F2EB]/[0.08]">
        <div className="text-right">
          <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C87D55] flex items-center gap-1.5 mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>ONBOARDING · PAGE TOKEN CONNECTION</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black">
            ربط صفحتك الرسمية بالمنصة
          </h2>
          <p className="text-xs sm:text-sm text-[#68635B] dark:text-[#A19E95] mt-1">
            أدخل بيانات صفحتك واتبع خطوات استخراج التوكن للبدء بإدارتها ونشر المحتوى مباشرة.
          </p>
        </div>

        {/* Stepper */}
        <div className="flex items-center gap-2 shrink-0">
          {[1, 2, 3, 4].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => s < step && setStep(s as any)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                step === s
                  ? 'bg-[#C87D55] text-[#0E0E10]'
                  : step > s
                  ? 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/30'
                  : 'bg-black/[0.05] dark:bg-[#1E1E24] text-[#68635B] dark:text-[#A19E95]'
              }`}
            >
              {step > s ? <Check className="w-3.5 h-3.5" /> : <span className="font-mono-num">{s}</span>}
              <span className="hidden md:inline">
                {s === 1 && 'معلومات الصفحة'}
                {s === 2 && 'دليل التوكن'}
                {s === 3 && 'التحقق والربط'}
                {s === 4 && 'مكتمل'}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Body */}
      <div className="py-6 text-right">
        {step === 1 && (
          <div className="space-y-6 max-w-2xl">
            <div>
              <h3 className="text-base font-bold mb-1">1. اختر المنصة وأدخل معلومات صفحتك</h3>
              <p className="text-xs text-[#68635B] dark:text-[#A19E95]">
                اختر منصة التواصل الاجتماعي واكتب اسم الصفحة الرسمي وتصنيف النشاط.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {platformsList.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPlatform(p.id)}
                  className={`p-4 rounded-2xl border text-right transition flex items-center justify-between ${
                    platform === p.id
                      ? 'bg-[#C87D55]/12 border-[#C87D55]'
                      : 'bg-[#FAF8F4] dark:bg-[#0E0E10] border-black/[0.08] dark:border-[#F5F2EB]/[0.08] hover:border-[#C87D55]/40'
                  }`}
                >
                  <div>
                    <div className="font-bold text-xs">{p.name}</div>
                    <div className="text-[11px] text-[#68635B] dark:text-[#A19E95] mt-0.5">{p.subtitle}</div>
                  </div>
                  <div className={`w-2.5 h-2.5 rounded-full ${platform === p.id ? 'bg-[#C87D55]' : 'bg-black/15 dark:bg-white/15'}`} />
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold flex items-center gap-1.5">
                  <Building className="w-3.5 h-3.5 text-[#C87D55]" />
                  <span>اسم الصفحة أو العلامة التجارية</span>
                </label>
                <input
                  type="text"
                  value={pageName}
                  onChange={(e) => setPageName(e.target.value)}
                  placeholder="أدخل اسم صفحتك الرسمي"
                  className="w-full px-3.5 py-2.5 text-xs bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] rounded-xl focus:outline-none focus:border-[#C87D55]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[#C87D55]" />
                  <span>تصنيف النشاط</span>
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] rounded-xl focus:outline-none focus:border-[#C87D55]"
                >
                  <option value="المتاجر الإلكترونية والبيع بالتجزئة · E-Commerce">المتاجر الإلكترونية والبيع بالتجزئة · E-Commerce</option>
                  <option value="العقارات والمقاولات والديكور · Real Estate">العقارات والمقاولات والديكور · Real Estate</option>
                  <option value="العيادات والخدمات الطبية والتجميل · Medical & Beauty">العيادات والخدمات الطبية والتجميل · Medical & Beauty</option>
                  <option value="الشركات التقنية والخدمات المهنية · Tech & Services">الشركات التقنية والخدمات المهنية · Tech & Services</option>
                  <option value="صناع المحتوى والعلامات الشخصية · Creators">صناع المحتوى والعلامات الشخصية · Creators</option>
                  <option value="المطاعم والمقاهي والضيافة · Hospitality">المطاعم والمقاهي والضيافة · Hospitality</option>
                  <option value="نشاط تجاري مخصص · Custom Business">نشاط تجاري مخصص · Custom Business</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C87D55] hover:bg-[#D99B72] text-[#0E0E10] font-bold text-xs transition"
              >
                <span>متابعة إلى خطوات التوكن</span>
                {direction === 'rtl' ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6 max-w-3xl">
            <div>
              <h3 className="text-base font-bold mb-1">2. خطوات استخراج توكن الصفحة (Page Access Token)</h3>
              <p className="text-xs text-[#68635B] dark:text-[#A19E95]">
                اتبع الخطوات الثلاث التالية للحصول على رمز الوصول الرسمي من منصة المطورين.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="p-4 rounded-2xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] space-y-2">
                <div className="font-mono-num text-xs font-bold text-[#C87D55]">01</div>
                <h4 className="text-xs font-bold">افتح مستكشف Graph API</h4>
                <p className="text-[11px] text-[#68635B] dark:text-[#A19E95] leading-relaxed">
                  افتح أداة المطورين الرسمية واختر التطبيق والصفحة الخاصة بك.
                </p>
                <a
                  href="https://developers.facebook.com/tools/explorer/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] text-[#C87D55] hover:underline font-bold pt-1"
                >
                  <span>فتح Graph API Explorer</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <div className="p-4 rounded-2xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] space-y-2">
                <div className="font-mono-num text-xs font-bold text-[#C87D55]">02</div>
                <h4 className="text-xs font-bold">أضف الصلاحيات المطلوبة</h4>
                <div className="space-y-1 text-[10px] font-mono-num text-emerald-600 dark:text-emerald-400 bg-white dark:bg-[#16161A] p-2.5 rounded-lg border border-black/[0.06] dark:border-[#F5F2EB]/[0.06]">
                  <div>pages_manage_posts</div>
                  <div>pages_read_engagement</div>
                  <div>pages_show_list</div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] space-y-2">
                <div className="font-mono-num text-xs font-bold text-[#C87D55]">03</div>
                <h4 className="text-xs font-bold">ولّد التوكن وانسخه</h4>
                <p className="text-[11px] text-[#68635B] dark:text-[#A19E95] leading-relaxed">
                  اضغط Generate Access Token وانسخ الرمز للخطوة التالية.
                </p>
                <button
                  type="button"
                  onClick={openTokenGuide}
                  className="w-full flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-[#C87D55]/15 border border-[#C87D55]/30 text-[#C87D55] text-[11px] font-bold transition"
                >
                  <Key className="w-3.5 h-3.5" />
                  <span>فتح الدليل المصور الكامل</span>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-2 rounded-xl bg-black/[0.06] dark:bg-[#1E1E24] text-xs font-bold"
              >
                السابق
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C87D55] hover:bg-[#D99B72] text-[#0E0E10] font-bold text-xs transition"
              >
                <span>أصبح لدي التوكن، متابعة للربط</span>
                {direction === 'rtl' ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5 max-w-2xl">
            <div>
              <h3 className="text-base font-bold mb-1">3. أدخل رمز التوكن ومعرّف الصفحة للتحقق الفوري</h3>
              <p className="text-xs text-[#68635B] dark:text-[#A19E95]">
                سيتحقق الخادم من صحة التوكن عبر واجهة المنصة الرسمية ثم يحفظ صفحتك في حسابك.
              </p>
            </div>

            {verifyError && (
              <div className="p-3.5 rounded-xl bg-red-500/12 border border-red-500/30 text-red-600 dark:text-red-300 text-xs flex items-center gap-2 font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{verifyError}</span>
              </div>
            )}

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Key className="w-3.5 h-3.5 text-[#C87D55]" />
                    <span>رمز الوصول (Page Access Token)</span>
                  </span>
                  <button type="button" onClick={openTokenGuide} className="text-[11px] text-[#C87D55] hover:underline font-bold">
                    افتح دليل التوكن
                  </button>
                </label>
                <textarea
                  rows={3}
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="EAABw..."
                  className="w-full px-3.5 py-2.5 text-xs font-mono-num bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] rounded-xl focus:outline-none focus:border-[#C87D55]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#C87D55]" />
                  <span>معرّف الصفحة (Page ID) — اختياري أو اتركه me</span>
                </label>
                <input
                  type="text"
                  value={pageId}
                  onChange={(e) => setPageId(e.target.value)}
                  placeholder="مثال: 1092837482910"
                  className="w-full px-3.5 py-2.5 text-xs font-mono-num bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] rounded-xl focus:outline-none focus:border-[#C87D55]"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-black/[0.08] dark:border-[#F5F2EB]/[0.08]">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-4 py-2 rounded-xl bg-black/[0.06] dark:bg-[#1E1E24] text-xs font-bold"
              >
                السابق
              </button>

              <button
                type="button"
                onClick={handleVerifyAndSave}
                disabled={isVerifying}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#C87D55] hover:bg-[#D99B72] text-[#0E0E10] font-black text-xs transition disabled:opacity-60"
              >
                {isVerifying ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>جارٍ التحقق الحي من التوكن...</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4" />
                    <span>فحص وحفظ الصفحة</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {step === 4 && verifiedPageData && (
          <div className="space-y-6 max-w-xl text-center mx-auto py-4">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-500 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>

            <div className="space-y-1.5">
              <h3 className="text-xl font-black">تم ربط صفحتك الرسمية بنجاح</h3>
              <p className="text-xs sm:text-sm text-[#68635B] dark:text-[#A19E95]">
                تم التحقق من التوكن وحفظ الصفحة في Cloud SQL بنجاح.
              </p>
            </div>

            <div className="bg-[#FAF8F4] dark:bg-[#0E0E10] border border-emerald-500/30 rounded-2xl p-4 flex items-center justify-between text-right">
              <div className="flex items-center gap-3">
                <img
                  src={verifiedPageData.avatarUrl || defaultShowcaseImg}
                  alt={verifiedPageData.name}
                  className="w-12 h-12 rounded-xl object-cover border border-black/10 dark:border-white/10"
                />
                <div>
                  <h4 className="font-bold text-sm">{verifiedPageData.name}</h4>
                  <p className="text-[11px] text-[#68635B] dark:text-[#A19E95]">
                    {verifiedPageData.category || category}
                  </p>
                </div>
              </div>

              <div className="text-left">
                <div className="font-mono-num text-lg font-black text-[#C87D55]">
                  {(verifiedPageData.fanCount || 0).toLocaleString()}
                </div>
                <div className="text-[10px] text-[#68635B] dark:text-[#A19E95]">متابع</div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onCompleted?.()}
              className="w-full flex items-center justify-center gap-2 py-3 px-6 rounded-xl bg-[#C87D55] hover:bg-[#D99B72] text-[#0E0E10] font-black text-xs transition"
            >
              <span>الانتقال لإدارة الصفحة وإنشاء المحتوى</span>
              {direction === 'rtl' ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
