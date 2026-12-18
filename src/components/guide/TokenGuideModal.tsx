import React, { useState } from 'react';
import { useI18n } from '../../lib/i18n';
import {
  X,
  Key,
  ExternalLink,
  Copy,
  CheckCircle2,
  AlertTriangle,
  Layers,
  ChevronRight,
  ChevronLeft,
  ShieldCheck,
  Sparkles,
  HelpCircle,
  Code2,
} from 'lucide-react';

interface TokenGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultPlatform?: 'facebook' | 'instagram' | 'tiktok' | 'snapchat';
}

export const TokenGuideModal: React.FC<TokenGuideModalProps> = ({
  isOpen,
  onClose,
  defaultPlatform = 'facebook',
}) => {
  const { direction } = useI18n();
  const [activeTab, setActiveTab] = useState<'facebook' | 'instagram' | 'tiktok' | 'snapchat'>(defaultPlatform);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCopy = (text: string, keyId: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(keyId);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const metaPermissions = [
    'pages_show_list',
    'pages_read_engagement',
    'pages_manage_posts',
    'pages_manage_engagement',
    'instagram_basic',
    'instagram_content_publish',
    'instagram_manage_comments',
    'instagram_manage_insights',
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
      <div className="max-w-3xl w-full p-6 sm:p-8 rounded-3xl bg-slate-900 border border-slate-700 shadow-2xl space-y-6 text-right max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <Key className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-black text-white">دليل استخراج توكن الصفحة (Access Token Guide)</h2>
              <p className="text-xs text-slate-400">
                خطوات مصورة ومفصلة للحصول على توكن دائم لصفحة فيسبوك وإنستغرام بدون انتهاء صلاحية.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Platform Selector Tabs */}
        <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-950 rounded-2xl border border-slate-800 text-xs font-bold">
          {[
            { id: 'facebook' as const, label: 'فيسبوك (Facebook)' },
            { id: 'instagram' as const, label: 'إنستغرام (Instagram)' },
            { id: 'tiktok' as const, label: 'تيك توك (TikTok)' },
            { id: 'snapchat' as const, label: 'سناب شات (Snapchat)' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 rounded-xl transition ${
                activeTab === tab.id
                  ? 'bg-amber-500 text-slate-950 font-black shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content based on Active Tab */}
        {activeTab === 'facebook' && (
          <div className="space-y-6 text-xs text-slate-200">
            {/* Quick alert */}
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 space-y-1">
              <div className="font-bold flex items-center gap-2 text-sm">
                <Sparkles className="w-4 h-4" />
                <span>ما هو توكن الصفحة (Page Access Token)؟</span>
              </div>
              <p className="text-xs leading-relaxed text-amber-200/90">
                هو مفتاح ترخيص آمن تصدره شركة Meta لتطبيقك، يسمح للمنصة بنشر المحتوى التلقائي، قراءة التعليقات والرد الذكي عليها، واستخراج إحصائيات الصفحة نيابة عنك بدون الحاجة لكلمة مرور حسابك الشخصي.
              </p>
            </div>

            {/* Step 1 */}
            <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-sm text-white">
                  <span className="w-6 h-6 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center text-xs font-black">
                    1
                  </span>
                  <span>الدخول إلى بوابة مطوري Meta (Meta for Developers)</span>
                </div>
                <a
                  href="https://developers.facebook.com/tools/explorer/"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-[11px] transition shadow-sm"
                >
                  <span>فتح Graph API Explorer</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
              <p className="text-slate-300 leading-relaxed">
                ادخل بحسابك الشخصي المسؤول (Admin) عن صفحتك التجارية في فيسبوك. إذا لم تكن مسجلاً كمطور، اضغط "Get Started" وسيتفعل حسابك فوراً.
              </p>
            </div>

            {/* Step 2 */}
            <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="flex items-center gap-2 font-bold text-sm text-white">
                <span className="w-6 h-6 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center text-xs font-black">
                  2
                </span>
                <span>تحديد الصلاحيات المطلوبة (Permissions)</span>
              </div>
              <p className="text-slate-300 leading-relaxed">
                في القائمة الجانبية اليمنى داخل أداة Graph API Explorer، ابحث عن الصلاحيات التالية وأضفها بالضغط عليها:
              </p>

              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-slate-400 text-[11px]">الصلاحيات الأساسية المطلوبة:</span>
                  <button
                    onClick={() => handleCopy(metaPermissions.join(', '), 'perms')}
                    className="flex items-center gap-1 text-[11px] text-amber-400 hover:underline"
                  >
                    <Copy className="w-3 h-3" />
                    <span>{copiedKey === 'perms' ? 'تم النسخ!' : 'نسخ قائمة الصلاحيات'}</span>
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {metaPermissions.map((perm) => (
                    <span key={perm} className="px-2 py-1 rounded bg-slate-950 text-amber-300 font-mono text-[11px] border border-slate-800">
                      {perm}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Step 3 */}
            <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="flex items-center gap-2 font-bold text-sm text-white">
                <span className="w-6 h-6 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center text-xs font-black">
                  3
                </span>
                <span>توليد توكن الصفحة (Generate Page Access Token)</span>
              </div>
              <div className="space-y-2 text-slate-300 leading-relaxed">
                <div className="flex items-start gap-2">
                  <span className="text-amber-400 font-bold">•</span>
                  <span>اضغط على زر <strong>Generate Access Token</strong> ثم وافق على إعطاء الصلاحيات لصفحتك.</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-amber-400 font-bold">•</span>
                  <span>من القائمة المنسدلة <strong>User or Page</strong>، اختر <strong>اسم صفحتك التجارية</strong> (وليس User Token).</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-amber-400 font-bold">•</span>
                  <span>سيظهر لك رمز طويل يبدأ بـ <code className="text-amber-400 font-mono">EAA...</code>، هذا هو رمز الصفحة المعتمد!</span>
                </div>
              </div>
            </div>

            {/* Step 4: Making it Never-Expiring */}
            <div className="p-5 rounded-2xl bg-emerald-500/5 border border-emerald-500/25 space-y-2">
              <div className="font-bold text-emerald-400 flex items-center gap-2 text-sm">
                <ShieldCheck className="w-4 h-4" />
                <span>كيف تجعل التوكن دائم وغير منتهي الصلاحية (Never-Expiring)؟</span>
              </div>
              <p className="text-slate-300 leading-relaxed">
                عند استخراج توكن الصفحة (Page Token) بعد توليد Long-Lived User Token (من أداة Access Token Tool في Meta)، يصبح توكن الصفحة <strong>دائماً ولا ينتهي أبداً (Expires: Never)</strong>، مما يضمن استمرار نشر وجدولة منشوراتك لسنوات بدون انقطاع.
              </p>
            </div>
          </div>
        )}

        {/* INSTAGRAM TAB */}
        {activeTab === 'instagram' && (
          <div className="space-y-5 text-xs text-slate-200">
            <div className="p-4 rounded-2xl bg-purple-500/10 border border-purple-500/30 text-purple-300 space-y-1">
              <div className="font-bold text-sm">ربط إنستغرام عبر صفحة فيسبوك المرتبطة</div>
              <p className="leading-relaxed text-purple-200/90">
                يتطلب Instagram Graph API أن يكون حساب إنستغرام من نوع <strong>Business أو Creator</strong>، ومربوطاً بصفحة فيسبوك رسمية خاصة بعلامتك التجارية.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="font-bold text-sm text-white">الخطوات السريعة:</div>
              <ol className="list-decimal list-inside space-y-2 text-slate-300 leading-relaxed">
                <li>افتح تطبيق إنستغرام &gt; الإعدادات &gt; نوع الحساب &gt; تحويل إلى حساب أعمال (Business).</li>
                <li>اربط الحساب بصفحة فيسبوك الخاصة بك من مركز إدارة الحسابات (Accounts Center).</li>
                <li>استخرج توكن الصفحة لنفس صفحة فيسبوك المرتبطة (يحمل تلقائياً صلاحيات إنستغرام).</li>
                <li>ضع توكن الصفحة في قسم الإعدادات وسيتم جلب حساب إنستغرام تلقائياً!</li>
              </ol>
            </div>
          </div>
        )}

        {/* TIKTOK TAB */}
        {activeTab === 'tiktok' && (
          <div className="space-y-5 text-xs text-slate-200">
            <div className="p-4 rounded-2xl bg-pink-500/10 border border-pink-500/30 text-pink-300 space-y-1">
              <div className="font-bold text-sm">بوابة مطوري تيك توك (TikTok for Developers)</div>
              <p className="leading-relaxed text-pink-200/90">
                يتيح TikTok Display API & Content Posting API نشر مقاطع الفيديو مباشرة عبر Client Key و Client Secret.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="font-bold text-sm text-white">الرابط المباشر:</div>
              <p className="text-slate-300">
                سجل حساب مطور على <a href="https://developers.tiktok.com/" target="_blank" rel="noreferrer" className="text-amber-400 underline">developers.tiktok.com</a> وأنشئ تطبيقا بعنوان علامتك التجارية للحصول على مفتاح العميل (Client Key).
              </p>
            </div>
          </div>
        )}

        {/* SNAPCHAT TAB */}
        {activeTab === 'snapchat' && (
          <div className="space-y-5 text-xs text-slate-200">
            <div className="p-4 rounded-2xl bg-yellow-500/10 border border-yellow-500/30 text-yellow-300 space-y-1">
              <div className="font-bold text-sm">بوابة Snapchat Marketing Business Portal</div>
              <p className="leading-relaxed text-yellow-200/90">
                يتم إدارة توكنات سناب شات عبر لوحة Business Manager وتفعيل تطبيق Snap Kit لنشر الستوريات التفاعلية.
              </p>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
          <span className="text-slate-400 text-[11px]">
            جاهز؟ يمكنك الآن التوجه للإعدادات وإدخال التوكن لاختباره فوراً.
          </span>
          <button
            onClick={onClose}
            className="px-6 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold hover:bg-amber-400 transition"
          >
            فهمت الخطوات، العودة للمنصة
          </button>
        </div>
      </div>
    </div>
  );
};
