import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../lib/i18n';
import {
  MediaAsset,
  StorageQuota,
  VideoAspectRatio,
  VideoColorPreset,
  VideoEditPlan,
  VideoSubtitle,
} from '../../types';
import {
  buildCanvasFilter,
  captureVideoFrame,
  COLOR_PRESET_META,
  formatBytes,
  formatDuration,
  renderEditedVideo,
  uploadVideoToVault,
} from '../../lib/videoRenderer';
import {
  Scissors,
  Wand2,
  Play,
  Pause,
  Upload,
  Plus,
  Trash2,
  Save,
  RefreshCw,
  Volume2,
  VolumeX,
  RotateCcw,
  FolderOpen,
  CheckCircle2,
  Palette,
  Type as TypeIcon,
  Sliders,
} from 'lucide-react';

interface AIVideoEditorProps {
  assets: MediaAsset[];
  initialAsset: MediaAsset | null;
  quota: StorageQuota | null;
  onAssetSaved: (asset: MediaAsset, quota: StorageQuota) => void;
}

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 2] as const;
const ASPECT_OPTIONS: Array<{ id: VideoAspectRatio; label: string; frameClass: string }> = [
  { id: '9:16', label: '9:16 ريلز', frameClass: 'aspect-[9/16] max-h-[420px]' },
  { id: '4:5', label: '4:5 منشور', frameClass: 'aspect-[4/5] max-h-[400px]' },
  { id: '1:1', label: '1:1 مربع', frameClass: 'aspect-square max-h-[380px]' },
  { id: '16:9', label: '16:9 عرضي', frameClass: 'aspect-video w-full max-h-[360px]' },
];

