import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { MediaAsset, MediaAssetCategory, StorageQuota } from '../../types';
import { formatBytes, formatDuration, ONE_GB_BYTES, uploadVideoToVault } from '../../lib/videoRenderer';
import {
  HardDrive,
  Upload,
  Search,
  Play,
  Scissors,
  Download,
  Trash2,
  Edit3,
  Check,
  X,
  Send,
  Film,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';

interface MediaVaultViewProps {
  assets: MediaAsset[];
  quota: StorageQuota | null;
  isLoading: boolean;
  onRefresh: () => Promise<void>;
  onAssetSaved: (asset: MediaAsset, quota: StorageQuota) => void;
  onAssetUpdated: (asset: MediaAsset) => void;
  onAssetDeleted: (assetId: number, quota: StorageQuota) => void;
  onOpenInEditor: (asset: MediaAsset) => void;
  onUseInPost: (asset: MediaAsset) => void;
}

function getCategoryLabel(cat: MediaAssetCategory): string {
  if (cat === 'generated') return 'مُنشأ بالذكاء الاصطناعي';
  if (cat === 'edited') return 'مُعدّل';
  return 'مرفوع';
}

function readLocalVideoMeta(file: File): Promise<{ durationSec: number; width: number; height: number; aspectRatio: string; thumb: string | null }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement('video');
    v.preload = 'metadata';
    v.muted = true;
    v.src = url;
    const done = (meta: { durationSec: number; width: number; height: number; aspectRatio: string; thumb: string | null }) => {
      URL.revokeObjectURL(url);
      resolve(meta);
    };
    v.onloadedmetadata = () => {
      const w = v.videoWidth || 0;
      const h = v.videoHeight || 0;
      let ar = '16:9';
      if (w && h) {
        const r = w / h;
        if (r < 0.72) ar = '9:16';
        else if (r < 0.9) ar = '4:5';
        else if (r <= 1.15) ar = '1:1';
        else ar = '16:9';
      }
      v.currentTime = Math.min(0.5, v.duration / 4 || 0);
      v.onseeked = () => {
        let thumb: string | null = null;
        try {
          const c = document.createElement('canvas');
          const scale = Math.min(1, 480 / Math.max(1, w));
          c.width = Math.max(1, Math.round(w * scale));
          c.height = Math.max(1, Math.round(h * scale));
          const ctx = c.getContext('2d');
          if (ctx) {
            ctx.drawImage(v, 0, 0, c.width, c.height);
            thumb = c.toDataURL('image/jpeg', 0.72);
          }
        } catch {}
        done({ durationSec: Math.round(v.duration || 0), width: w, height: h, aspectRatio: ar, thumb });
      };
      setTimeout(() => done({ durationSec: Math.round(v.duration || 0), width: w, height: h, aspectRatio: ar, thumb: null }), 1200);
    };
    v.onerror = () => done({ durationSec: 0, width: 0, height: 0, aspectRatio: '16:9', thumb: null });
  });
}

