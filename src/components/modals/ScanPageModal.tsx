import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../lib/i18n';
import { SocialPlatform, PageScanResult } from '../../types';
import {
  X,
  ScanEye,
  Loader2,
  CheckCircle2,
  Sparkles,
  TrendingUp,
  Target,
  Layers,
  AlertCircle,
  Lightbulb,
  Compass,
} from 'lucide-react';

export const ScanPageModal: React.FC = () => {
  const { isScanPageModalOpen, closeScanPageModal, scanPageAccount, activeBrand, addToast } = useApp();
  const { t } = useI18n();

  const [platform, setPlatform] = useState<SocialPlatform>('instagram');
  const [pageName, setPageName] = useState(activeBrand?.name || '');
  const [pageUrl, setPageUrl] = useState(activeBrand?.website || '');
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<PageScanResult | null>(null);

  if (!isScanPageModalOpen) return null;

  const handleStartScan = async () => {
    setIsScanning(true);
    setScanResult(null);
    try {
      const result = await scanPageAccount(platform, pageName, pageUrl);
      setScanResult(result);
    } catch (err: any) {
      // Error toasted in context
    } finally {
      setIsScanning(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
      <div className="max-w-2xl w-full p-6 sm:p-8 rounded-3xl bg-slate-900 border border-slate-700 shadow-2xl space-y-5 text-right max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2 font-bold text-white text-base">
            <ScanEye className="w-5 h-5 text-purple-400" />
            <span>فحص وتحليل الصفحة الذكي (Scan & Understand Page)</span>
          </div>
          <button
            onClick={closeScanPageModal}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Inputs */}
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">المنصة المراد فحصها</label>
              <select
                value={platform}
                onChange={(e: any) => setPlatform(e.target.value)}
                className="w-full px-3.5 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500 font-bold capitalize"
              >
                <option value="instagram">Instagram</option>
                <option value="tiktok">TikTok</option>
                <option value="facebook">Facebook</option>
                <option value="snapchat">Snapchat</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">اسم الصفحة أو الحساب (@handle)</label>
              <input
                type="text"
                value={pageName}
                onChange={(e) => setPageName(e.target.value)}
                className="w-full px-3.5 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500 font-bold"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">رابط الصفحة (اختياري)</label>
            <input
              type="text"
              value={pageUrl}
              onChange={(e) => setPageUrl(e.target.value)}
              className="w-full px-3.5 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500"
              placeholder="https://instagram.com/..."
            />
          </div>

          <button
            onClick={handleStartScan}
            disabled={isScanning}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-400 hover:to-indigo-400 text-white font-extrabold text-xs shadow-lg shadow-purple-500/20 transition active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {isScanning ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>جاري فحص الصفحة واستخراج البصمة التسويقية...</span>
              </>
            ) : (
              <>
                <ScanEye className="w-4 h-4" />
                <span>بدء الفحص والتحليل الذكي الآن</span>
              </>
            )}
          </button>
        </div>

        {/* Scan Status & Output */}
        {isScanning && (
          <div className="p-8 rounded-2xl bg-slate-950 border border-slate-800 text-center space-y-3">
            <Loader2 className="w-10 h-10 text-purple-400 animate-spin mx-auto" />
            <div className="space-y-1">
              <div className="text-sm font-bold text-white">Analyzing your page...</div>
              <p className="text-xs text-slate-400">
                يقوم الذكاء الاصطناعي بتحليل الأنماط البصرية، وتيرة النشر، وأكثر المواضيع حصداً للتفاعل.
              </p>
            </div>
          </div>
        )}

        {scanResult && !isScanning && (
          <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span className="font-bold text-sm text-white">تقرير الذكاء التسويقي (Brand Intelligence Profile)</span>
              </div>
              <span className="text-[10px] text-slate-500 font-mono">{scanResult.scannedAt}</span>
            </div>

            {/* Brand Identity */}
            <div className="p-3.5 rounded-xl bg-purple-500/5 border border-purple-500/20 space-y-1">
              <div className="font-bold text-purple-300">هوية وتمركز الصفحة (Brand Identity):</div>
              <p className="text-slate-300 leading-relaxed">{scanResult.brandIdentity}</p>
            </div>

            {/* Audience Insights */}
            <div className="p-3.5 rounded-xl bg-amber-500/5 border border-amber-500/20 space-y-1">
              <div className="font-bold text-amber-300">رؤى الجمهور وسلوك التفاعل (Audience Insights):</div>
              <p className="text-slate-300 leading-relaxed">{scanResult.audienceInsights}</p>
            </div>

            {/* Content Pillars & Style */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                <span className="font-bold text-slate-200">النمط البصري (Content Style):</span>
                <p className="text-slate-400 text-[11px] leading-relaxed">{scanResult.contentStyle}</p>
              </div>

              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                <span className="font-bold text-slate-200">وتيرة النشر المقدرة:</span>
                <p className="text-slate-400 text-[11px] leading-relaxed">{scanResult.postingFrequency}</p>
              </div>
            </div>

            {/* Content Gaps & Opportunities */}
            <div className="p-3.5 rounded-xl bg-rose-500/5 border border-rose-500/20 space-y-1.5">
              <div className="font-bold text-rose-300">فجوات المحتوى الحالية (Content Gaps):</div>
              <ul className="space-y-1 text-slate-300 text-[11px]">
                {scanResult.contentGaps.map((gap, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span className="text-rose-400 font-bold">•</span>
                    <span>{gap}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Recommended Blueprint */}
            <div className="p-3.5 rounded-xl bg-emerald-500/5 border border-emerald-500/20 space-y-1">
              <div className="font-bold text-emerald-300">الاستراتيجية الموصى بها للنمو الفيروسي:</div>
              <p className="text-slate-300 leading-relaxed">{scanResult.recommendedStrategy}</p>
            </div>
          </div>
        )}

        <div className="pt-2 flex justify-end">
          <button
            onClick={closeScanPageModal}
            className="px-5 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold hover:bg-slate-700"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
