import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../lib/i18n';
import { SocialPlatform, ConnectionStatus } from '../../types';
import { PageConnectWizard } from '../onboarding/PageConnectWizard';
import defaultShowcaseImg from '../../assets/images/zayra_brand_showcase_1797478761310.jpg';
import {
  Share2,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  ScanEye,
  ShieldCheck,
  Layers,
  Copy,
  Key,
  Plus,
} from 'lucide-react';

export const SocialAccounts: React.FC = () => {
  const {
    user,
    activeBrand,
    socialAccounts,
    connectAccount,
    disconnectAccount,
    syncAccount,
    openScanPageModal,
    openTokenGuide,
    addToast,
    setActiveView,
  } = useApp();
  const { t, language } = useI18n();

  const [syncingAccountId, setSyncingAccountId] = useState<string | null>(null);
  const [showAddWizard, setShowAddWizard] = useState(false);

  const [adaptationInput, setAdaptationInput] = useState('');
  const [adaptedResults, setAdaptedResults] = useState<{
    instagram: string;
    tiktok: string;
    facebook: string;
    snapchat: string;
  } | null>(null);
  const [isAdapting, setIsAdapting] = useState(false);

  const handleSync = async (accountId: string) => {
    setSyncingAccountId(accountId);
    await syncAccount(accountId);
    setSyncingAccountId(null);
  };

  const handleCrossPlatformAdaptation = async () => {
    const topic = adaptationInput.trim();
    if (!topic) {
      addToast({ type: 'warning', title: 'يرجى كتابة الفكرة أولاً' });
      return;
    }

    setIsAdapting(true);
    try {
      const res = await fetch('/api/ai/content-generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(user?.id ? { 'x-user-uid': user.id } : {}),
        },
        body: JSON.stringify({
          brandContext: activeBrand,
          platform: 'instagram',
          topic,
          productOrService: topic,
          lang: language,
          userUid: user?.id,
        }),
      });
      const data = await res.json();
      const baseCaption = data?.content?.caption || topic;
      const hook = data?.content?.hook || '';
      const cta = data?.content?.cta || '';

      setAdaptedResults({
        instagram: `${hook}\n\n${baseCaption}`,
        tiktok: `${hook}\n${topic} — ${cta}`.trim(),
        facebook: `${activeBrand.name}\n\n${baseCaption}\n\n${cta}`.trim(),
        snapchat: `${hook || topic} · ${cta}`.trim(),
      });

      addToast({
        type: 'success',
        title: 'تم تكييف المحتوى لكافة المنصات',
      });
    } catch {
      addToast({ type: 'error', title: 'تعذر تكييف النص حالياً' });
    } finally {
      setIsAdapting(false);
    }
  };

  const platformMeta: Record<SocialPlatform, { name: string; spec: string }> = {
    instagram: { name: 'Instagram Business', spec: 'Graph API' },
    tiktok: { name: 'TikTok Business', spec: 'Open API v2' },
    facebook: { name: 'Facebook Pages', spec: 'Page Access Token' },
    snapchat: { name: 'Snapchat Public', spec: 'Marketing API' },
  };

  const statusIndicator = (status: ConnectionStatus) => {
    switch (status) {
      case 'connected':
        return (
          <span className="text-[11px] font-bold text-emerald-500 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>متصل ونشط</span>
          </span>
        );
      case 'syncing':
        return (
          <span className="text-[11px] font-bold text-[#C87D55] flex items-center gap-1">
            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            <span>جاري المزامنة</span>
          </span>
        );
      case 'expired':
        return (
          <span className="text-[11px] font-bold text-rose-500 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>التوكن منتهي</span>
          </span>
        );
      default:
        return <span className="text-[11px] font-semibold text-[#68635B] dark:text-[#A19E95]">غير متصل</span>;
    }
  };

  return (
    <div className="space-y-6 pb-16 text-right">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08]">
        <div className="space-y-1">
          <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C87D55] flex items-center gap-1.5">
            <Share2 className="w-3.5 h-3.5" />
            <span>CONNECTED SOCIAL CHANNELS</span>
          </div>
          <h1 className="text-2xl font-black">{t('nav.accounts')}</h1>
          <p className="text-xs sm:text-sm text-[#68635B] dark:text-[#A19E95]">
            إدارة صفحاتك المربوطة بالتوكن الرسمي ومزامنة المتابعين والنشر المباشر.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={openTokenGuide}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] text-xs font-bold text-[#C87D55] whitespace-nowrap"
          >
            <Key className="w-3.5 h-3.5" />
            <span>دليل التوكن</span>
          </button>

          <button
            onClick={() => setShowAddWizard(!showAddWizard)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C87D55] hover:bg-[#D99B72] text-[#0E0E10] text-xs font-extrabold whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>ربط صفحة جديدة</span>
          </button>
        </div>
      </div>

      {(showAddWizard || socialAccounts.length === 0) && (
        <PageConnectWizard onCompleted={() => setShowAddWizard(false)} />
      )}

      {/* Connected Account Cards */}
      {socialAccounts.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {socialAccounts.map((acc) => {
            const meta = platformMeta[acc.platform];
            const isConnected = acc.status === 'connected' || acc.status === 'syncing';

            return (
              <div
                key={acc.id}
                className="p-6 rounded-3xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] space-y-5 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={acc.avatarUrl || defaultShowcaseImg}
                        alt={acc.accountName}
                        className="w-12 h-12 rounded-2xl object-cover border border-black/10 dark:border-white/10 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="font-extrabold text-sm truncate">{acc.accountName}</div>
                        <div className="text-xs text-[#68635B] dark:text-[#A19E95] truncate">
                          {acc.handle} · {meta.name}
                        </div>
                      </div>
                    </div>
                    <div className="shrink-0">{statusIndicator(acc.status)}</div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.06] dark:border-[#F5F2EB]/[0.06] text-center text-xs">
                    <div>
                      <div className="text-[10px] text-[#68635B] dark:text-[#A19E95]">المتابعون</div>
                      <div className="font-mono-num text-sm font-black mt-0.5">
                        {(acc.followerCount || 0).toLocaleString()}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#68635B] dark:text-[#A19E95]">معدل التفاعل</div>
                      <div className="font-mono-num text-sm font-black text-[#C87D55] mt-0.5">
                        {acc.engagementRate || 0}%
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#68635B] dark:text-[#A19E95]">الحالة</div>
                      <div className="text-[11px] font-semibold mt-0.5 truncate">{acc.lastSyncAt}</div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold text-[#68635B] dark:text-[#A19E95] flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#C87D55]" />
                      <span>الأذونات المفعلة:</span>
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {acc.permissions.map((perm, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded-md bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.06] dark:border-[#F5F2EB]/[0.06] text-[10px] font-mono-num"
                        >
                          {perm}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-black/[0.07] dark:border-[#F5F2EB]/[0.07] flex items-center justify-between gap-2">
                  <button
                    onClick={() => handleSync(acc.id)}
                    disabled={syncingAccountId === acc.id}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] text-xs font-bold transition disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncingAccountId === acc.id ? 'animate-spin' : ''}`} />
                    <span>تحديث من المنصة</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={openScanPageModal}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] text-xs font-bold"
                    >
                      <ScanEye className="w-3.5 h-3.5 text-[#C87D55]" />
                      <span>فحص</span>
                    </button>

                    {isConnected ? (
                      <button
                        onClick={() => disconnectAccount(acc.id)}
                        className="px-3 py-1.5 rounded-xl bg-rose-500/10 text-rose-500 border border-rose-500/20 text-xs font-bold"
                      >
                        فصل
                      </button>
                    ) : (
                      <button
                        onClick={() => setActiveView('settings')}
                        className="px-3 py-1.5 rounded-xl bg-[#C87D55] text-[#0E0E10] text-xs font-bold"
                      >
                        تحديث التوكن
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Cross-Platform Content Adaptation via real AI */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] space-y-4">
        <div>
          <h2 className="text-base font-bold flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#C87D55]" />
            <span>تكييف الفكرة لجميع المنصات بالذكاء الاصطناعي</span>
          </h2>
          <p className="text-xs text-[#68635B] dark:text-[#A19E95] mt-0.5">
            أدخل موضوع المنشور ليتم توليده وصياغته بأسلوب مناسب لكل منصة عبر Gemini 4 Hydrogen.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={adaptationInput}
            onChange={(e) => setAdaptationInput(e.target.value)}
            placeholder="مثال: إطلاق قائمة القهوة الموسمية الجديدة..."
            className="flex-1 px-4 py-3 text-xs bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] rounded-xl focus:outline-none focus:border-[#C87D55]"
          />
          <button
            onClick={handleCrossPlatformAdaptation}
            disabled={isAdapting}
            className="px-6 py-3 rounded-xl bg-[#C87D55] hover:bg-[#D99B72] text-[#0E0E10] text-xs font-extrabold transition disabled:opacity-50 flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <Sparkles className={`w-4 h-4 ${isAdapting ? 'animate-spin' : ''}`} />
            <span>{isAdapting ? 'جارٍ الصياغة...' : 'توليد النسخ لكل منصة'}</span>
          </button>
        </div>

        {adaptedResults && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
            {(['instagram', 'tiktok', 'facebook', 'snapchat'] as const).map((plat) => (
              <div
                key={plat}
                className="p-4 rounded-2xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#C87D55] mb-1.5">
                    {plat}
                  </div>
                  <p className="text-xs whitespace-pre-wrap leading-relaxed">{adaptedResults[plat]}</p>
                </div>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(adaptedResults[plat]);
                    addToast({ type: 'success', title: `تم نسخ نص ${plat}` });
                  }}
                  className="w-full py-1.5 rounded-lg bg-black/[0.06] dark:bg-[#1E1E24] text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>نسخ</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
