import {
  MediaAsset,
  MediaAssetCategory,
  StorageQuota,
  VideoAspectRatio,
  VideoColorPreset,
  VideoScene,
  VideoSubtitle,
} from '../types';

export const ONE_GB_BYTES = 1024 * 1024 * 1024;

export function formatBytes(bytes: number): string {
  const safe = Math.max(0, Number(bytes || 0));
  if (safe >= 1024 * 1024 * 1024) return `${(safe / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  if (safe >= 1024 * 1024) return `${(safe / (1024 * 1024)).toFixed(1)} MB`;
  if (safe >= 1024) return `${(safe / 1024).toFixed(0)} KB`;
  return `${Math.round(safe)} B`;
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(Number(seconds || 0)));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function getAspectDimensions(ratio: VideoAspectRatio): { width: number; height: number } {
  switch (ratio) {
    case '16:9':
      return { width: 1280, height: 720 };
    case '1:1':
      return { width: 960, height: 960 };
    case '4:5':
      return { width: 864, height: 1080 };
    case '9:16':
    default:
      return { width: 720, height: 1280 };
  }
}

export const COLOR_PRESET_META: Record<
  VideoColorPreset,
  { labelAr: string; labelEn: string; filter: string; tint: string; tintAlpha: number }
> = {
  none: {
    labelAr: 'أصلي',
    labelEn: 'Original',
    filter: '',
    tint: 'transparent',
    tintAlpha: 0,
  },
  copper_luxury: {
    labelAr: 'نحاسي فاخر',
    labelEn: 'Copper Luxury',
    filter: 'contrast(1.08) saturate(1.06) sepia(0.18)',
    tint: '#C87D55',
    tintAlpha: 0.11,
  },
  cinema_cool: {
    labelAr: 'سينمائي بارد',
    labelEn: 'Cinema Cool',
    filter: 'contrast(1.12) saturate(0.9) hue-rotate(-8deg)',
    tint: '#1E3A5F',
    tintAlpha: 0.14,
  },
  warm_gold: {
    labelAr: 'ذهبي دافئ',
    labelEn: 'Warm Gold',
    filter: 'brightness(1.05) contrast(1.05) saturate(1.18) sepia(0.14)',
    tint: '#D99B52',
    tintAlpha: 0.09,
  },
  crisp_contrast: {
    labelAr: 'تباين حاد',
    labelEn: 'Crisp High',
    filter: 'contrast(1.22) saturate(1.14) brightness(1.02)',
    tint: '#0E0E10',
    tintAlpha: 0.05,
  },
  mono_editorial: {
    labelAr: 'أحادي أنيق',
    labelEn: 'Mono Editorial',
    filter: 'grayscale(1) contrast(1.16)',
    tint: '#111114',
    tintAlpha: 0.06,
  },
};

export function buildCanvasFilter(
  preset: VideoColorPreset,
  brightness = 100,
  contrast = 100,
  saturation = 100
): string {
  const base = COLOR_PRESET_META[preset]?.filter || '';
  const adj = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;
  return `${adj} ${base}`.trim();
}

export function pickRecorderMimeType(): { mimeType: string; extension: string } {
  const candidates = [
    { mimeType: 'video/webm;codecs=vp9,opus', extension: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', extension: 'webm' },
    { mimeType: 'video/webm', extension: 'webm' },
    { mimeType: 'video/mp4', extension: 'mp4' },
  ];
  if (typeof MediaRecorder !== 'undefined') {
    for (const c of candidates) {
      if (MediaRecorder.isTypeSupported(c.mimeType)) return c;
    }
  }
  return { mimeType: 'video/webm', extension: 'webm' };
}

export function captureVideoFrame(video: HTMLVideoElement, maxWidth = 640): string | null {
  try {
    if (!video.videoWidth || !video.videoHeight) return null;
    const scale = Math.min(1, maxWidth / video.videoWidth);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
    canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.78);
  } catch {
    return null;
  }
}

export interface RenderedVideoResult {
  blob: Blob;
  mimeType: string;
  extension: string;
  width: number;
  height: number;
  durationSec: number;
  thumbnailDataUrl: string | null;
}

const THEME_PALETTES: Record<
  string,
  { bgA: string; bgB: string; accent: string; text: string; muted: string; scrim: string }
> = {
  luxury_dark: {
    bgA: '#0E0E10',
    bgB: '#1E1A17',
    accent: '#C87D55',
    text: '#F5F2EB',
    muted: '#B5AEA2',
    scrim: 'rgba(14,14,16,0.62)',
  },
  minimal_pearl: {
    bgA: '#FAF8F4',
    bgB: '#EAE4D9',
    accent: '#B86B43',
    text: '#171614',
    muted: '#5D5850',
    scrim: 'rgba(250,248,244,0.72)',
  },
  copper_editorial: {
    bgA: '#1B1410',
    bgB: '#3A2318',
    accent: '#E09A70',
    text: '#FBF7F2',
    muted: '#D4BEAC',
    scrim: 'rgba(20,13,10,0.58)',
  },
  bold_promo: {
    bgA: '#141418',
    bgB: '#2A1610',
    accent: '#E07A3F',
    text: '#FFFFFF',
    muted: '#D8CEC2',
    scrim: 'rgba(12,12,16,0.55)',
  },
  clean_tech: {
    bgA: '#0F1115',
    bgB: '#1B222C',
    accent: '#C89B6D',
    text: '#F3F5F7',
    muted: '#A3AEBC',
    scrim: 'rgba(12,15,20,0.60)',
  },
};

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = (text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number,
  scale = 1,
  offsetX = 0,
  offsetY = 0
) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const canvasRatio = w / h;
  let drawW = w;
  let drawH = h;
  if (imgRatio > canvasRatio) {
    drawH = h * scale;
    drawW = drawH * imgRatio;
  } else {
    drawW = w * scale;
    drawH = drawW / imgRatio;
  }
  const x = (w - drawW) / 2 + offsetX;
  const y = (h - drawH) / 2 + offsetY;
  ctx.drawImage(img, x, y, drawW, drawH);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawStoryboardFrame(options: {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  scene: VideoScene;
  sceneIndex: number;
  totalScenes: number;
  sceneProgress: number; // 0..1
  overallProgress: number; // 0..1
  visualTheme: string;
  watermarkText: string;
  isArabic: boolean;
  image?: HTMLImageElement | null;
}) {
  const {
    ctx,
    width,
    height,
    scene,
    sceneIndex,
    totalScenes,
    sceneProgress,
    overallProgress,
    visualTheme,
    watermarkText,
    isArabic,
    image,
  } = options;

  const palette = THEME_PALETTES[visualTheme] || THEME_PALETTES.luxury_dark;

  ctx.save();
  // Animated architectural gradient backdrop
  const angleShift = overallProgress * width * 0.25;
  const grad = ctx.createLinearGradient(0, angleShift, width, height - angleShift * 0.4);
  grad.addColorStop(0, palette.bgA);
  grad.addColorStop(1, palette.bgB);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  if (image && image.complete && image.naturalWidth > 0) {
    let scale = 1.05;
    let ox = 0;
    let oy = 0;
    if (scene.motionEffect === 'zoom_in') scale = 1.02 + sceneProgress * 0.14;
    else if (scene.motionEffect === 'zoom_out') scale = 1.16 - sceneProgress * 0.14;
    else if (scene.motionEffect === 'pan_left') {
      scale = 1.14;
      ox = (0.5 - sceneProgress) * width * 0.08;
    } else if (scene.motionEffect === 'pan_right') {
      scale = 1.14;
      ox = (sceneProgress - 0.5) * width * 0.08;
    } else if (scene.motionEffect === 'pulse') {
      scale = 1.06 + Math.sin(sceneProgress * Math.PI * 2) * 0.04;
    }

    drawCoverImage(ctx, image, width, height, scale, ox, oy);
    ctx.fillStyle = palette.scrim;
    ctx.fillRect(0, 0, width, height);
  } else {
    // Subtle geometric atelier glow orbs
    const orbX = width * (0.28 + 0.44 * Math.sin(overallProgress * Math.PI));
    const orbY = height * (0.28 + 0.16 * Math.cos(sceneProgress * Math.PI));
    const rad = ctx.createRadialGradient(orbX, orbY, 20, orbX, orbY, Math.max(width, height) * 0.58);
    rad.addColorStop(0, `${palette.accent}33`);
    rad.addColorStop(0.5, `${palette.accent}10`);
    rad.addColorStop(1, 'transparent');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, width, height);

    // Subtle hairline grid lines
    ctx.strokeStyle = `${palette.text}08`;
    ctx.lineWidth = 1;
    const step = Math.round(Math.min(width, height) / 9);
    for (let x = step; x < width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = step; y < height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  }

  // Bottom vignette scrim for high contrast text legibility
  const vig = ctx.createLinearGradient(0, height * 0.25, 0, height);
  vig.addColorStop(0, 'transparent');
  vig.addColorStop(0.65, visualTheme === 'minimal_pearl' ? 'rgba(250,248,244,0.45)' : 'rgba(0,0,0,0.45)');
  vig.addColorStop(1, visualTheme === 'minimal_pearl' ? 'rgba(240,234,224,0.88)' : 'rgba(0,0,0,0.78)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, height);

  // Smooth fade-in / fade-out envelope per scene
  let alpha = 1;
  let slideY = 0;
  if (scene.transition === 'fade') {
    if (sceneProgress < 0.14) alpha = sceneProgress / 0.14;
    else if (sceneProgress > 0.88) alpha = Math.max(0, (1 - sceneProgress) / 0.12);
    slideY = (1 - Math.min(1, sceneProgress / 0.22)) * 28;
  } else if (scene.transition === 'slide') {
    const ease = 1 - Math.pow(1 - Math.min(1, sceneProgress / 0.2), 3);
    slideY = (1 - ease) * 56;
    alpha = sceneProgress > 0.9 ? Math.max(0, (1 - sceneProgress) / 0.1) : 1;
  }

  const paddingX = Math.round(width * 0.085);
  const contentMaxWidth = width - paddingX * 2;
  const isPortrait = height >= width;
  const centerY = Math.round(height * (isPortrait ? 0.52 : 0.5));

  ctx.direction = isArabic ? 'rtl' : 'ltr';
  ctx.textAlign = 'center';

  // Top progress segments
  const topBarY = Math.round(height * 0.045);
  const segGap = 8;
  const totalBarW = width - paddingX * 2;
  const segW = (totalBarW - segGap * (totalScenes - 1)) / Math.max(1, totalScenes);
  for (let i = 0; i < totalScenes; i++) {
    const sx = isArabic
      ? width - paddingX - segW - i * (segW + segGap)
      : paddingX + i * (segW + segGap);
    ctx.fillStyle = `${palette.text}28`;
    drawRoundedRect(ctx, sx, topBarY, segW, 5, 3);
    ctx.fill();

    let fillPct = 0;
    if (i < sceneIndex) fillPct = 1;
    else if (i === sceneIndex) fillPct = sceneProgress;

    if (fillPct > 0) {
      ctx.fillStyle = palette.accent;
      drawRoundedRect(
        ctx,
        isArabic ? sx + segW * (1 - fillPct) : sx,
        topBarY,
        segW * fillPct,
        5,
        3
      );
      ctx.fill();
    }
  }

  // Watermark top
  if (watermarkText.trim()) {
    ctx.fillStyle = `${palette.text}CC`;
    const wmSize = Math.max(16, Math.round(width * 0.028));
    ctx.font = `700 ${wmSize}px "Cairo", "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(watermarkText.trim(), width / 2, topBarY + wmSize + 24);
  }

  ctx.globalAlpha = Math.max(0.05, Math.min(1, alpha));

  // Optional kicker label above headline
  const kickerY = centerY - Math.round(height * 0.14) + slideY;
  if (scene.badge) {
    const kSize = Math.max(16, Math.round(width * 0.026));
    ctx.font = `700 ${kSize}px "Cairo", "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = palette.accent;
    ctx.fillText(scene.badge, width / 2, kickerY);
  }

  // Decorative short copper rule
  ctx.fillStyle = palette.accent;
  ctx.fillRect(width / 2 - 28, kickerY + 18, 56, 3);

  // Main headline
  const headSize = Math.max(30, Math.round((isPortrait ? width : height) * 0.072));
  ctx.font = `900 ${headSize}px "Cairo", "Plus Jakarta Sans", sans-serif`;
  ctx.fillStyle = palette.text;
  const headLines = wrapCanvasText(ctx, scene.headline, contentMaxWidth);
  const headLineHeight = Math.round(headSize * 1.28);
  let textCursorY = centerY - ((headLines.length - 1) * headLineHeight) / 2 + slideY;

  for (const line of headLines) {
    ctx.fillText(line, width / 2, textCursorY);
    textCursorY += headLineHeight;
  }

  // Subtext
  if (scene.subtext) {
    const subSize = Math.max(20, Math.round((isPortrait ? width : height) * 0.036));
    ctx.font = `500 ${subSize}px "Cairo", "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = palette.muted;
    const subLines = wrapCanvasText(ctx, scene.subtext, contentMaxWidth * 0.92);
    const subLineHeight = Math.round(subSize * 1.42);
    textCursorY += Math.round(subSize * 0.8);
    for (const line of subLines) {
      ctx.fillText(line, width / 2, textCursorY);
      textCursorY += subLineHeight;
    }
  }

  ctx.restore();

  // Bottom index metadata
  ctx.save();
  ctx.fillStyle = `${palette.text}88`;
  ctx.font = `600 ${Math.max(14, Math.round(width * 0.021))}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.fillText(`${String(sceneIndex + 1).padStart(2, '0')} / ${String(totalScenes).padStart(2, '0')}`, width / 2, height - Math.round(height * 0.05));
  ctx.restore();
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function startAmbientAudio(
  ctx: AudioContext,
  destination: MediaStreamAudioDestinationNode,
  mood: string
): () => void {
  if (mood === 'none') return () => {};

  const master = ctx.createGain();
  master.gain.value = 0.06;
  master.connect(destination);

  const freqs =
    mood === 'energetic_pulse'
      ? [110, 164.81, 220]
      : mood === 'warm_acoustic'
      ? [130.81, 196, 246.94]
      : mood === 'minimal_tech'
      ? [146.83, 220, 293.66]
      : [98, 146.83, 220];

  const oscillators = freqs.map((f, idx) => {
    const osc = ctx.createOscillator();
    osc.type = idx === 0 ? 'sine' : 'triangle';
    osc.frequency.value = f;
    const g = ctx.createGain();
    g.gain.value = idx === 0 ? 0.55 : 0.22;
    osc.connect(g);
    g.connect(master);
    osc.start();
    return osc;
  });

  return () => {
    try {
      master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.2);
      oscillators.forEach((o) => {
        try {
          o.stop(ctx.currentTime + 0.25);
        } catch {}
      });
    } catch {}
  };
}

export async function renderStoryboardToVideo(options: {
  scenes: VideoScene[];
  aspectRatio: VideoAspectRatio;
  visualTheme: string;
  watermarkText: string;
  musicMood: string;
  isArabic: boolean;
  onProgress?: (pct: number) => void;
}): Promise<RenderedVideoResult> {
  const { scenes, aspectRatio, visualTheme, watermarkText, musicMood, isArabic, onProgress } = options;
  const { width, height } = getAspectDimensions(aspectRatio);
  const totalDurationSec = scenes.reduce((acc, s) => acc + Math.max(1.5, Number(s.durationSec) || 3), 0);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('متصفحك لا يدعم محرك الرسم Canvas لتصدير الفيديو.');

  const loadedImages = await Promise.all(
    scenes.map((s) => (s.imageUrl ? loadImage(s.imageUrl) : Promise.resolve(null)))
  );

  const canvasStream = canvas.captureStream(30);
  let audioCtx: AudioContext | null = null;
  let stopAudio = () => {};
  const combinedTracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

  if (musicMood !== 'none' && typeof AudioContext !== 'undefined') {
    try {
      audioCtx = new AudioContext();
      const dest = audioCtx.createMediaStreamDestination();
      stopAudio = startAmbientAudio(audioCtx, dest, musicMood);
      combinedTracks.push(...dest.stream.getAudioTracks());
    } catch {
      // Proceed silently without audio if blocked
    }
  }

  const stream = new MediaStream(combinedTracks);
  const { mimeType, extension } = pickRecorderMimeType();
  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 3_500_000,
  });

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  let thumbnailDataUrl: string | null = null;

  await new Promise<void>((resolve, reject) => {
    const startTime = performance.now();
    const totalMs = totalDurationSec * 1000;
    let rafId = 0;

    recorder.onstop = () => {
      cancelAnimationFrame(rafId);
      stopAudio();
      if (audioCtx) audioCtx.close().catch(() => {});
      resolve();
    };
    recorder.onerror = (err) => {
      cancelAnimationFrame(rafId);
      stopAudio();
      if (audioCtx) audioCtx.close().catch(() => {});
      reject(err);
    };

    // Draw initial frame before starting recording so thumbnail & first frame are sharp
    drawStoryboardFrame({
      ctx,
      width,
      height,
      scene: scenes[0],
      sceneIndex: 0,
      totalScenes: scenes.length,
      sceneProgress: 0.25,
      overallProgress: 0.05,
      visualTheme,
      watermarkText,
      isArabic,
      image: loadedImages[0],
    });
    thumbnailDataUrl = canvas.toDataURL('image/jpeg', 0.78);

    recorder.start(150);

    const tick = () => {
      const elapsed = performance.now() - startTime;
      const overallProgress = Math.min(1, elapsed / totalMs);
      const elapsedSec = elapsed / 1000;

      let cursor = 0;
      let activeIdx = scenes.length - 1;
      let sceneProg = 1;
      for (let i = 0; i < scenes.length; i++) {
        const dur = Math.max(1.5, Number(scenes[i].durationSec) || 3);
        if (elapsedSec < cursor + dur) {
          activeIdx = i;
          sceneProg = Math.max(0, Math.min(1, (elapsedSec - cursor) / dur));
          break;
        }
        cursor += dur;
      }

      drawStoryboardFrame({
        ctx,
        width,
        height,
        scene: scenes[activeIdx],
        sceneIndex: activeIdx,
        totalScenes: scenes.length,
        sceneProgress: sceneProg,
        overallProgress,
        visualTheme,
        watermarkText,
        isArabic,
        image: loadedImages[activeIdx],
      });

      if (onProgress) onProgress(Math.round(overallProgress * 100));

      if (elapsed >= totalMs) {
        if (recorder.state !== 'inactive') recorder.stop();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
  });

  const blob = new Blob(chunks, { type: mimeType.split(';')[0] });
  return {
    blob,
    mimeType: mimeType.split(';')[0],
    extension,
    width,
    height,
    durationSec: Math.round(totalDurationSec),
    thumbnailDataUrl,
  };
}

export async function renderEditedVideo(options: {
  sourceUrl: string;
  trimStartSec: number;
  trimEndSec: number;
  speed: number;
  aspectRatio: VideoAspectRatio;
  colorPreset: VideoColorPreset;
  brightness: number;
  contrast: number;
  saturation: number;
  muted: boolean;
  volume: number;
  subtitles: VideoSubtitle[];
  subtitlePosition: 'top' | 'center' | 'bottom';
  watermarkText: string;
  isArabic: boolean;
  onProgress?: (pct: number) => void;
}): Promise<RenderedVideoResult> {
  const {
    sourceUrl,
    trimStartSec,
    trimEndSec,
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
    onProgress,
  } = options;

  const { width, height } = getAspectDimensions(aspectRatio);
  const video = document.createElement('video');
  video.crossOrigin = 'anonymous';
  video.playsInline = true;
  video.preload = 'auto';
  video.src = sourceUrl;

  await new Promise<void>((resolve, reject) => {
    video.onloadedmetadata = () => resolve();
    video.onerror = () => reject(new Error('تعذر تحميل ملف الفيديو للتصدير.'));
  });

  const safeStart = Math.max(0, Math.min(trimStartSec, Math.max(0, video.duration - 0.5)));
  const safeEnd = Math.max(safeStart + 0.5, Math.min(trimEndSec || video.duration, video.duration));
  const clipSpan = safeEnd - safeStart;
  const outputDurationSec = clipSpan / Math.max(0.25, speed);

  video.currentTime = safeStart;
  await new Promise<void>((resolve) => {
    const onSeeked = () => {
      video.removeEventListener('seeked', onSeeked);
      resolve();
    };
    video.addEventListener('seeked', onSeeked);
    setTimeout(resolve, 600);
  });

  video.playbackRate = speed;
  video.muted = muted;
  video.volume = muted ? 0 : Math.max(0, Math.min(1, volume));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('المتصفح لا يدعم محرك Canvas.');

  const canvasStream = canvas.captureStream(30);
  const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

  // Attempt to capture original audio track cleanly if unmuted
  let audioCtx: AudioContext | null = null;
  if (!muted && typeof AudioContext !== 'undefined') {
    try {
      audioCtx = new AudioContext();
      const srcNode = audioCtx.createMediaElementSource(video);
      const gainNode = audioCtx.createGain();
      gainNode.gain.value = Math.max(0, Math.min(1, volume));
      const dest = audioCtx.createMediaStreamDestination();
      srcNode.connect(gainNode);
      gainNode.connect(dest);
      tracks.push(...dest.stream.getAudioTracks());
    } catch {
      // Fallback: video-only if cross-origin audio graph is restricted
    }
  }

  const stream = new MediaStream(tracks);
  const { mimeType, extension } = pickRecorderMimeType();
  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 3_500_000,
  });

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const presetMeta = COLOR_PRESET_META[colorPreset];
  const filterStr = buildCanvasFilter(colorPreset, brightness, contrast, saturation);
  let thumbnailDataUrl: string | null = null;

  const paintFrame = () => {
    ctx.save();
    ctx.fillStyle = '#0E0E10';
    ctx.fillRect(0, 0, width, height);
    ctx.filter = filterStr || 'none';

    const vRatio = video.videoWidth / Math.max(1, video.videoHeight);
    const cRatio = width / height;
    let dw = width;
    let dh = height;
    if (vRatio > cRatio) {
      dh = height;
      dw = dh * vRatio;
    } else {
      dw = width;
      dh = dw / vRatio;
    }
    ctx.drawImage(video, (width - dw) / 2, (height - dh) / 2, dw, dh);
    ctx.filter = 'none';

    if (presetMeta && presetMeta.tintAlpha > 0) {
      ctx.globalAlpha = presetMeta.tintAlpha;
      ctx.fillStyle = presetMeta.tint;
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = 1;
    }

    // Active subtitle overlay
    const relTime = Math.max(0, video.currentTime - safeStart);
    const absTime = video.currentTime;
    const activeSub = subtitles.find(
      (s) =>
        (absTime >= s.startSec && absTime <= s.endSec) ||
        (relTime >= s.startSec && relTime <= s.endSec && s.endSec <= clipSpan + 0.5 && safeStart > 0 && absTime < safeStart)
    );
    if (activeSub && activeSub.text.trim()) {
      ctx.direction = isArabic ? 'rtl' : 'ltr';
      const fontSize = Math.max(24, Math.round(width * 0.044));
      ctx.font = `800 ${fontSize}px "Cairo", "Plus Jakarta Sans", sans-serif`;
      const maxW = width * 0.84;
      const lines = wrapCanvasText(ctx, activeSub.text, maxW);
      const lineH = Math.round(fontSize * 1.38);
      const blockH = lines.length * lineH + 28;
      const baseY =
        subtitlePosition === 'top'
          ? Math.round(height * 0.14)
          : subtitlePosition === 'center'
          ? Math.round(height * 0.5 - blockH / 2)
          : Math.round(height * 0.82 - blockH / 2);

      const boxW = Math.min(
        maxW + 40,
        Math.max(...lines.map((l) => ctx.measureText(l).width)) + 48
      );
      ctx.fillStyle = 'rgba(14, 14, 16, 0.72)';
      drawRoundedRect(ctx, (width - boxW) / 2, baseY, boxW, blockH, 14);
      ctx.fill();

      ctx.fillStyle = '#F5F2EB';
      ctx.textAlign = 'center';
      let ly = baseY + fontSize + 10;
      for (const line of lines) {
        ctx.fillText(line, width / 2, ly);
        ly += lineH;
      }
    }

    // Subtle brand watermark
    if (watermarkText.trim()) {
      ctx.direction = isArabic ? 'rtl' : 'ltr';
      const wmSize = Math.max(16, Math.round(width * 0.025));
      ctx.font = `700 ${wmSize}px "Cairo", "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = 'rgba(245, 242, 235, 0.8)';
      ctx.textAlign = 'center';
      ctx.fillText(watermarkText.trim(), width / 2, Math.round(height * 0.065));
    }

    ctx.restore();
  };

  paintFrame();
  thumbnailDataUrl = canvas.toDataURL('image/jpeg', 0.78);

  await new Promise<void>((resolve, reject) => {
    let rafId = 0;
    let finished = false;

    const finish = () => {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(rafId);
      video.pause();
      if (recorder.state !== 'inactive') recorder.stop();
    };

    recorder.onstop = () => {
      if (audioCtx) audioCtx.close().catch(() => {});
      resolve();
    };
    recorder.onerror = (err) => {
      if (audioCtx) audioCtx.close().catch(() => {});
      reject(err);
    };

    recorder.start(150);
    video.play().catch((err) => {
      finish();
      reject(err);
    });

    const step = () => {
      if (finished) return;
      paintFrame();
      const prog = Math.max(0, Math.min(1, (video.currentTime - safeStart) / Math.max(0.1, clipSpan)));
      if (onProgress) onProgress(Math.round(prog * 100));

      if (video.currentTime >= safeEnd || video.ended) {
        finish();
        return;
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
  });

  const blob = new Blob(chunks, { type: mimeType.split(';')[0] });
  return {
    blob,
    mimeType: mimeType.split(';')[0],
    extension,
    width,
    height,
    durationSec: Math.max(1, Math.round(outputDurationSec)),
    thumbnailDataUrl,
  };
}

export async function uploadVideoToVault(params: {
  userUid: string;
  blob: Blob;
  title: string;
  fileName: string;
  mimeType: string;
  category: MediaAssetCategory;
  aspectRatio: VideoAspectRatio | string;
  durationSec: number;
  width: number;
  height: number;
  thumbnailDataUrl?: string | null;
  aiPrompt?: string;
  editConfigJson?: string;
  parentAssetId?: number;
  replaceAssetId?: number;
  onProgress?: (pct: number) => void;
}): Promise<{ asset: MediaAsset; quota: StorageQuota }> {
  const {
    userUid,
    blob,
    title,
    fileName,
    mimeType,
    category,
    aspectRatio,
    durationSec,
    width,
    height,
    thumbnailDataUrl,
    aiPrompt,
    editConfigJson,
    parentAssetId,
    replaceAssetId,
    onProgress,
  } = params;

  const uploadResult = await new Promise<{ asset: MediaAsset; quota: StorageQuota }>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/media/upload', true);
    xhr.setRequestHeader('x-user-uid', userUid);
    xhr.setRequestHeader('Content-Type', mimeType || 'video/webm');
    xhr.setRequestHeader('x-mime-type', mimeType || 'video/webm');
    xhr.setRequestHeader('x-file-name', encodeURIComponent(fileName));
    xhr.setRequestHeader('x-asset-title', encodeURIComponent(title));
    xhr.setRequestHeader('x-asset-category', category);
    xhr.setRequestHeader('x-aspect-ratio', String(aspectRatio || '9:16'));
    xhr.setRequestHeader('x-duration-sec', String(Math.round(durationSec || 0)));
    xhr.setRequestHeader('x-width', String(Math.round(width || 0)));
    xhr.setRequestHeader('x-height', String(Math.round(height || 0)));
    if (parentAssetId) xhr.setRequestHeader('x-parent-asset-id', String(parentAssetId));
    if (replaceAssetId) xhr.setRequestHeader('x-replace-asset-id', String(replaceAssetId));

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && onProgress) {
        onProgress(Math.round((evt.loaded / evt.total) * 100));
      }
    };

    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText || '{}');
        if (xhr.status >= 200 && xhr.status < 300 && data.success) {
          resolve({ asset: data.asset, quota: data.quota });
        } else {
          reject(new Error(data.error || 'تعذر حفظ الفيديو في مساحة التخزين.'));
        }
      } catch {
        reject(new Error('تعذر قراءة استجابة الخادم أثناء رفع الفيديو.'));
      }
    };

    xhr.onerror = () => reject(new Error('انقطع الاتصال بالخادم أثناء رفع الفيديو.'));
    xhr.send(blob);
  });

  // Attach optional thumbnail / prompt / edit config via PATCH
  if (thumbnailDataUrl || aiPrompt || editConfigJson) {
    try {
      const patchRes = await fetch(`/api/media/assets/${uploadResult.asset.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-user-uid': userUid,
        },
        body: JSON.stringify({
          ...(thumbnailDataUrl ? { thumbnailDataUrl } : {}),
          ...(aiPrompt ? { aiPrompt } : {}),
          ...(editConfigJson ? { editConfigJson } : {}),
        }),
      });
      const patchData = await patchRes.json();
      if (patchRes.ok && patchData.success && patchData.asset) {
        return { asset: patchData.asset, quota: uploadResult.quota };
      }
    } catch {
      // Non-fatal; asset is already safely stored
    }
  }

  return uploadResult;
}
