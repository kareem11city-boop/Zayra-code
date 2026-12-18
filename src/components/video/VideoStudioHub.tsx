import React, { useCallback, useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { MediaAsset, StorageQuota } from '../../types';
import { formatBytes, ONE_GB_BYTES } from '../../lib/videoRenderer';
import { AIVideoCreator } from './AIVideoCreator';
import { AIVideoEditor } from './AIVideoEditor';
import { MediaVaultView } from './MediaVaultView';
import { Clapperboard, Scissors, HardDrive } from 'lucide-react';

export const VideoStudioHub: React.FC = () => {
  const { user, openCreatePostModal, addToast } = useApp();

  const [activeTab, setActiveTab] = useState<'creator' | 'editor' | 'vault'>('creator');
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [quota, setQuota] = useState<StorageQuota | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [editorAsset, setEditorAsset] = useState<MediaAsset | null>(null);

  const fetchVault = useCallback(async () => {
    if (!user?.id) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch('/api/media/assets', {
        headers: { 'x-user-uid': user.id },
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'تعذر تحميل مساحة التخزين.');
      }
      setAssets(Array.isArray(data.assets) ? data.assets : []);
      if (data.quota) setQuota(data.quota);
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'تعذر تحميل الفيديوهات',
        message: err?.message,
      });
    } finally {
      setIsLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchVault();
  }, [fetchVault]);

  const handleAssetSaved = (saved: MediaAsset, nextQuota: StorageQuota) => {
    setAssets((prev) => {
      const idx = prev.findIndex((a) => a.id === saved.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = saved;
        return copy;
      }
      return [saved, ...prev];
    });
    setQuota(nextQuota);
  };

  const handleAssetUpdated = (updated: MediaAsset) => {
    setAssets((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
  };

  const handleAssetDeleted = (assetId: number, nextQuota: StorageQuota) => {
    setAssets((prev) => prev.filter((a) => a.id !== assetId));
    if (editorAsset?.id === assetId) setEditorAsset(null);
    setQuota(nextQuota);
  };

  const handleOpenInEditor = (asset: MediaAsset) => {
    setEditorAsset(asset);
    setActiveTab('editor');
  };

  const handleUseInPost = (asset: MediaAsset, _caption?: string) => {
    openCreatePostModal({
      format: asset.aspectRatio === '9:16' ? 'instagram_reel' : 'instagram_post',
    });
    addToast({
      type: 'info',
      title: 'جاهز للنشر',
      message: `تم فتح نافذة المنشور لفيديو «${asset.title}». يمكنك تحميله من مساحتك أو ربطه مباشرة.`,
    });
  };

  const usedBytes = quota?.usedBytes || 0;
  const quotaBytes = quota?.quotaBytes || ONE_GB_BYTES;
  const pct = quota?.percentUsed ?? Math.min(100, Math.round((usedBytes / quotaBytes) * 100));

  return (
    <div className="space-y-6">
      {/* Header + Compact 1 GB Storage Strip */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#171614] dark:text-[#F5F2EB]">
            استوديو الفيديو الذكي ومساحة التخزين
          </h1>
          <p className="text-xs sm:text-sm text-[#68635B] dark:text-[#A19E95]">
            أنشئ الفيديوهات التسويقية، حرّر مقاطعك بمساعدة الذكاء الاصطناعي، واحفظها داخل مساحتك الخاصة بحد أقصى 1 جيجابايت.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('vault')}
          className="w-full lg:w-80 text-right rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] hover:border-[#C87D55]/50 px-4 py-3 space-y-2 transition shrink-0"
        >
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold flex items-center gap-1.5">
              <HardDrive className="w-3.5 h-3.5 text-[#C87D55]" />
              <span>مساحتك السحابية</span>
            </span>
            <span className="font-mono-num text-[11px] font-bold text-[#C87D55]">
              {formatBytes(usedBytes)} / 1.00 GB
            </span>
          </div>
          <div className="h-2 rounded-full bg-black/[0.07] dark:bg-[#F5F2EB]/[0.07] overflow-hidden">
            <div
              className={`h-full transition-all ${pct >= 90 ? 'bg-red-500' : pct >= 75 ? 'bg-amber-500' : 'bg-[#C87D55]'}`}
              style={{ width: `${Math.min(100, pct)}%` }}
            />
          </div>
          <div className="text-[11px] font-mono-num text-[#68635B] dark:text-[#A19E95] flex justify-between">
            <span>{quota?.fileCount || 0} فيديو محفوظ</span>
            <span>المتبقي {formatBytes(quota?.remainingBytes ?? quotaBytes)}</span>
          </div>
        </button>
      </div>

      {/* Mode Switcher Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] w-fit">
        {[
          { id: 'creator', label: 'منشئ الفيديو بالذكاء الاصطناعي', icon: <Clapperboard className="w-4 h-4" /> },
          { id: 'editor', label: 'محرر الفيديو بالذكاء الاصطناعي', icon: <Scissors className="w-4 h-4" /> },
          { id: 'vault', label: `مساحة التخزين (${formatBytes(usedBytes)})`, icon: <HardDrive className="w-4 h-4" /> },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-[#C87D55] text-[#0E0E10]'
                : 'text-[#68635B] dark:text-[#A19E95] hover:text-[#171614] dark:hover:text-[#F5F2EB]'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Active Workspace Tab */}
      {activeTab === 'creator' && (
        <AIVideoCreator
          quota={quota}
          onAssetSaved={handleAssetSaved}
          onOpenInEditor={handleOpenInEditor}
          onUseInPost={handleUseInPost}
        />
      )}

      {activeTab === 'editor' && (
        <AIVideoEditor
          assets={assets}
          initialAsset={editorAsset}
          quota={quota}
          onAssetSaved={handleAssetSaved}
        />
      )}

      {activeTab === 'vault' && (
        <MediaVaultView
          assets={assets}
          quota={quota}
          isLoading={isLoading}
          onRefresh={fetchVault}
          onAssetSaved={handleAssetSaved}
          onAssetUpdated={handleAssetUpdated}
          onAssetDeleted={handleAssetDeleted}
          onOpenInEditor={handleOpenInEditor}
          onUseInPost={handleUseInPost}
        />
      )}
    </div>
  );
};