export const MediaVaultView: React.FC<MediaVaultViewProps> = ({
  assets,
  quota,
  isLoading,
  onRefresh,
  onAssetSaved,
  onAssetUpdated,
  onAssetDeleted,
  onOpenInEditor,
  onUseInPost,
}) => {
  const { user, addToast } = useApp();

  const [filter, setFilter] = useState<'all' | MediaAssetCategory>('all');
  const [search, setSearch] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [previewAsset, setPreviewAsset] = useState<MediaAsset | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const usedBytes = quota?.usedBytes || 0;
  const quotaBytes = quota?.quotaBytes || ONE_GB_BYTES;
  const remainingBytes = quota?.remainingBytes ?? Math.max(0, quotaBytes - usedBytes);
  const percentUsed = quota?.percentUsed ?? Math.min(100, Number(((usedBytes / quotaBytes) * 100).toFixed(1)));
  const isNearFull = percentUsed >= 85;
  const isFull = remainingBytes < 512 * 1024;

  const filteredAssets = assets.filter((a) => {
    if (filter !== 'all' && a.category !== filter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        a.title.toLowerCase().includes(q) ||
        a.fileName.toLowerCase().includes(q) ||
        (a.aiPrompt || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleUploadFile = async (file: File | null) => {
    if (!file || !user?.id) return;
    if (!file.type.startsWith('video/') && !/\.(mp4|webm|mov|m4v|ogg)$/i.test(file.name)) {
      addToast({ type: 'error', title: 'يرجى اختيار ملف فيديو صالح (MP4, WebM, MOV).' });
      return;
    }
    if (file.size > remainingBytes) {
      addToast({
        type: 'error',
        title: 'المساحة غير كافية',
        message: `حجم الملف (${formatBytes(file.size)}) أكبر من المساحة المتبقية في حسابك (${formatBytes(remainingBytes)}) من أصل 1 جيجابايت.`,
      });
      return;
    }

    setIsUploading(true);
    setUploadPct(0);
    try {
      const meta = await readLocalVideoMeta(file);
      const { asset, quota: updatedQuota } = await uploadVideoToVault({
        userUid: user.id,
        blob: file,
        title: file.name.replace(/\.[^/.]+$/, '') || 'فيديو مرفوع',
        fileName: file.name,
        mimeType: file.type || 'video/mp4',
        category: 'uploaded',
        aspectRatio: meta.aspectRatio,
        durationSec: meta.durationSec,
        width: meta.width,
        height: meta.height,
        thumbnailDataUrl: meta.thumb,
        onProgress: (pct) => setUploadPct(pct),
      });
      onAssetSaved(asset, updatedQuota);
      addToast({
        type: 'success',
        title: 'تم رفع وحفظ الفيديو بنجاح',
        message: `المتبقي من المساحة: ${formatBytes(updatedQuota.remainingBytes)}`,
      });
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'تعذر رفع الفيديو',
        message: err?.message || 'حاول مرة أخرى.',
      });
    } finally {
      setIsUploading(false);
      setUploadPct(0);
    }
  };

  const handleRenameSave = async (id: number) => {
    if (!user?.id || !editingTitle.trim()) return;
    try {
      const res = await fetch(`/api/media/assets/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-user-uid': user.id,
        },
        body: JSON.stringify({ title: editingTitle.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذر إعادة التسمية');
      onAssetUpdated(data.asset);
      setEditingId(null);
      addToast({ type: 'success', title: 'تم تحديث اسم الفيديو' });
    } catch (err: any) {
      addToast({ type: 'error', title: err?.message || 'تعذر إعادة التسمية' });
    }
  };

  const handleDelete = async (id: number) => {
    if (!user?.id) return;
    try {
      const res = await fetch(`/api/media/assets/${id}`, {
        method: 'DELETE',
        headers: { 'x-user-uid': user.id },
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذر حذف الفيديو');
      onAssetDeleted(id, data.quota);
      setConfirmDeleteId(null);
      if (previewAsset?.id === id) setPreviewAsset(null);
      addToast({
        type: 'success',
        title: 'تم حذف الفيديو وإفراغ المساحة',
        message: `المتاح الآن: ${formatBytes(data.quota?.remainingBytes || 0)}`,
      });
    } catch (err: any) {
      addToast({ type: 'error', title: err?.message || 'تعذر حذف الفيديو' });
    }
  };

  const genPct = quotaBytes > 0 ? ((quota?.byCategory.generated || 0) / quotaBytes) * 100 : 0;
  const editPct = quotaBytes > 0 ? ((quota?.byCategory.edited || 0) / quotaBytes) * 100 : 0;
  const upPct = quotaBytes > 0 ? ((quota?.byCategory.uploaded || 0) / quotaBytes) * 100 : 0;

  return (
    <div className="space-y-6">
      {/* Storage Quota Overview */}
      <section className="rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-bold flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-[#C87D55]" />
              <span>مساحة التخزين الشخصية (الحد الأقصى 1 جيجابايت لكل مستخدم)</span>
            </h2>
            <p className="text-xs text-[#68635B] dark:text-[#A19E95]">
              يتم حفظ جميع فيديوهاتك المنشأة والمعدلة والمرفوعة داخل مساحة خاصة معزولة لحسابك فقط مع تطبيق صارم لسقف 1.00 GB.
            </p>
          </div>
          <div className="text-left font-mono-num">
            <div className="text-xl font-black text-[#171614] dark:text-[#F5F2EB]">
              {formatBytes(usedBytes)} <span className="text-xs font-medium text-[#68635B] dark:text-[#A19E95]">/ 1.00 GB</span>
            </div>
            <div className="text-[11px] text-[#C87D55] font-bold">
              المتبقي: {formatBytes(remainingBytes)} · {percentUsed}%
            </div>
          </div>
        </div>

        <div className="h-3 rounded-full bg-black/[0.07] dark:bg-[#F5F2EB]/[0.07] overflow-hidden flex">
          {genPct > 0 && <div className="h-full bg-[#C87D55]" style={{ width: `${Math.min(100, genPct)}%` }} />}
          {editPct > 0 && <div className="h-full bg-[#8D6E63]" style={{ width: `${Math.min(100, editPct)}%` }} />}
          {upPct > 0 && <div className="h-full bg-[#5C6BC0]" style={{ width: `${Math.min(100, upPct)}%` }} />}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#68635B] dark:text-[#A19E95]">
          <div className="flex flex-wrap items-center gap-4">
            <span>مُنشأ: <strong className="font-mono-num text-[#C87D55]">{formatBytes(quota?.byCategory.generated || 0)}</strong></span>
            <span>مُعدّل: <strong className="font-mono-num text-[#171614] dark:text-[#F5F2EB]">{formatBytes(quota?.byCategory.edited || 0)}</strong></span>
            <span>مرفوع: <strong className="font-mono-num text-[#171614] dark:text-[#F5F2EB]">{formatBytes(quota?.byCategory.uploaded || 0)}</strong></span>
          </div>
          <div className="font-mono-num">
            {quota?.fileCount || 0} ملف محفوظ
          </div>
        </div>

        {isNearFull && (
          <div className="p-3 rounded-xl bg-amber-500/12 border border-amber-500/30 flex items-center gap-2 text-xs text-amber-700 dark:text-amber-300 font-semibold">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              {isFull
                ? 'امتلأت مساحتك بالكامل (1 GB). احذف فيديوهات قديمة لتتمكن من حفظ ملفات جديدة.'
                : 'اقتربت من الحد الأقصى (1 GB). فكر في حذف النسخ غير المستخدمة أو استبدال الفيديو عند التعديل.'}
            </span>
          </div>
        )}
      </section>

      {/* Drag & Drop Upload Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleUploadFile(e.dataTransfer.files?.[0] || null);
        }}
        className={`rounded-2xl border-2 border-dashed p-6 text-center transition ${
          isDragging
            ? 'border-[#C87D55] bg-[#C87D55]/8'
            : 'border-black/[0.12] dark:border-[#F5F2EB]/[0.12] bg-white dark:bg-[#16161A]'
        }`}
      >
        <div className="max-w-md mx-auto space-y-2.5">
          <Upload className="w-7 h-7 text-[#C87D55] mx-auto" />
          <div className="text-sm font-bold">اسحب وأفلت فيديو هنا أو اختر من جهازك</div>
          <div className="text-xs text-[#68635B] dark:text-[#A19E95]">
            MP4 · WebM · MOV · بحد أقصى 250 MB للملف الواحد ضمن سقف حسابك (1.00 GB)
          </div>
          {isUploading ? (
            <div className="space-y-1.5 pt-2">
              <div className="text-xs font-mono-num font-bold text-[#C87D55]">جاري الرفع... {uploadPct}%</div>
              <div className="h-2 rounded-full bg-black/[0.08] dark:bg-[#F5F2EB]/[0.08] overflow-hidden">
                <div className="h-full bg-[#C87D55] transition-all" style={{ width: `${uploadPct}%` }} />
              </div>
            </div>
          ) : (
            <label className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C87D55] hover:bg-[#D99B72] text-[#0E0E10] text-xs font-extrabold transition cursor-pointer mt-1 ${isFull ? 'opacity-50 pointer-events-none' : ''}`}>
              <Upload className="w-4 h-4" />
              <span>اختيار فيديو للرفع</span>
              <input
                type="file"
                accept="video/mp4,video/webm,video/quicktime,video/*"
                className="hidden"
                disabled={isFull}
                onChange={(e) => handleUploadFile(e.target.files?.[0] || null)}
              />
            </label>
          )}
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08]">
          {[
            { id: 'all', label: 'الكل' },
            { id: 'generated', label: 'مُنشأ بالذكاء' },
            { id: 'edited', label: 'مُعدّل' },
            { id: 'uploaded', label: 'مرفوع' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-[#C87D55] text-[#0E0E10]'
                  : 'text-[#68635B] dark:text-[#A19E95] hover:text-[#171614] dark:hover:text-[#F5F2EB]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#68635B] dark:text-[#A19E95] absolute right-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث في فيديوهاتك..."
              className="pr-9 pl-3 py-2 rounded-xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] text-xs focus:outline-none focus:border-[#C87D55] w-56"
            />
          </div>
          <button
            type="button"
            onClick={onRefresh}
            className="p-2 rounded-xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] hover:border-[#C87D55]"
            title="تحديث"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-[#C87D55]' : ''}`} />
          </button>
        </div>
      </div>

      {/* Assets Grid */}
      {isLoading && assets.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((k) => (
            <div key={k} className="h-64 rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] animate-pulse" />
          ))}
        </div>
      ) : filteredAssets.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] p-12 text-center space-y-2">
          <Film className="w-10 h-10 text-[#C87D55] mx-auto opacity-75" />
          <div className="text-sm font-bold">لا توجد فيديوهات مطابقة حالياً</div>
          <p className="text-xs text-[#68635B] dark:text-[#A19E95]">
            أنشئ أول فيديو من تبويب «منشئ الفيديو» أو ارفع فيديو من جهازك ليُحفظ هنا داخل مساحتك (1 GB).
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredAssets.map((asset) => (
            <article
              key={asset.id}
              className="rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] overflow-hidden flex flex-col"
            >
              {/* Thumbnail */}
              <button
                type="button"
                onClick={() => setPreviewAsset(asset)}
                className="relative aspect-video bg-[#0E0E10] w-full overflow-hidden group text-left"
              >
                {asset.thumbnailDataUrl ? (
                  <img
                    src={asset.thumbnailDataUrl}
                    alt={asset.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#16161A] to-[#261B15]">
                    <Film className="w-10 h-10 text-[#C87D55]/70" />
                  </div>
                )}
                <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                  <div className="w-11 h-11 rounded-full bg-[#C87D55] text-[#0E0E10] flex items-center justify-center shadow-lg">
                    <Play className="w-5 h-5 mr-[-2px]" />
                  </div>
                </div>
                <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/75 text-[#F5F2EB] text-[10px] font-mono-num">
                  {formatDuration(asset.durationSec)}
                </span>
              </button>

              {/* Details */}
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  {editingId === asset.id ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={editingTitle}
                        onChange={(e) => setEditingTitle(e.target.value)}
                        className="flex-1 px-2.5 py-1 rounded-lg bg-[#FAF8F4] dark:bg-[#0E0E10] border border-[#C87D55] text-xs font-bold focus:outline-none"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => handleRenameSave(asset.id)}
                        className="p-1.5 rounded-lg bg-[#C87D55] text-[#0E0E10]"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/5"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold leading-snug line-clamp-1">{asset.title}</h3>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(asset.id);
                          setEditingTitle(asset.title);
                        }}
                        className="text-[#68635B] dark:text-[#A19E95] hover:text-[#C87D55] shrink-0"
                        title="إعادة تسمية"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  <div className="text-[11px] text-[#68635B] dark:text-[#A19E95] font-mono-num flex flex-wrap items-center gap-x-1.5">
                    <span>{getCategoryLabel(asset.category)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatBytes(asset.sizeBytes)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{asset.aspectRatio}</span>
                  </div>
                </div>

                {/* Actions */}
                {confirmDeleteId === asset.id ? (
                  <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-red-500/10 border border-red-500/25">
                    <span className="text-[11px] font-bold text-red-600 dark:text-red-300">تأكيد الحذف؟</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleDelete(asset.id)}
                        className="px-2.5 py-1 rounded-lg bg-red-500 text-white text-[11px] font-bold"
                      >
                        حذف
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1 rounded-lg text-[11px]"
                      >
                        إلغاء
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-black/[0.06] dark:border-[#F5F2EB]/[0.06]">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onOpenInEditor(asset)}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FAF8F4] dark:bg-[#0E0E10] hover:border-[#C87D55] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] text-[11px] font-bold transition"
                      >
                        <Scissors className="w-3.5 h-3.5 text-[#C87D55]" />
                        <span>تعديل</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onUseInPost(asset)}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FAF8F4] dark:bg-[#0E0E10] hover:border-[#C87D55] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] text-[11px] font-bold transition"
                      >
                        <Send className="w-3.5 h-3.5 text-[#C87D55]" />
                        <span>منشور</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <a
                        href={asset.downloadUrl}
                        download
                        className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 text-[#68635B] dark:text-[#A19E95] hover:text-[#C87D55]"
                        title="تحميل"
                      >
                        <Download className="w-4 h-4" />
                      </a>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(asset.id)}
                        className="p-1.5 rounded-lg hover:bg-red-500/10 text-[#68635B] dark:text-[#A19E95] hover:text-red-500"
                        title="حذف وإفراغ المساحة"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Video Preview Modal */}
      {previewAsset && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewAsset(null)}
        >
          <div
            className="max-w-3xl w-full rounded-2xl bg-[#16161A] border border-[#F5F2EB]/[0.1] overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#F5F2EB]/[0.08]">
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#F5F2EB] truncate">{previewAsset.title}</div>
                <div className="text-[11px] font-mono-num text-[#A19E95]">
                  {getCategoryLabel(previewAsset.category)} · {formatBytes(previewAsset.sizeBytes)} · {previewAsset.aspectRatio}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewAsset(null)}
                className="p-2 rounded-xl hover:bg-white/10 text-[#F5F2EB]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-black flex items-center justify-center max-h-[65vh]">
              <video
                src={previewAsset.streamUrl}
                controls
                autoPlay
                className="max-h-[65vh] w-full object-contain"
              />
            </div>
            <div className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#F5F2EB]/[0.08]">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = previewAsset;
                    setPreviewAsset(null);
                    onOpenInEditor(target);
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#C87D55] text-[#0E0E10] text-xs font-extrabold"
                >
                  <Scissors className="w-3.5 h-3.5" />
                  <span>فتح في محرر الفيديو</span>
                </button>
                <a
                  href={previewAsset.downloadUrl}
                  download
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0E0E10] border border-[#F5F2EB]/[0.12] text-[#F5F2EB] text-xs font-bold"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>تحميل</span>
                </a>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(previewAsset.id)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-red-400 hover:bg-red-500/10 text-xs font-bold"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>حذف</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
