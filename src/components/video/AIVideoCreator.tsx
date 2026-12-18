import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../lib/i18n';
import {
  MediaAsset,
  StorageQuota,
  VideoAspectRatio,
  VideoScene,
  VideoStoryboard,
} from '../../types';
import {
  drawStoryboardFrame,
  formatBytes,
  formatDuration,
  getAspectDimensions,
  renderStoryboardToVideo,
  uploadVideoToVault,
} from '../../lib/videoRenderer';
import {
  Clapperboard,
  Play,
  Pause,
  Plus,
  Trash2,
  Upload,
  Download,
  Save,
  RefreshCw,
  Wand2,
  Scissors,
  Send,
  Volume2,
  VolumeX,
  Image as ImageIcon,
  CheckCircle2,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';

interface AIVideoCreatorProps {
  quota: StorageQuota | null;
  onAssetSaved: (asset: MediaAsset, quota: StorageQuota) => void;
  onOpenInEditor: (asset: MediaAsset) => void;
  onUseInPost: (asset: MediaAsset, caption?: string) => void;
}

const DEFAULT_SCENES: VideoScene[] = [
  {
    id: 'sc_1',
    badge: 'انطلاقة جذابة',
    headline: 'ارتقِ بحضور علامتك الرقمية اليوم',
    subtext: 'محتوى مرئي احترافي مصمم ليجذب جمهورك من اللحظة الأولى',
    durationSec: 4,
    motionEffect: 'zoom_in',
    transition: 'fade',
  },
  {
    id: 'sc_2',
    badge: 'القيمة الأساسية',
    headline: 'جودة تنفيذ تتحدث عن هويتك',
    subtext: 'نحوّل فكرتك إلى قصة بصرية واضحة ومؤثرة خلال ثوانٍ',
    durationSec: 4,
    motionEffect: 'pan_left',
    transition: 'slide',
  },
  {
    id: 'sc_3',
    badge: 'دعوة للعمل',
    headline: 'ابدأ الآن واصنع الفرق',
    subtext: 'تواصل معنا عبر الرسائل أو زر الرابط في البايو',
    durationSec: 4,
    motionEffect: 'zoom_out',
    transition: 'fade',
  },
];

const VISUAL_THEMES = [
  { id: 'luxury_dark', label: 'فخامة داكنة نحاسية', swatch: 'bg-[#0E0E10] border-[#C87D55]' },
  { id: 'copper_editorial', label: 'نحاسي سينمائي', swatch: 'bg-[#2C1B13] border-[#E09A70]' },
  { id: 'minimal_pearl', label: 'لؤلؤي عصري', swatch: 'bg-[#FAF8F4] border-[#B86B43]' },
  { id: 'clean_tech', label: 'تقني أنيق', swatch: 'bg-[#12161E] border-[#C89B6D]' },
  { id: 'bold_promo', label: 'ترويجي جريء', swatch: 'bg-[#24130D] border-[#E07A3F]' },
] as const;

const MUSIC_MOODS = [
  { id: 'luxury_ambient', label: 'هادئ فاخر' },
  { id: 'energetic_pulse', label: 'إيقاع حماسي' },
  { id: 'warm_acoustic', label: 'دافئ ناعم' },
  { id: 'minimal_tech', label: 'تقني عصري' },
  { id: 'none', label: 'بدون صوت' },
] as const;

export const AIVideoCreator: React.FC<AIVideoCreatorProps> = ({
  quota,
  onAssetSaved,
  onOpenInEditor,
  onUseInPost,
}) => {
  const { user, activeBrand, addToast } = useApp();
  const { language } = useI18n();
  const isArabic = language === 'ar';

  const [prompt, setPrompt] = useState('');
  const [platform, setPlatform] = useState<'instagram' | 'tiktok' | 'facebook' | 'snapchat'>('instagram');
  const [aspectRatio, setAspectRatio] = useState<VideoAspectRatio>('9:16');
  const [durationSec, setDurationSec] = useState(12);
  const [scenesCount, setScenesCount] = useState(3);
  const [visualTheme, setVisualTheme] = useState<string>('luxury_dark');
  const [musicMood, setMusicMood] = useState<string>('luxury_ambient');
  const [videoTitle, setVideoTitle] = useState('فيديو ترويجي — زايرا ستوديو');
  const [watermarkText, setWatermarkText] = useState(activeBrand?.name || 'Zayra Studio');
  const [viralCaption, setViralCaption] = useState('');
  const [hashtags, setHashtags] = useState<string[]>([]);
  const [scenes, setScenes] = useState<VideoScene[]>(DEFAULT_SCENES);

  const [isGeneratingScript, setIsGeneratingScript] = useState(false);
  const [scriptError, setScriptError] = useState<string | null>(null);

  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);
  const [previewProgress, setPreviewProgress] = useState(0);

  const [isRendering, setIsRendering] = useState(false);
  const [renderPct, setRenderPct] = useState(0);
  const [uploadPct, setUploadPct] = useState(0);
  const [renderStage, setRenderStage] = useState<'idle' | 'rendering' | 'uploading'>('idle');
  const [lastSavedAsset, setLastSavedAsset] = useState<MediaAsset | null>(null);
  const [lastBlobUrl, setLastBlobUrl] = useState<string | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageCacheRef = useRef<Record<string, HTMLImageElement>>({});
  const previewRafRef = useRef<number>(0);

  useEffect(() => {
    setWatermarkText(activeBrand?.name || 'Zayra Studio');
  }, [activeBrand?.name]);

  useEffect(() => {
    return () => {
      cancelAnimationFrame(previewRafRef.current);
      if (lastBlobUrl) URL.revokeObjectURL(lastBlobUrl);
    };
  }, [lastBlobUrl]);

  const totalDuration = scenes.reduce((acc, s) => acc + Math.max(1.5, Number(s.durationSec) || 3), 0);

  // Draw live preview frame on canvas
  const renderPreviewAt = (normProgress: number) => {
    const canvas = previewCanvasRef.current;
    if (!canvas || scenes.length === 0) return;
    const { width, height } = getAspectDimensions(aspectRatio);
    const previewScale = 0.5;
    const pw = Math.round(width * previewScale);
    const ph = Math.round(height * previewScale);
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const targetSec = Math.max(0, Math.min(totalDuration, normProgress * totalDuration));
    let cursor = 0;
    let activeIdx = 0;
    let sceneProg = 0.35;
    for (let i = 0; i < scenes.length; i++) {
      const d = Math.max(1.5, Number(scenes[i].durationSec) || 3);
      if (targetSec <= cursor + d || i === scenes.length - 1) {
        activeIdx = i;
        sceneProg = Math.max(0, Math.min(1, (targetSec - cursor) / d));
        break;
      }
      cursor += d;
    }

    const activeScene = scenes[activeIdx];
    const cachedImg = activeScene.imageUrl ? imageCacheRef.current[activeScene.imageUrl] || null : null;

    drawStoryboardFrame({
      ctx,
      width: pw,
      height: ph,
      scene: activeScene,
      sceneIndex: activeIdx,
      totalScenes: scenes.length,
      sceneProgress: sceneProg,
      overallProgress: normProgress,
      visualTheme,
      watermarkText,
      isArabic,
      image: cachedImg,
    });
  };

  useEffect(() => {
    if (!isPreviewPlaying) {
      renderPreviewAt(previewProgress);
    }
  }, [scenes, aspectRatio, visualTheme, watermarkText, isArabic, previewProgress]);

  useEffect(() => {
    if (!isPreviewPlaying) {
      cancelAnimationFrame(previewRafRef.current);
      return;
    }
    const start = performance.now() - previewProgress * totalDuration * 1000;
    const totalMs = Math.max(1500, totalDuration * 1000);

    const loop = () => {
      const elapsed = (performance.now() - start) % totalMs;
      const next = elapsed / totalMs;
      setPreviewProgress(next);
      renderPreviewAt(next);
      previewRafRef.current = requestAnimationFrame(loop);
    };
    previewRafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(previewRafRef.current);
  }, [isPreviewPlaying, totalDuration, scenes, aspectRatio, visualTheme, watermarkText]);

  const handleGenerateStoryboard = async () => {
    if (!prompt.trim()) {
      setScriptError('يرجى كتابة فكرة الفيديو أو الهدف التسويقي أولاً.');
      return;
    }
    setIsGeneratingScript(true);
    setScriptError(null);
    setIsPreviewPlaying(false);

    try {
      const res = await fetch('/api/ai/video-storyboard', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(user?.id ? { 'x-user-uid': user.id } : {}),
        },
        body: JSON.stringify({
          prompt: prompt.trim(),
          platform,
          aspectRatio,
          durationSec,
          visualTheme,
          scenesCount,
          lang: language,
          userUid: user?.id,
          brandContext: {
            name: activeBrand?.name,
            businessType: activeBrand?.businessType,
            industry: activeBrand?.industry,
            voiceTone: activeBrand?.brandVoice?.primaryTone,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.storyboard) {
        throw new Error(data.error || 'تعذر توليد السيناريو.');
      }
      const sb: VideoStoryboard = data.storyboard;
      setVideoTitle(sb.videoTitle || videoTitle);
      setViralCaption(sb.viralCaption || '');
      setHashtags(Array.isArray(sb.hashtags) ? sb.hashtags : []);
      if (sb.visualTheme && VISUAL_THEMES.some((t) => t.id === sb.visualTheme)) {
        setVisualTheme(sb.visualTheme);
      }
      if (sb.musicMood && MUSIC_MOODS.some((m) => m.id === sb.musicMood)) {
        setMusicMood(sb.musicMood);
      }
      if (Array.isArray(sb.scenes) && sb.scenes.length > 0) {
        setScenes(
          sb.scenes.map((s, idx) => ({
            id: s.id || `sc_${Date.now()}_${idx}`,
            badge: s.badge || '',
            headline: s.headline || '',
            subtext: s.subtext || '',
            narration: s.narration || '',
            durationSec: Math.max(2, Math.min(10, Number(s.durationSec) || 4)),
            motionEffect: s.motionEffect || 'zoom_in',
            transition: s.transition || 'fade',
            imageUrl: scenes[idx]?.imageUrl,
          }))
        );
      }
      setPreviewProgress(0.08);
      addToast({
        type: 'success',
        title: 'تم توليد مشاهد الفيديو بنجاح',
        message: 'يمكنك تعديل النصوص أو إضافة صورك ثم التصدير والحفظ في مساحتك.',
      });
    } catch (err: any) {
      setScriptError(err?.message || 'حدث خطأ أثناء الاتصال بالذكاء الاصطناعي.');
    } finally {
      setIsGeneratingScript(false);
    }
  };

  const handleSceneImageUpload = (sceneId: string, file: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      const img = new Image();
      img.onload = () => {
        imageCacheRef.current[dataUrl] = img;
        setScenes((prev) => prev.map((s) => (s.id === sceneId ? { ...s, imageUrl: dataUrl } : s)));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const updateScene = (id: string, patch: Partial<VideoScene>) => {
    setScenes((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const addScene = () => {
    if (scenes.length >= 8) return;
    setScenes((prev) => [
      ...prev,
      {
        id: `sc_${Date.now()}`,
        badge: 'مشهد إضافي',
        headline: 'أضف عنوان المشهد هنا',
        subtext: 'وصف مختصر يظهر أسفل العنوان',
        durationSec: 4,
        motionEffect: 'zoom_in',
        transition: 'fade',
      },
    ]);
  };

  const removeScene = (id: string) => {
    if (scenes.length <= 1) return;
    setScenes((prev) => prev.filter((s) => s.id !== id));
  };

  const moveScene = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= scenes.length) return;
    setScenes((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const handleRenderAndSave = async () => {
    if (!user?.id) {
      addToast({ type: 'error', title: 'يرجى تسجيل الدخول لحفظ الفيديو.' });
      return;
    }
    if (quota && quota.remainingBytes < 512 * 1024) {
      addToast({
        type: 'error',
        title: 'مساحة التخزين ممتلئة',
        message: 'لقد وصلت إلى الحد الأقصى (1 جيجابايت). احذف بعض الفيديوهات للمتابعة.',
      });
      return;
    }

    setIsPreviewPlaying(false);
    setIsRendering(true);
    setRenderStage('rendering');
    setRenderPct(0);
    setUploadPct(0);

    try {
      const result = await renderStoryboardToVideo({
        scenes,
        aspectRatio,
        visualTheme,
        watermarkText,
        musicMood,
        isArabic,
        onProgress: (pct) => setRenderPct(pct),
      });

      if (lastBlobUrl) URL.revokeObjectURL(lastBlobUrl);
      const localUrl = URL.createObjectURL(result.blob);
      setLastBlobUrl(localUrl);

      setRenderStage('uploading');
      const safeFileTitle = (videoTitle || 'zayra_video').replace(/[^\w\u0600-\u06FF-]+/g, '_').slice(0, 60);
      const { asset, quota: updatedQuota } = await uploadVideoToVault({
        userUid: user.id,
        blob: result.blob,
        title: videoTitle.trim() || 'فيديو منشأ بالذكاء الاصطناعي',
        fileName: `${safeFileTitle}.${result.extension}`,
        mimeType: result.mimeType,
        category: 'generated',
        aspectRatio,
        durationSec: result.durationSec,
        width: result.width,
        height: result.height,
        thumbnailDataUrl: result.thumbnailDataUrl,
        aiPrompt: prompt.trim() || viralCaption,
        onProgress: (pct) => setUploadPct(pct),
      });

      setLastSavedAsset(asset);
      onAssetSaved(asset, updatedQuota);

      addToast({
        type: 'success',
        title: 'تم إنشاء الفيديو وحفظه في مساحتك',
        message: `الحجم: ${formatBytes(asset.sizeBytes)} · المتبقي: ${formatBytes(updatedQuota.remainingBytes)}`,
      });
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'تعذر تصدير أو حفظ الفيديو',
        message: err?.message || 'حاول مرة أخرى.',
      });
    } finally {
      setIsRendering(false);
      setRenderStage('idle');
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Main Controls & Scene Editor */}
      <div className="xl:col-span-7 space-y-6">
        {/* AI Brief Card */}
        <section className="rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] p-5 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-[#171614] dark:text-[#F5F2EB] flex items-center gap-2">
                <Wand2 className="w-4 h-4 text-[#C87D55]" />
                <span>المخرج الذكي — من الفكرة إلى فيديو كامل</span>
              </h2>
              <p className="text-xs text-[#68635B] dark:text-[#A19E95] mt-1">
                اكتب فكرتك وسينشئ الذكاء الاصطناعي المشاهد، العناوين، الإيقاع، والكابشن التسويقي المخصص لمجال علامتك، ثم يُصدّر الفيديو مباشرة إلى مساحتك (1 جيجابايت).
              </p>
            </div>
          </div>

          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={3}
            placeholder="مثال: ريلز تشويقي لإطلاق مجموعة الشتاء الجديدة بخصم 25% لأول 48 ساعة مع إبراز الفخامة وسرعة التوصيل..."
            className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] rounded-xl focus:outline-none focus:border-[#C87D55] resize-none"
          />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <label className="space-y-1 text-xs">
              <span className="text-[#68635B] dark:text-[#A19E95] font-medium">المنصة</span>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as any)}
                className="w-full px-2.5 py-2 rounded-xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] text-xs font-semibold focus:outline-none focus:border-[#C87D55]"
              >
                <option value="instagram">Instagram Reels</option>
                <option value="tiktok">TikTok</option>
                <option value="facebook">Facebook</option>
                <option value="snapchat">Snapchat</option>
              </select>
            </label>

            <label className="space-y-1 text-xs">
              <span className="text-[#68635B] dark:text-[#A19E95] font-medium">المقاس</span>
              <select
                value={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.value as VideoAspectRatio)}
                className="w-full px-2.5 py-2 rounded-xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] text-xs font-semibold font-mono-num focus:outline-none focus:border-[#C87D55]"
              >
                <option value="9:16">9:16 عمودي</option>
                <option value="16:9">16:9 عرضي</option>
                <option value="1:1">1:1 مربع</option>
                <option value="4:5">4:5 منشور</option>
              </select>
            </label>

            <label className="space-y-1 text-xs">
              <span className="text-[#68635B] dark:text-[#A19E95] font-medium">المدة المستهدفة</span>
              <select
                value={durationSec}
                onChange={(e) => setDurationSec(Number(e.target.value))}
                className="w-full px-2.5 py-2 rounded-xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] text-xs font-semibold font-mono-num focus:outline-none focus:border-[#C87D55]"
              >
                <option value={9}>9 ثوانٍ</option>
                <option value={12}>12 ثانية</option>
                <option value={15}>15 ثانية</option>
                <option value={20}>20 ثانية</option>
                <option value={30}>30 ثانية</option>
              </select>
            </label>

            <label className="space-y-1 text-xs">
              <span className="text-[#68635B] dark:text-[#A19E95] font-medium">عدد المشاهد</span>
              <select
                value={scenesCount}
                onChange={(e) => setScenesCount(Number(e.target.value))}
                className="w-full px-2.5 py-2 rounded-xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] text-xs font-semibold font-mono-num focus:outline-none focus:border-[#C87D55]"
              >
                <option value={3}>3 مشاهد</option>
                <option value={4}>4 مشاهد</option>
                <option value={5}>5 مشاهد</option>
                <option value={6}>6 مشاهد</option>
              </select>
            </label>
          </div>

          {scriptError && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-600 dark:text-red-300 font-medium">
              {scriptError}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="text-xs text-[#68635B] dark:text-[#A19E95]">
              <span>المدة الفعلية: </span>
              <span className="font-mono-num font-bold text-[#171614] dark:text-[#F5F2EB]">
                {formatDuration(totalDuration)}
              </span>
              <span className="mx-1.5">·</span>
              <span>{scenes.length} مشاهد</span>
            </div>

            <button
              type="button"
              onClick={handleGenerateStoryboard}
              disabled={isGeneratingScript || isRendering}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C87D55] hover:bg-[#D99B72] text-[#0E0E10] text-xs font-extrabold transition active:scale-95 disabled:opacity-60 whitespace-nowrap"
            >
              {isGeneratingScript ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Wand2 className="w-4 h-4" />
              )}
              <span>{isGeneratingScript ? 'جاري تصميم المشاهد...' : 'توليد المشاهد بالذكاء الاصطناعي'}</span>
            </button>
          </div>
        </section>

        {/* Visual Style, Audio & Title */}
        <section className="rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 text-xs">
              <span className="text-[#68635B] dark:text-[#A19E95] font-medium">عنوان الفيديو في مساحتك</span>
              <input
                type="text"
                value={videoTitle}
                onChange={(e) => setVideoTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] text-xs font-semibold focus:outline-none focus:border-[#C87D55]"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-[#68635B] dark:text-[#A19E95] font-medium">العلامة المائية أعلى الفيديو</span>
              <input
                type="text"
                value={watermarkText}
                onChange={(e) => setWatermarkText(e.target.value)}
                placeholder="اسم علامتك أو @حسابك"
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] text-xs font-semibold focus:outline-none focus:border-[#C87D55]"
              />
            </label>
          </div>

          <div className="space-y-2">
            <div className="text-xs text-[#68635B] dark:text-[#A19E95] font-medium">الهوية البصرية للفيديو</div>
            <div className="flex flex-wrap gap-2">
              {VISUAL_THEMES.map((th) => (
                <button
                  key={th.id}
                  type="button"
                  onClick={() => setVisualTheme(th.id)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold transition whitespace-nowrap ${
                    visualTheme === th.id
                      ? 'border-[#C87D55] bg-[#C87D55]/12 text-[#C87D55]'
                      : 'border-black/[0.08] dark:border-[#F5F2EB]/[0.08] text-[#68635B] dark:text-[#A19E95] hover:border-[#C87D55]/40'
                  }`}
                >
                  <span className={`w-3.5 h-3.5 rounded-full border ${th.swatch}`} />
                  <span>{th.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs text-[#68635B] dark:text-[#A19E95] font-medium flex items-center gap-1.5">
              {musicMood === 'none' ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-[#C87D55]" />}
              <span>الخلفية الصوتية التوليدية</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {MUSIC_MOODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMusicMood(m.id)}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition whitespace-nowrap ${
                    musicMood === m.id
                      ? 'border-[#C87D55] bg-[#C87D55]/12 text-[#C87D55]'
                      : 'border-black/[0.08] dark:border-[#F5F2EB]/[0.08] text-[#68635B] dark:text-[#A19E95] hover:border-[#C87D55]/40'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Scenes Timeline List */}
        <section className="rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#171614] dark:text-[#F5F2EB]">
              خط المشاهد ({scenes.length})
            </h3>
            <button
              type="button"
              onClick={addScene}
              disabled={scenes.length >= 8}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] hover:border-[#C87D55]/50 text-xs font-bold transition disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5 text-[#C87D55]" />
              <span>إضافة مشهد</span>
            </button>
          </div>

          <div className="divide-y divide-black/[0.07] dark:divide-[#F5F2EB]/[0.07]">
            {scenes.map((scene, idx) => (
              <div key={scene.id} className="py-4 first:pt-1 last:pb-1 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-mono-num font-bold text-[#C87D55]">
                    {String(idx + 1).padStart(2, '0')} · {scene.durationSec}s
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveScene(idx, -1)}
                      disabled={idx === 0}
                      className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-30"
                      title="تحريك لأعلى"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveScene(idx, 1)}
                      disabled={idx === scenes.length - 1}
                      className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-30"
                      title="تحريك لأسفل"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <label className="cursor-pointer p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 text-[#C87D55]" title="رفع صورة خلفية للمشهد">
                      <ImageIcon className="w-3.5 h-3.5" />
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleSceneImageUpload(scene.id, e.target.files?.[0] || null)}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => removeScene(scene.id)}
                      disabled={scenes.length <= 1}
                      className="p-1.5 rounded-lg hover:bg-red-500/10 text-red-500 disabled:opacity-30"
                      title="حذف المشهد"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={scene.badge || ''}
                    onChange={(e) => updateScene(scene.id, { badge: e.target.value })}
                    placeholder="عنوان فرعي قصير (اختياري)"
                    className="px-3 py-2 rounded-xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.09] dark:border-[#F5F2EB]/[0.09] text-xs focus:outline-none focus:border-[#C87D55]"
                  />
                  <input
                    type="text"
                    value={scene.headline}
                    onChange={(e) => updateScene(scene.id, { headline: e.target.value })}
                    placeholder="العنوان الرئيسي في المشهد"
                    className="px-3 py-2 rounded-xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.09] dark:border-[#F5F2EB]/[0.09] text-xs font-bold focus:outline-none focus:border-[#C87D55]"
                  />
                </div>

                <input
                  type="text"
                  value={scene.subtext}
                  onChange={(e) => updateScene(scene.id, { subtext: e.target.value })}
                  placeholder="النص التوضيحي أسفل العنوان"
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.09] dark:border-[#F5F2EB]/[0.09] text-xs focus:outline-none focus:border-[#C87D55]"
                />

                <div className="grid grid-cols-3 gap-2">
                  <label className="text-[11px] text-[#68635B] dark:text-[#A19E95] space-y-1">
                    <span>المدة (ث)</span>
                    <input
                      type="number"
                      min={2}
                      max={10}
                      value={scene.durationSec}
                      onChange={(e) =>
                        updateScene(scene.id, { durationSec: Math.max(2, Math.min(10, Number(e.target.value) || 3)) })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.09] dark:border-[#F5F2EB]/[0.09] text-xs font-mono-num text-[#171614] dark:text-[#F5F2EB]"
                    />
                  </label>
                  <label className="text-[11px] text-[#68635B] dark:text-[#A19E95] space-y-1">
                    <span>حركة الكاميرا</span>
                    <select
                      value={scene.motionEffect}
                      onChange={(e) => updateScene(scene.id, { motionEffect: e.target.value as any })}
                      className="w-full px-2 py-1.5 rounded-lg bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.09] dark:border-[#F5F2EB]/[0.09] text-xs text-[#171614] dark:text-[#F5F2EB]"
                    >
                      <option value="zoom_in">تقريب</option>
                      <option value="zoom_out">إبعاد</option>
                      <option value="pan_left">سحب يسار</option>
                      <option value="pan_right">سحب يمين</option>
                      <option value="pulse">نبض ناعم</option>
                    </select>
                  </label>
                  <label className="text-[11px] text-[#68635B] dark:text-[#A19E95] space-y-1">
                    <span>الانتقال</span>
                    <select
                      value={scene.transition}
                      onChange={(e) => updateScene(scene.id, { transition: e.target.value as any })}
                      className="w-full px-2 py-1.5 rounded-lg bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.09] dark:border-[#F5F2EB]/[0.09] text-xs text-[#171614] dark:text-[#F5F2EB]"
                    >
                      <option value="fade">تلاشي ناعم</option>
                      <option value="slide">انزلاق</option>
                      <option value="cut">قطع مباشر</option>
                    </select>
                  </label>
                </div>

                {scene.imageUrl && (
                  <div className="flex items-center justify-between gap-2 text-xs text-[#68635B] dark:text-[#A19E95]">
                    <div className="flex items-center gap-2">
                      <img
                        src={scene.imageUrl}
                        alt=""
                        className="w-10 h-10 rounded-lg object-cover border border-black/10 dark:border-white/10"
                      />
                      <span>تم إرفاق صورة خلفية للمشهد</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => updateScene(scene.id, { imageUrl: undefined })}
                      className="text-red-500 hover:underline text-[11px]"
                    >
                      إزالة الصورة
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {viralCaption && (
          <section className="rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] p-5 space-y-2">
            <div className="text-xs font-bold text-[#C87D55]">كابشن مقترح مع الفيديو</div>
            <p className="text-xs leading-relaxed text-[#171614] dark:text-[#F5F2EB] whitespace-pre-wrap">{viralCaption}</p>
            {hashtags.length > 0 && (
              <div className="text-[11px] text-[#68635B] dark:text-[#A19E95] flex flex-wrap gap-x-2 gap-y-1">
                {hashtags.map((h, i) => (
                  <span key={i}>{h.startsWith('#') ? h : `#${h}`}</span>
                ))}
              </div>
            )}
          </section>
        )}
      </div>

      {/* Live Preview & Export Column */}
      <div className="xl:col-span-5 xl:sticky xl:top-20 space-y-4">
        <div className="rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold text-[#171614] dark:text-[#F5F2EB] flex items-center gap-1.5">
              <Clapperboard className="w-4 h-4 text-[#C87D55]" />
              <span>المعاينة الحية</span>
            </div>
            <div className="text-[11px] font-mono-num text-[#68635B] dark:text-[#A19E95]">
              {aspectRatio} · {formatDuration(totalDuration)}
            </div>
          </div>

          <div className="w-full rounded-xl overflow-hidden bg-[#0E0E10] flex items-center justify-center p-2 border border-black/[0.08] dark:border-[#F5F2EB]/[0.08]">
            <canvas
              ref={previewCanvasRef}
              className={`rounded-lg object-contain ${
                aspectRatio === '9:16'
                  ? 'max-h-[420px] w-auto'
                  : aspectRatio === '4:5'
                  ? 'max-h-[380px] w-auto'
                  : 'w-full max-h-[340px]'
              }`}
            />
          </div>

          {/* Preview Transport */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsPreviewPlaying((v) => !v)}
              className="p-2.5 rounded-xl bg-[#C87D55] hover:bg-[#D99B72] text-[#0E0E10] transition shrink-0"
              aria-label={isPreviewPlaying ? 'إيقاف المعاينة' : 'تشغيل المعاينة'}
            >
              {isPreviewPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={previewProgress}
              onChange={(e) => {
                setIsPreviewPlaying(false);
                setPreviewProgress(Number(e.target.value));
              }}
              className="flex-1 accent-[#C87D55]"
            />
            <span className="text-[11px] font-mono-num text-[#68635B] dark:text-[#A19E95] shrink-0">
              {formatDuration(previewProgress * totalDuration)}
            </span>
          </div>

          {/* Render Progress */}
          {isRendering && (
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#C87D55]">
                  {renderStage === 'rendering' ? 'جاري تصدير الفيديو عالي الدقة...' : 'جاري الحفظ في مساحتك السحابية...'}
                </span>
                <span className="font-mono-num font-bold">
                  {renderStage === 'rendering' ? `${renderPct}%` : `${uploadPct}%`}
                </span>
              </div>
              <div className="h-2 rounded-full bg-black/[0.08] dark:bg-[#F5F2EB]/[0.08] overflow-hidden">
                <div
                  className="h-full bg-[#C87D55] transition-all duration-150"
                  style={{ width: `${renderStage === 'rendering' ? renderPct : uploadPct}%` }}
                />
              </div>
            </div>
          )}

          {/* Primary Export Action */}
          <button
            type="button"
            onClick={handleRenderAndSave}
            disabled={isRendering || scenes.length === 0}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#C87D55] hover:bg-[#D99B72] text-[#0E0E10] text-xs font-extrabold transition active:scale-[0.99] disabled:opacity-60"
          >
            {isRendering ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>
              {isRendering ? 'جاري المعالجة...' : 'تصدير وحفظ الفيديو في مساحتي'}
            </span>
          </button>

          {lastSavedAsset && (
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span className="truncate">تم الحفظ: {lastSavedAsset.title}</span>
              </div>
              <div className="text-[11px] font-mono-num text-[#68635B] dark:text-[#A19E95]">
                {formatBytes(lastSavedAsset.sizeBytes)} · {formatDuration(lastSavedAsset.durationSec)} · {lastSavedAsset.aspectRatio}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onOpenInEditor(lastSavedAsset)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#16161A] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] text-[11px] font-bold hover:border-[#C87D55]"
                >
                  <Scissors className="w-3.5 h-3.5 text-[#C87D55]" />
                  <span>فتح في المحرر</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUseInPost(lastSavedAsset, [viralCaption, hashtags.map((h) => (h.startsWith('#') ? h : `#${h}`)).join(' ')].filter(Boolean).join('\n\n'))}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#16161A] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] text-[11px] font-bold hover:border-[#C87D55]"
                >
                  <Send className="w-3.5 h-3.5 text-[#C87D55]" />
                  <span>استخدام في منشور</span>
                </button>
                <a
                  href={lastSavedAsset.downloadUrl}
                  download
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#16161A] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] text-[11px] font-bold hover:border-[#C87D55]"
                >
                  <Download className="w-3.5 h-3.5 text-[#C87D55]" />
                  <span>تحميل</span>
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Helpful Tip */}
        <div className="rounded-2xl bg-[#FAF8F4] dark:bg-[#16161A]/60 border border-black/[0.06] dark:border-[#F5F2EB]/[0.06] p-4 flex items-center gap-3 text-xs text-[#68635B] dark:text-[#A19E95]">
          <Upload className="w-4 h-4 text-[#C87D55] shrink-0" />
          <span>يمكنك رفع صورة مخصصة لكل مشهد من أيقونة الصورة داخل قائمة المشاهد لتتحرك بتأثير سينمائي احترافي.</span>
        </div>
      </div>
    </div>
  );
};