export const AIVideoEditor: React.FC<AIVideoEditorProps> = ({
  assets,
  initialAsset,
  quota,
  onAssetSaved,
}) => {
  const { user, activeBrand, addToast } = useApp();
  const { language } = useI18n();
  const isArabic = language === 'ar';

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const localObjectUrlRef = useRef<string | null>(null);

  const [selectedAsset, setSelectedAsset] = useState<MediaAsset | null>(initialAsset);
  const [sourceUrl, setSourceUrl] = useState<string>(initialAsset?.streamUrl || '');
  const [exportTitle, setExportTitle] = useState<string>(
    initialAsset ? `${initialAsset.title} — نسخة معدلة` : 'فيديو معدل'
  );
  const [videoDuration, setVideoDuration] = useState<number>(initialAsset?.durationSec || 0);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  // Editing controls
  const [editorTab, setEditorTab] = useState<'ai' | 'trim' | 'color' | 'text'>('ai');
  const [trimStart, setTrimStart] = useState<number>(0);
  const [trimEnd, setTrimEnd] = useState<number>(initialAsset?.durationSec || 0);
  const [speed, setSpeed] = useState<number>(1);
  const [aspectRatio, setAspectRatio] = useState<VideoAspectRatio>(
    (['9:16', '16:9', '1:1', '4:5'].includes(String(initialAsset?.aspectRatio))
      ? initialAsset?.aspectRatio
      : '9:16') as VideoAspectRatio
  );
  const [colorPreset, setColorPreset] = useState<VideoColorPreset>('none');
  const [brightness, setBrightness] = useState<number>(100);
  const [contrast, setContrast] = useState<number>(100);
  const [saturation, setSaturation] = useState<number>(100);
  const [muted, setMuted] = useState<boolean>(false);
  const [volume, setVolume] = useState<number>(1);
  const [subtitles, setSubtitles] = useState<VideoSubtitle[]>([]);
  const [subtitlePosition, setSubtitlePosition] = useState<'top' | 'center' | 'bottom'>('bottom');
  const [watermarkText, setWatermarkText] = useState<string>(activeBrand?.name || '');

  // AI Smart Edit Assistant
  const [aiGoal, setAiGoal] = useState<string>('');
  const [includeFrame, setIncludeFrame] = useState<boolean>(true);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [aiPlan, setAiPlan] = useState<VideoEditPlan | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  // Export State
  const [replaceOriginal, setReplaceOriginal] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportStage, setExportStage] = useState<'idle' | 'rendering' | 'uploading'>('idle');
  const [exportPct, setExportPct] = useState<number>(0);
  const [lastSaved, setLastSaved] = useState<MediaAsset | null>(null);

  // Sync incoming initialAsset when opened from Vault or Creator
  useEffect(() => {
    if (initialAsset) {
      loadVaultAsset(initialAsset);
    }
  }, [initialAsset?.id]);

  useEffect(() => {
    return () => {
      if (localObjectUrlRef.current) URL.revokeObjectURL(localObjectUrlRef.current);
    };
  }, []);

  const loadVaultAsset = (asset: MediaAsset) => {
    if (localObjectUrlRef.current) {
      URL.revokeObjectURL(localObjectUrlRef.current);
      localObjectUrlRef.current = null;
    }
    setSelectedAsset(asset);
    setSourceUrl(asset.streamUrl);
    setExportTitle(`${asset.title} — نسخة معدلة`);
    setVideoDuration(asset.durationSec || 0);
    setTrimStart(0);
    setTrimEnd(asset.durationSec || 0);
    setCurrentTime(0);
    setIsPlaying(false);
    setReplaceOriginal(false);
    setLastSaved(null);
    setAiPlan(null);
    if (['9:16', '16:9', '1:1', '4:5'].includes(String(asset.aspectRatio))) {
      setAspectRatio(asset.aspectRatio as VideoAspectRatio);
    }
  };

  const handleLocalFilePick = (file: File | null) => {
    if (!file) return;
    if (localObjectUrlRef.current) URL.revokeObjectURL(localObjectUrlRef.current);
    const url = URL.createObjectURL(file);
    localObjectUrlRef.current = url;
    setSelectedAsset(null);
    setSourceUrl(url);
    setExportTitle(file.name.replace(/\.[^/.]+$/, '') || 'فيديو معدل');
    setTrimStart(0);
    setTrimEnd(0);
    setCurrentTime(0);
    setIsPlaying(false);
    setReplaceOriginal(false);
    setLastSaved(null);
    setAiPlan(null);
  };

  const handleVideoLoaded = () => {
    const v = videoRef.current;
    if (!v || !Number.isFinite(v.duration)) return;
    setVideoDuration(v.duration);
    setTrimStart(0);
    setTrimEnd(v.duration);
  };

  const handleTimeUpdate = () => {
    const v = videoRef.current;
    if (!v) return;
    setCurrentTime(v.currentTime);
    if (trimEnd > trimStart && v.currentTime >= trimEnd) {
      v.pause();
      v.currentTime = trimStart;
      setIsPlaying(false);
    }
  };

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.playbackRate = speed;
    v.muted = muted;
    v.volume = muted ? 0 : volume;
  }, [speed, muted, volume]);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v || !sourceUrl) return;
    if (v.paused) {
      if (v.currentTime < trimStart || v.currentTime >= trimEnd) {
        v.currentTime = trimStart;
      }
      v.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      v.pause();
      setIsPlaying(false);
    }
  };

  const resetAdjustments = () => {
    setColorPreset('none');
    setBrightness(100);
    setContrast(100);
    setSaturation(100);
    setSpeed(1);
    if (videoDuration > 0) {
      setTrimStart(0);
      setTrimEnd(videoDuration);
    }
  };

  const activeSubtitle = useMemo(() => {
    return subtitles.find((s) => currentTime >= s.startSec && currentTime <= s.endSec) || null;
  }, [subtitles, currentTime]);

  const liveFilter = useMemo(
    () => buildCanvasFilter(colorPreset, brightness, contrast, saturation),
    [colorPreset, brightness, contrast, saturation]
  );

  const handleRunAiEditor = async () => {
    if (!sourceUrl) {
      setAiError('اختر فيديو من مساحتك أو ارفع ملف فيديو أولاً.');
      return;
    }
    if (!aiGoal.trim()) {
      setAiError('اكتب التعديل الذي تريده (مثلاً: اجعله ريلز سريع فاخر مع ترجمة جذابة).');
      return;
    }
    setIsAnalyzing(true);
    setAiError(null);
    try {
      let frameBase64: string | undefined;
      if (includeFrame && videoRef.current) {
        const snap = captureVideoFrame(videoRef.current, 512);
        if (snap) frameBase64 = snap;
      }

      const res = await fetch('/api/ai/video-edit-plan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(user?.id ? { 'x-user-uid': user.id } : {}),
        },
        body: JSON.stringify({
          goal: aiGoal.trim(),
          durationSec: videoDuration || 15,
          currentAspectRatio: aspectRatio,
          videoTitle: exportTitle,
          frameBase64,
          lang: language,
          userUid: user?.id,
          brandContext: {
            name: activeBrand?.name,
            businessType: activeBrand?.businessType,
            industry: activeBrand?.industry,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.plan) {
        throw new Error(data.error || 'تعذر الحصول على اقتراح التعديلات.');
      }
      setAiPlan(data.plan);
      addToast({
        type: 'success',
        title: 'تم تحليل الفيديو وإعداد خطة المونتاج',
        message: 'اضغط "تطبيق التعديلات فوراً" لمعاينة النتيجة مباشرة.',
      });
    } catch (err: any) {
      setAiError(err?.message || 'حدث خطأ أثناء تحليل الفيديو.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const applyAiPlan = () => {
    if (!aiPlan) return;
    const dur = Math.max(1, videoDuration || 15);
    const sRatio = Math.max(0, Math.min(0.8, aiPlan.recommendedTrim?.startRatio ?? 0));
    const eRatio = Math.max(sRatio + 0.15, Math.min(1, aiPlan.recommendedTrim?.endRatio ?? 1));
    setTrimStart(Number((sRatio * dur).toFixed(1)));
    setTrimEnd(Number((eRatio * dur).toFixed(1)));
    if (SPEED_OPTIONS.includes(aiPlan.recommendedSpeed as any)) {
      setSpeed(aiPlan.recommendedSpeed);
    }
    if (['9:16', '16:9', '1:1', '4:5'].includes(aiPlan.recommendedAspectRatio)) {
      setAspectRatio(aiPlan.recommendedAspectRatio);
    }
    if (aiPlan.colorPreset && COLOR_PRESET_META[aiPlan.colorPreset]) {
      setColorPreset(aiPlan.colorPreset);
    }
    if (aiPlan.adjustments) {
      setBrightness(Math.max(60, Math.min(140, Math.round(aiPlan.adjustments.brightness || 100))));
      setContrast(Math.max(60, Math.min(150, Math.round(aiPlan.adjustments.contrast || 100))));
      setSaturation(Math.max(0, Math.min(160, Math.round(aiPlan.adjustments.saturation || 100))));
    }
    if (Array.isArray(aiPlan.subtitles)) {
      setSubtitles(
        aiPlan.subtitles.map((sub, i) => ({
          id: `ai_sub_${Date.now()}_${i}`,
          startSec: Number((Math.max(0, Math.min(1, sub.startRatio)) * dur).toFixed(1)),
          endSec: Number((Math.max(0, Math.min(1, sub.endRatio)) * dur).toFixed(1)),
          text: sub.text || '',
        }))
      );
    }
    if (aiPlan.watermarkText) setWatermarkText(aiPlan.watermarkText);

    if (videoRef.current) {
      videoRef.current.currentTime = sRatio * dur;
    }

    addToast({
      type: 'success',
      title: 'تم تطبيق التعديلات الذكية',
      message: 'يمكنك تشغيل المعاينة الآن ثم تصدير وحفظ النسخة النهائية.',
    });
  };

  const addSubtitleRow = () => {
    const start = Math.max(0, Number(currentTime.toFixed(1)));
    const end = Math.min(videoDuration || start + 3, start + 3);
    setSubtitles((prev) => [
      ...prev,
      { id: `sub_${Date.now()}`, startSec: start, endSec: Number(end.toFixed(1)), text: 'نص يظهر على الفيديو' },
    ]);
  };

  const handleExportAndSave = async () => {
    if (!user?.id) {
      addToast({ type: 'error', title: 'يرجى تسجيل الدخول أولاً.' });
      return;
    }
    if (!sourceUrl) {
      addToast({ type: 'error', title: 'اختر أو ارفع فيديو للتصدير.' });
      return;
    }
    if (quota && !replaceOriginal && quota.remainingBytes < 512 * 1024) {
      addToast({
        type: 'error',
        title: 'مساحة التخزين ممتلئة (1 جيجابايت)',
        message: 'فعّل خيار "استبدال الملف الأصلي" أو احذف بعض الفيديوهات لإفراغ مساحة.',
      });
      return;
    }

    setIsPlaying(false);
    videoRef.current?.pause();
    setIsExporting(true);
    setExportStage('rendering');
    setExportPct(0);

    try {
      const result = await renderEditedVideo({
        sourceUrl,
        trimStartSec: trimStart,
        trimEndSec: trimEnd > trimStart ? trimEnd : videoDuration,
        speed,
        aspectRatio,
        colorPreset,
        brightness,
        contrast,
        saturation,
        muted,
        volume,
        subtitles,
        subtitlePosition,
        watermarkText,
        isArabic,
        onProgress: (pct) => setExportPct(pct),
      });

      setExportStage('uploading');
      setExportPct(0);
      const safeName = (exportTitle || 'edited_video').replace(/[^\w\u0600-\u06FF-]+/g, '_').slice(0, 60);

      const { asset, quota: updatedQuota } = await uploadVideoToVault({
        userUid: user.id,
        blob: result.blob,
        title: exportTitle.trim() || 'فيديو معدل',
        fileName: `${safeName}.${result.extension}`,
        mimeType: result.mimeType,
        category: 'edited',
        aspectRatio,
        durationSec: result.durationSec,
        width: result.width,
        height: result.height,
        thumbnailDataUrl: result.thumbnailDataUrl,
        aiPrompt: aiGoal.trim() || aiPlan?.summary,
        editConfigJson: JSON.stringify({
          trimStart,
          trimEnd,
          speed,
          aspectRatio,
          colorPreset,
          brightness,
          contrast,
          saturation,
          subtitles,
          subtitlePosition,
          watermarkText,
        }),
        parentAssetId: selectedAsset?.id,
        replaceAssetId: replaceOriginal && selectedAsset ? selectedAsset.id : undefined,
        onProgress: (pct) => setExportPct(pct),
      });

      setLastSaved(asset);
      onAssetSaved(asset, updatedQuota);

      addToast({
        type: 'success',
        title: replaceOriginal ? 'تم تحديث الفيديو واستبداله' : 'تم حفظ النسخة المعدلة في مساحتك',
        message: `الحجم: ${formatBytes(asset.sizeBytes)} · المتاح: ${formatBytes(updatedQuota.remainingBytes)}`,
      });
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'تعذر تصدير الفيديو المعدل',
        message: err?.message || 'حاول مرة أخرى.',
      });
    } finally {
      setIsExporting(false);
      setExportStage('idle');
    }
  };

  const activeFrameClass = ASPECT_OPTIONS.find((a) => a.id === aspectRatio)?.frameClass || 'aspect-[9/16] max-h-[420px]';
  const presetOverlay = COLOR_PRESET_META[colorPreset];

  return (
    <div className="space-y-5">
      {/* Source Picker Strip */}
      <div className="rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <label className="cursor-pointer flex items-center gap-2 px-4 py-2 rounded-xl bg-[#C87D55] hover:bg-[#D99B72] text-[#0E0E10] text-xs font-extrabold transition whitespace-nowrap">
            <Upload className="w-4 h-4" />
            <span>رفع فيديو من الجهاز</span>
            <input
              type="file"
              accept="video/mp4,video/webm,video/quicktime,video/*"
              className="hidden"
              onChange={(e) => handleLocalFilePick(e.target.files?.[0] || null)}
            />
          </label>

          {assets.length > 0 && (
            <div className="flex items-center gap-2">
              <FolderOpen className="w-4 h-4 text-[#C87D55] shrink-0" />
              <select
                value={selectedAsset?.id || ''}
                onChange={(e) => {
                  const found = assets.find((a) => a.id === Number(e.target.value));
                  if (found) loadVaultAsset(found);
                }}
                className="px-3 py-2 rounded-xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] text-xs font-semibold max-w-[240px] focus:outline-none focus:border-[#C87D55]"
              >
                <option value="">اختر فيديو من مساحتك...</option>
                {assets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.title} ({formatBytes(a.sizeBytes)})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={resetAdjustments}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] hover:border-[#C87D55]/50 text-xs font-semibold transition"
        >
          <RotateCcw className="w-3.5 h-3.5 text-[#C87D55]" />
          <span>إعادة الضبط</span>
        </button>
      </div>

      {/* Main Editor Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Preview Stage */}
        <div className="xl:col-span-7 space-y-4">
          <div className="rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] p-5 space-y-4">
            <div className="min-h-[340px] rounded-xl bg-[#0E0E10] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] flex items-center justify-center p-4 overflow-hidden">
              {sourceUrl ? (
                <div className={`relative overflow-hidden rounded-lg bg-black shadow-2xl ${activeFrameClass}`}>
                  <video
                    ref={videoRef}
                    src={sourceUrl}
                    crossOrigin="anonymous"
                    playsInline
                    onLoadedMetadata={handleVideoLoaded}
                    onTimeUpdate={handleTimeUpdate}
                    onEnded={() => setIsPlaying(false)}
                    className="w-full h-full object-cover"
                    style={{ filter: liveFilter || undefined }}
                  />

                  {presetOverlay && presetOverlay.tintAlpha > 0 && (
                    <div
                      className="absolute inset-0 pointer-events-none"
                      style={{ backgroundColor: presetOverlay.tint, opacity: presetOverlay.tintAlpha }}
                    />
                  )}

                  {watermarkText.trim() && (
                    <div className="absolute top-4 left-0 right-0 text-center pointer-events-none px-4">
                      <span className="text-xs font-bold text-[#F5F2EB]/85 drop-shadow">
                        {watermarkText}
                      </span>
                    </div>
                  )}

                  {activeSubtitle && activeSubtitle.text.trim() && (
                    <div
                      className={`absolute left-3 right-3 flex justify-center pointer-events-none ${
                        subtitlePosition === 'top'
                          ? 'top-11'
                          : subtitlePosition === 'center'
                          ? 'top-1/2 -translate-y-1/2'
                          : 'bottom-6'
                      }`}
                    >
                      <div className="px-3.5 py-2 rounded-xl bg-[#0E0E10]/75 text-[#F5F2EB] text-xs sm:text-sm font-extrabold text-center max-w-[90%] leading-snug">
                        {activeSubtitle.text}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center space-y-3 py-12 px-4 max-w-sm">
                  <Scissors className="w-10 h-10 text-[#C87D55] mx-auto opacity-80" />
                  <div className="text-sm font-bold text-[#F5F2EB]">اختر فيديو للبدء في التحرير</div>
                  <p className="text-xs text-[#A19E95] leading-relaxed">
                    ارفع فيديو من جهازك أو اختر أي فيديو محفوظ في مساحتك السحابية (1 جيجابايت) لتطبيق القص، الألوان، الترجمة، واقتراحات الذكاء الاصطناعي.
                  </p>
                </div>
              )}
            </div>

            {/* Transport & Trim Timeline */}
            {sourceUrl && (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={togglePlay}
                    className="p-2.5 rounded-xl bg-[#C87D55] hover:bg-[#D99B72] text-[#0E0E10] transition shrink-0"
                  >
                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0.1, videoDuration)}
                    step={0.1}
                    value={currentTime}
                    onChange={(e) => {
                      const t = Number(e.target.value);
                      setCurrentTime(t);
                      if (videoRef.current) videoRef.current.currentTime = t;
                    }}
                    className="flex-1 accent-[#C87D55]"
                  />
                  <span className="text-[11px] font-mono-num text-[#68635B] dark:text-[#A19E95] shrink-0">
                    {formatDuration(currentTime)} / {formatDuration(videoDuration)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setMuted((m) => !m)}
                    className="p-2 rounded-xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08]"
                  >
                    {muted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-[#C87D55]" />}
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-num text-[#68635B] dark:text-[#A19E95]">
                  <span>بداية القص: {formatDuration(trimStart)} · نهاية القص: {formatDuration(trimEnd || videoDuration)}</span>
                  <span>المخرج النهائي: {formatDuration(Math.max(0, (trimEnd - trimStart) / speed))} · {speed}x</span>
                </div>
              </div>
            )}
          </div>

          {/* Export Bar */}
          <div className="rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
              <input
                type="text"
                value={exportTitle}
                onChange={(e) => setExportTitle(e.target.value)}
                placeholder="اسم النسخة المعدلة"
                className="px-3 py-2 rounded-xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] text-xs font-semibold focus:outline-none focus:border-[#C87D55]"
              />
              {selectedAsset && (
                <label className="flex items-center gap-2 text-xs text-[#68635B] dark:text-[#A19E95] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={replaceOriginal}
                    onChange={(e) => setReplaceOriginal(e.target.checked)}
                    className="accent-[#C87D55]"
                  />
                  <span>استبدال الملف الأصلي لتوفير المساحة</span>
                </label>
              )}
            </div>

            {isExporting && (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#C87D55]">
                    {exportStage === 'rendering' ? 'جاري معالجة وتصدير التعديلات...' : 'جاري الحفظ في مساحتك...'}
                  </span>
                  <span className="font-mono-num font-bold">{exportPct}%</span>
                </div>
                <div className="h-2 rounded-full bg-black/[0.08] dark:bg-[#F5F2EB]/[0.08] overflow-hidden">
                  <div className="h-full bg-[#C87D55] transition-all" style={{ width: `${exportPct}%` }} />
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleExportAndSave}
              disabled={!sourceUrl || isExporting}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#C87D55] hover:bg-[#D99B72] text-[#0E0E10] text-xs font-extrabold transition disabled:opacity-50"
            >
              {isExporting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>{isExporting ? 'جاري التصدير...' : 'تصدير وحفظ الفيديو المعدل في مساحتي'}</span>
            </button>

            {lastSaved && (
              <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-300 font-semibold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>تم الحفظ بنجاح ({formatBytes(lastSaved.sizeBytes)})</span>
              </div>
            )}
          </div>
        </div>

        {/* Right Inspector Panel */}
        <div className="xl:col-span-5 rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] overflow-hidden">
          <div className="grid grid-cols-4 border-b border-black/[0.07] dark:border-[#F5F2EB]/[0.07] bg-[#FAF8F4] dark:bg-[#0E0E10]/60">
            {[
              { id: 'ai', label: 'الذكاء', icon: <Wand2 className="w-3.5 h-3.5" /> },
              { id: 'trim', label: 'القص', icon: <Sliders className="w-3.5 h-3.5" /> },
              { id: 'color', label: 'الألوان', icon: <Palette className="w-3.5 h-3.5" /> },
              { id: 'text', label: 'النصوص', icon: <TypeIcon className="w-3.5 h-3.5" /> },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setEditorTab(tab.id as any)}
                className={`flex items-center justify-center gap-1.5 py-3 text-xs font-bold border-b-2 transition whitespace-nowrap ${
                  editorTab === tab.id
                    ? 'border-[#C87D55] text-[#C87D55] bg-white dark:bg-[#16161A]'
                    : 'border-transparent text-[#68635B] dark:text-[#A19E95] hover:text-[#171614] dark:hover:text-[#F5F2EB]'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          <div className="p-5 space-y-4">
            {editorTab === 'ai' && (
              <div className="space-y-4">
                <div className="space-y-1">
                  <h3 className="text-sm font-bold">مساعد المونتاج بالذكاء الاصطناعي</h3>
                  <p className="text-xs text-[#68635B] dark:text-[#A19E95]">
                    صِف الأسلوب المطلوب وسيرحل الذكاء الاصطناعي لقطة من الفيديو ويقترح القص، السرعة، الألوان، والترجمة الزمنية بضغطة واحدة.
                  </p>
                </div>

                <textarea
                  value={aiGoal}
                  onChange={(e) => setAiGoal(e.target.value)}
                  rows={3}
                  placeholder="مثال: اجعل الفيديو بإيقاع سريع مناسب لـ Reels بألوان نحاسية دافئة وأضف ترجمة جذابة تشجع على التواصل..."
                  className="w-full px-3 py-2.5 rounded-xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] text-xs focus:outline-none focus:border-[#C87D55] resize-none"
                />

                <label className="flex items-center gap-2 text-xs text-[#68635B] dark:text-[#A19E95] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeFrame}
                    onChange={(e) => setIncludeFrame(e.target.checked)}
                    className="accent-[#C87D55]"
                  />
                  <span>إرسال اللقطة الحالية للذكاء الاصطناعي لضبط الألوان بدقة</span>
                </label>

                {aiError && (
                  <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-600 dark:text-red-300">
                    {aiError}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleRunAiEditor}
                  disabled={isAnalyzing || !sourceUrl}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#C87D55] hover:bg-[#D99B72] text-[#0E0E10] text-xs font-extrabold transition disabled:opacity-50"
                >
                  {isAnalyzing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                  <span>{isAnalyzing ? 'جاري تحليل الفيديو...' : 'تحليل واقتراح تعديلات ذكية'}</span>
                </button>

                {aiPlan && (
                  <div className="p-4 rounded-xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-[#C87D55]/30 space-y-3">
                    <div className="text-xs font-bold text-[#C87D55]">خطة التعديل المقترحة</div>
                    <p className="text-xs leading-relaxed">{aiPlan.summary}</p>
                    <div className="text-[11px] text-[#68635B] dark:text-[#A19E95] font-mono-num">
                      السرعة: {aiPlan.recommendedSpeed}x · المقاس: {aiPlan.recommendedAspectRatio} · الترجمة: {aiPlan.subtitles?.length || 0} نصوص
                    </div>
                    <button
                      type="button"
                      onClick={applyAiPlan}
                      className="w-full py-2 rounded-xl bg-[#171614] dark:bg-[#F5F2EB] text-[#FAF8F4] dark:text-[#0E0E10] text-xs font-extrabold transition hover:opacity-90"
                    >
                      تطبيق التعديلات فوراً على المحرر
                    </button>
                  </div>
                )}
              </div>
            )}

            {editorTab === 'trim' && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="text-xs font-bold">نقطة البداية: <span className="font-mono-num text-[#C87D55]">{formatDuration(trimStart)}</span></div>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0.5, trimEnd - 0.5)}
                    step={0.1}
                    value={trimStart}
                    onChange={(e) => setTrimStart(Number(e.target.value))}
                    className="w-full accent-[#C87D55]"
                  />
                </div>
                <div className="space-y-2">
                  <div className="text-xs font-bold">نقطة النهاية: <span className="font-mono-num text-[#C87D55]">{formatDuration(trimEnd || videoDuration)}</span></div>
                  <input
                    type="range"
                    min={Math.min(videoDuration, trimStart + 0.5)}
                    max={Math.max(0.5, videoDuration)}
                    step={0.1}
                    value={trimEnd || videoDuration}
                    onChange={(e) => setTrimEnd(Number(e.target.value))}
                    className="w-full accent-[#C87D55]"
                  />
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-bold">مقاس التصدير</div>
                  <div className="grid grid-cols-2 gap-2">
                    {ASPECT_OPTIONS.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => setAspectRatio(a.id)}
                        className={`px-3 py-2 rounded-xl border text-xs font-bold transition ${
                          aspectRatio === a.id
                            ? 'border-[#C87D55] bg-[#C87D55]/12 text-[#C87D55]'
                            : 'border-black/[0.08] dark:border-[#F5F2EB]/[0.08]'
                        }`}
                      >
                        {a.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-bold">سرعة التشغيل</div>
                  <div className="flex flex-wrap gap-2">
                    {SPEED_OPTIONS.map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => setSpeed(sp)}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-mono-num font-bold transition ${
                          speed === sp
                            ? 'border-[#C87D55] bg-[#C87D55]/12 text-[#C87D55]'
                            : 'border-black/[0.08] dark:border-[#F5F2EB]/[0.08]'
                        }`}
                      >
                        {sp}x
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>مستوى الصوت</span>
                    <span className="font-mono-num">{muted ? 'صامت' : `${Math.round(volume * 100)}%`}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={muted ? 0 : volume}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setVolume(val);
                      setMuted(val === 0);
                    }}
                    className="w-full accent-[#C87D55]"
                  />
                </div>
              </div>
            )}

            {editorTab === 'color' && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="text-xs font-bold">الفلاتر الجاهزة</div>
                  <div className="grid grid-cols-2 gap-2">
                    {(Object.keys(COLOR_PRESET_META) as VideoColorPreset[]).map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setColorPreset(key)}
                        className={`px-3 py-2 rounded-xl border text-xs font-bold transition ${
                          colorPreset === key
                            ? 'border-[#C87D55] bg-[#C87D55]/12 text-[#C87D55]'
                            : 'border-black/[0.08] dark:border-[#F5F2EB]/[0.08]'
                        }`}
                      >
                        {COLOR_PRESET_META[key].labelAr}
                      </button>
                    ))}
                  </div>
                </div>

                {[
                  { label: 'الإضاءة', val: brightness, min: 60, max: 140, set: setBrightness },
                  { label: 'التباين', val: contrast, min: 60, max: 150, set: setContrast },
                  { label: 'تشبّع الألوان', val: saturation, min: 0, max: 160, set: setSaturation },
                ].map((ctrl) => (
                  <div key={ctrl.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold">{ctrl.label}</span>
                      <span className="font-mono-num text-[#C87D55]">{ctrl.val}%</span>
                    </div>
                    <input
                      type="range"
                      min={ctrl.min}
                      max={ctrl.max}
                      value={ctrl.val}
                      onChange={(e) => ctrl.set(Number(e.target.value))}
                      className="w-full accent-[#C87D55]"
                    />
                  </div>
                ))}
              </div>
            )}

            {editorTab === 'text' && (
              <div className="space-y-4">
                <label className="space-y-1 text-xs block">
                  <span className="font-bold">العلامة المائية</span>
                  <input
                    type="text"
                    value={watermarkText}
                    onChange={(e) => setWatermarkText(e.target.value)}
                    placeholder="اسم العلامة أو @حسابك"
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] text-xs focus:outline-none focus:border-[#C87D55]"
                  />
                </label>

                <div className="space-y-1.5">
                  <div className="text-xs font-bold">موضع الترجمة</div>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'top', label: 'أعلى' },
                      { id: 'center', label: 'وسط' },
                      { id: 'bottom', label: 'أسفل' },
                    ].map((pos) => (
                      <button
                        key={pos.id}
                        type="button"
                        onClick={() => setSubtitlePosition(pos.id as any)}
                        className={`py-1.5 rounded-xl border text-xs font-bold transition ${
                          subtitlePosition === pos.id
                            ? 'border-[#C87D55] bg-[#C87D55]/12 text-[#C87D55]'
                            : 'border-black/[0.08] dark:border-[#F5F2EB]/[0.08]'
                        }`}
                      >
                        {pos.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold">الترجمات الزمنية ({subtitles.length})</span>
                  <button
                    type="button"
                    onClick={addSubtitleRow}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] text-[11px] font-bold hover:border-[#C87D55]"
                  >
                    <Plus className="w-3 h-3 text-[#C87D55]" />
                    <span>إضافة نص</span>
                  </button>
                </div>

                <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
                  {subtitles.length === 0 ? (
                    <div className="text-xs text-[#68635B] dark:text-[#A19E95] py-4 text-center">
                      لا توجد ترجمات بعد. أضف نصاً يدوياً أو اطلب من الذكاء الاصطناعي توليدها تلقائياً.
                    </div>
                  ) : (
                    subtitles.map((sub) => (
                      <div
                        key={sub.id}
                        className="p-2.5 rounded-xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] space-y-2"
                      >
                        <input
                          type="text"
                          value={sub.text}
                          onChange={(e) =>
                            setSubtitles((prev) =>
                              prev.map((s) => (s.id === sub.id ? { ...s, text: e.target.value } : s))
                            )
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] text-xs font-semibold focus:outline-none focus:border-[#C87D55]"
                        />
                        <div className="flex items-center gap-2 text-[11px] font-mono-num">
                          <input
                            type="number"
                            step={0.5}
                            min={0}
                            value={sub.startSec}
                            onChange={(e) =>
                              setSubtitles((prev) =>
                                prev.map((s) => (s.id === sub.id ? { ...s, startSec: Number(e.target.value) } : s))
                              )
                            }
                            className="w-16 px-2 py-1 rounded-lg bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08]"
                          />
                          <span>←</span>
                          <input
                            type="number"
                            step={0.5}
                            min={0.5}
                            value={sub.endSec}
                            onChange={(e) =>
                              setSubtitles((prev) =>
                                prev.map((s) => (s.id === sub.id ? { ...s, endSec: Number(e.target.value) } : s))
                              )
                            }
                            className="w-16 px-2 py-1 rounded-lg bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08]"
                          />
                          <button
                            type="button"
                            onClick={() => setSubtitles((prev) => prev.filter((s) => s.id !== sub.id))}
                            className="mr-auto text-red-500 p-1 hover:bg-red-500/10 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
