'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import ReactCrop, { type PixelCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import {
  Check,
  ChevronLeft,
  Crop,
  Maximize2,
  RotateCcw,
  Upload,
} from 'lucide-react';
import ToolShell from '@/components/ToolShell';
import ErrorBanner from '@/components/ErrorBanner';
import { useToolHistory } from '@/lib/useToolHistory';
import { useFileUpload } from '@/lib/useFileUpload';

// ---------------------------------------------------------------------------
// Types & Constants
// ---------------------------------------------------------------------------
interface NaturalCrop {
  x: number;
  y: number;
  width: number;
  height: number;
}

const ASPECT_PRESETS = [
  { label: '自由', value: undefined },
  { label: '1:1', value: 1 },
  { label: '4:3', value: 4 / 3 },
  { label: '16:9', value: 16 / 9 },
  { label: '9:16', value: 9 / 16 },
] as const;

const SCALE_MIN = 0.25;
const SCALE_MAX = 3;
const SCALE_STEP = 0.1;

// ---------------------------------------------------------------------------
// Coordinate helpers — these ONLY use DOM metrics, never state
// ---------------------------------------------------------------------------
function pixelToNatural(pixel: PixelCrop, img: HTMLImageElement): NaturalCrop {
  const sx = img.naturalWidth / img.clientWidth;
  const sy = img.naturalHeight / img.clientHeight;
  return {
    x: Math.round(pixel.x * sx),
    y: Math.round(pixel.y * sy),
    width: Math.round(pixel.width * sx),
    height: Math.round(pixel.height * sy),
  };
}

function naturalToPixel(n: NaturalCrop, img: HTMLImageElement): PixelCrop {
  const sx = img.naturalWidth / img.clientWidth;
  const sy = img.naturalHeight / img.clientHeight;
  return {
    unit: 'px',
    x: Math.round(n.x / sx),
    y: Math.round(n.y / sy),
    width: Math.round(n.width / sx),
    height: Math.round(n.height / sy),
  };
}

function clampNatural(n: NaturalCrop, iw: number, ih: number): NaturalCrop {
  return {
    x: Math.max(0, Math.min(n.x, iw - 1)),
    y: Math.max(0, Math.min(n.y, ih - 1)),
    width: Math.max(1, Math.min(n.width, iw - n.x)),
    height: Math.max(1, Math.min(n.height, ih - n.y)),
  };
}

function centerAspectCrop(dw: number, dh: number, aspect: number): PixelCrop {
  const w = dw * 0.8;
  const h = w / aspect;
  if (h <= dh) {
    return {
      unit: 'px',
      x: Math.round((dw - w) / 2),
      y: Math.round((dh - h) / 2),
      width: Math.round(w),
      height: Math.round(h),
    };
  }
  const h2 = dh * 0.8;
  const w2 = h2 * aspect;
  return {
    unit: 'px',
    x: Math.round((dw - w2) / 2),
    y: Math.round((dh - h2) / 2),
    width: Math.round(w2),
    height: Math.round(h2),
  };
}

// ===========================================================================
// Main Component
// ===========================================================================
export default function ImageCrop() {
  useToolHistory('image-crop');

  // --- core state ---
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [cropped, setCropped] = useState('');
  const [contentType, setContentType] = useState('');
  const [error, setError] = useState('');

  // --- crop state ---
  const [naturalCrop, setNaturalCrop] = useState<NaturalCrop>({
    x: 0,
    y: 0,
    width: 0,
    height: 0,
  });
  const [pixelCrop, setPixelCrop] = useState<PixelCrop | undefined>(undefined);
  const [aspect, setAspect] = useState<number | undefined>();

  // --- zoom & fullscreen ---
  const [scale, setScale] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const scaleRef = useRef(scale);
  scaleRef.current = scale;

  // --- refs ---
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const cropContainerRef = useRef<HTMLDivElement>(null);
  const fullscreenContainerRef = useRef<HTMLDivElement>(null);
  const initialisedRef = useRef(false);
  const fromInputsRef = useRef(false);
  const fromNaturalRef = useRef(false);

  const pendingCropRef = useRef<PixelCrop | null>(null);
  const rafRef = useRef<number | null>(null);
  const pinchBaseRef = useRef<{ dist: number; scale: number } | null>(null);

  const displayWidth = Math.round(imageSize.width * scale) || 0;
  const shown = !isFullscreen;

  const processFile = useCallback((f: File) => {
    setError('');
    setFile(f);
    setCropped('');
    setScale(1);
    setAspect(undefined);
    setPixelCrop(undefined);
    setContentType(f.type);
    initialisedRef.current = false;
    const r = new FileReader();
    r.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        setImageSize({ width: img.naturalWidth, height: img.naturalHeight });
        setPreview(ev.target?.result as string);
      };
      img.src = ev.target?.result as string;
    };
    r.readAsDataURL(f);
  }, []);

  const { isDragging, dropProps } = useFileUpload({
    onFiles: (files) => processFile(files[0]),
    accept: 'image/*',
    onReject: setError,
  });

  const onImageLoad = useCallback(
    (e: React.SyntheticEvent<HTMLImageElement>) => {
      const img = e.currentTarget;
      imgRef.current = img;
      const cw = img.clientWidth;
      const ch = img.clientHeight;

      if (!initialisedRef.current) {
        initialisedRef.current = true;
        const nw = img.naturalWidth;
        const nh = img.naturalHeight;
        const init: PixelCrop = aspect
          ? centerAspectCrop(cw, ch, aspect)
          : { unit: 'px', x: 0, y: 0, width: cw, height: ch };
        setPixelCrop(init);
        setNaturalCrop({ x: 0, y: 0, width: nw, height: nh });
      } else {
        setNaturalCrop((nat) => {
          fromNaturalRef.current = true;
          setPixelCrop(naturalToPixel(nat, img));
          return nat;
        });
      }
    },
    [aspect]
  );

  const onCropChange = useCallback((pc: PixelCrop) => {
    if (fromInputsRef.current || fromNaturalRef.current) return;
    const img = imgRef.current;
    if (!img) return;
    pendingCropRef.current = pc;
    if (rafRef.current === null) {
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        const latest = pendingCropRef.current;
        if (!latest) return;
        pendingCropRef.current = null;
        setPixelCrop(latest);
        setNaturalCrop(pixelToNatural(latest, img));
      });
    }
  }, []);

  useEffect(
    () => () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    },
    []
  );

  const handleInputChange = useCallback(
    (field: keyof NaturalCrop, val: string) => {
      const num = Math.max(0, parseInt(val) || 0);
      setNaturalCrop((prev) => {
        const next = clampNatural(
          { ...prev, [field]: num },
          imageSize.width,
          imageSize.height
        );
        const img = imgRef.current;
        if (img) {
          fromInputsRef.current = true;
          setPixelCrop(naturalToPixel(next, img));
          requestAnimationFrame(() => {
            fromInputsRef.current = false;
          });
        }
        return next;
      });
    },
    [imageSize]
  );

  const handleAspect = useCallback((a: number | undefined) => {
    setAspect(a);
    const img = imgRef.current;
    if (!img) return;
    if (a) {
      const nc = centerAspectCrop(img.clientWidth, img.clientHeight, a);
      setPixelCrop(nc);
      setNaturalCrop(pixelToNatural(nc, img));
    }
  }, []);

  const zoomIn = useCallback(
    () =>
      setScale((s) =>
        Math.min(SCALE_MAX, Math.round((s + SCALE_STEP) * 100) / 100)
      ),
    []
  );
  const zoomOut = useCallback(
    () =>
      setScale((s) =>
        Math.max(SCALE_MIN, Math.round((s - SCALE_STEP) * 100) / 100)
      ),
    []
  );
  const resetZoom = useCallback(() => setScale(1), []);

  const handleWheel = useCallback(
    (e: WheelEvent) => {
      const activeEl = cropContainerRef.current;
      const fsEl = fullscreenContainerRef.current;
      const target = e.target as HTMLElement;
      const inCropZone = activeEl?.contains(target) || fsEl?.contains(target);
      if (!inCropZone) return;
      e.preventDefault();
      if (e.deltaY < 0) zoomIn();
      else zoomOut();
    },
    [zoomIn, zoomOut]
  );

  const getDist = (t: TouchList) => {
    const dx = t[0].clientX - t[1].clientX;
    const dy = t[0].clientY - t[1].clientY;
    return Math.sqrt(dx * dx + dy * dy);
  };

  const onTouchStart = useCallback((e: TouchEvent) => {
    if (e.touches.length === 2) {
      pinchBaseRef.current = {
        dist: getDist(e.touches),
        scale: scaleRef.current,
      };
    }
  }, []);

  const onTouchMove = useCallback((e: TouchEvent) => {
    if (e.touches.length !== 2 || !pinchBaseRef.current) return;
    const ratio = getDist(e.touches) / pinchBaseRef.current.dist;
    setScale(
      Math.max(
        SCALE_MIN,
        Math.min(
          SCALE_MAX,
          Math.round(pinchBaseRef.current.scale * ratio * 100) / 100
        )
      )
    );
  }, []);

  const onTouchEnd = useCallback(() => {
    pinchBaseRef.current = null;
  }, []);

  useEffect(() => {
    if (!file) return;
    const onWheel = handleWheel;
    document.addEventListener('wheel', onWheel, { passive: false });
    document.addEventListener('touchstart', onTouchStart, { passive: false });
    document.addEventListener('touchmove', onTouchMove, { passive: false });
    document.addEventListener('touchend', onTouchEnd);
    return () => {
      document.removeEventListener('wheel', onWheel);
      document.removeEventListener('touchstart', onTouchStart);
      document.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('touchend', onTouchEnd);
    };
  }, [file, handleWheel, onTouchStart, onTouchMove, onTouchEnd]);

  useEffect(() => {
    if (!isFullscreen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false);
    };
    window.addEventListener('keydown', onEsc);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onEsc);
      document.body.style.overflow = '';
    };
  }, [isFullscreen]);

  const doCrop = useCallback(() => {
    if (!preview) return;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = naturalCrop.width;
      c.height = naturalCrop.height;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(
        img,
        naturalCrop.x,
        naturalCrop.y,
        naturalCrop.width,
        naturalCrop.height,
        0,
        0,
        naturalCrop.width,
        naturalCrop.height
      );
      setCropped(c.toDataURL(contentType || 'image/png'));
    };
    img.src = preview;
  }, [preview, naturalCrop, contentType]);

  const handleReset = useCallback(() => {
    setFile(null);
    setPreview('');
    setCropped('');
    setPixelCrop(undefined);
    setNaturalCrop({ x: 0, y: 0, width: 0, height: 0 });
    setAspect(undefined);
    setScale(1);
    setIsFullscreen(false);
    initialisedRef.current = false;
    imgRef.current = null;
  }, []);

  const handleDownload = useCallback(() => {
    if (!cropped || !file) return;
    const ext =
      contentType === 'image/jpeg'
        ? '.jpg'
        : contentType === 'image/webp'
          ? '.webp'
          : '.png';
    const a = document.createElement('a');
    a.href = cropped;
    a.download = `cropped_${file.name.replace(/\.[^.]+$/, '')}${ext}`;
    a.click();
  }, [cropped, file, contentType]);

  useEffect(() => {
    if (fromNaturalRef.current) {
      fromNaturalRef.current = false;
    }
  });

  // 裁剪区挂载 native-cursor，确保拖拽选区与手柄不与自定义硬件光标冲突
  const cropZone = (containerClassName: string) => (
    <div
      ref={cropContainerRef}
      className={`native-cursor ${containerClassName}`}
      data-native-cursor="true"
    >
      <ReactCrop
        crop={pixelCrop}
        aspect={aspect}
        onChange={onCropChange}
        minWidth={10}
        minHeight={10}
        ruleOfThirds
      >
        <img
          ref={imgRef}
          src={preview}
          alt="裁剪编辑"
          style={{ width: displayWidth || undefined, height: 'auto' }}
          onLoad={onImageLoad}
          draggable={false}
        />
      </ReactCrop>
    </div>
  );

  // 全屏裁剪遮罩层（双主题玻璃顶底栏）
  const fsOverlay = isFullscreen && file && (
    <div
      ref={fullscreenContainerRef}
      className="fixed inset-0 z-[100] flex flex-col"
      style={{
        backgroundColor: 'var(--home-bg)',
        color: 'var(--home-text-primary)',
      }}
    >
      <div
        className="flex items-center justify-between gap-2 px-4 py-2.5 shrink-0 border-b backdrop-blur-xl"
        style={{
          background: 'var(--home-glass-bg)',
          borderColor: 'var(--home-divider)',
        }}
      >
        <button
          type="button"
          onClick={() => setIsFullscreen(false)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-medium transition-colors cursor-pointer"
          style={{
            backgroundColor: 'var(--home-input-bg)',
            border: '1px solid var(--home-border-subtle)',
            color: 'var(--home-text-primary)',
          }}
        >
          <ChevronLeft className="w-4 h-4" />
          退出全屏
        </button>
        <span
          className="text-xs sm:text-sm font-mono tabular-nums truncate"
          style={{ color: 'var(--home-text-secondary)' }}
        >
          {imageSize.width}×{imageSize.height} · 选区 {naturalCrop.width}×
          {naturalCrop.height}
        </span>
        <div className="flex items-center gap-2 shrink-0">
          <div
            className="site-focus-shell flex items-center rounded-lg px-2 py-1"
            style={{
              backgroundColor: 'var(--home-input-bg)',
              border: '1px solid var(--home-border-subtle)',
            }}
          >
            <input
              type="number"
              value={Math.round(scale * 100)}
              onChange={(e) => {
                const v = parseInt(e.target.value) || 100;
                setScale(
                  Math.max(SCALE_MIN * 100, Math.min(SCALE_MAX * 100, v)) / 100
                );
              }}
              className="site-focus-inner w-12 text-xs text-center bg-transparent font-mono"
              style={{ color: 'var(--home-text-primary)' }}
              min={Math.round(SCALE_MIN * 100)}
              max={Math.round(SCALE_MAX * 100)}
              step={5}
            />
            <span
              className="text-xs ml-0.5"
              style={{ color: 'var(--home-text-secondary)' }}
            >
              %
            </span>
          </div>
          {scale !== 1 && (
            <button
              type="button"
              onClick={resetZoom}
              className="text-xs font-medium cursor-pointer"
              style={{ color: 'var(--home-accent-ink)' }}
            >
              重置缩放
            </button>
          )}
        </div>
      </div>

      {cropZone('flex-1 overflow-auto p-4')}

      <div
        className="shrink-0 backdrop-blur-xl border-t px-4 py-2.5 safe-area-bottom"
        style={{
          background: 'var(--home-glass-bg)',
          borderColor: 'var(--home-divider)',
        }}
      >
        <div className="flex items-center gap-2.5 justify-center flex-wrap">
          <div className="flex gap-1.5 flex-wrap justify-center">
            {ASPECT_PRESETS.map((p) => {
              const active = aspect === p.value;
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => handleAspect(p.value)}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--home-btn-primary-bg)',
                          color: 'var(--home-btn-primary-fg)',
                        }
                      : {
                          backgroundColor: 'var(--home-input-bg)',
                          color: 'var(--home-text-primary)',
                          border: '1px solid var(--home-border-subtle)',
                        }
                  }
                >
                  {p.label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => {
              doCrop();
              setIsFullscreen(false);
            }}
            className="px-4 py-1.5 rounded-xl text-sm font-bold active:scale-[0.97] cursor-pointer"
            style={{
              backgroundColor: 'var(--home-btn-primary-bg)',
              color: 'var(--home-btn-primary-fg)',
            }}
          >
            裁剪
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {fsOverlay}
      {shown && (
        <ToolShell
          title="图片裁剪"
          toolId="image-crop"
          category="image"
          maxWidth="4xl"
          icon={
            <Crop
              className="w-4 h-4"
              style={{ color: 'var(--home-accent-ink)' }}
              strokeWidth={2.1}
            />
          }
        >
          <div className="animate-fade-in">
            {/* ① Upload */}
            <div
              className="glass-card p-6 sm:p-8 cursor-pointer transition-all duration-200"
              style={
                isDragging
                  ? {
                      borderColor: 'var(--home-accent)',
                      backgroundColor: 'var(--home-tag-bg)',
                    }
                  : undefined
              }
              onClick={() => fileInputRef.current?.click()}
              {...dropProps}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) processFile(f);
                }}
                className="hidden"
              />
              {preview ? (
                <div className="text-center">
                  <img
                    src={preview}
                    alt="原图"
                    className="max-h-48 mx-auto rounded-xl shadow-lg"
                  />
                  <p
                    className="text-sm mt-2.5"
                    style={{ color: 'var(--home-text-secondary)' }}
                  >
                    {file?.name} · {imageSize.width} × {imageSize.height} 像素
                  </p>
                </div>
              ) : (
                <div className="py-10 sm:py-12 text-center">
                  <div
                    className="w-16 h-16 mx-auto mb-4 rounded-2xl flex items-center justify-center"
                    style={{
                      background: 'var(--home-icon-bg)',
                      border: '1px solid var(--home-icon-border)',
                      color: 'var(--home-accent-ink)',
                    }}
                  >
                    <Upload className="w-7 h-7" strokeWidth={1.8} />
                  </div>
                  <p
                    className="font-semibold mb-1.5"
                    style={{ color: 'var(--home-text-primary)' }}
                  >
                    点击选择 · 拖拽到此处 · 或按 Ctrl+V 粘贴
                  </p>
                  <p
                    className="text-sm"
                    style={{ color: 'var(--home-text-secondary)' }}
                  >
                    支持 JPG、PNG、WebP 格式
                  </p>
                </div>
              )}
            </div>

            {error && (
              <div className="mt-4">
                <ErrorBanner message={error} onDismiss={() => setError('')} />
              </div>
            )}

            {/* ② Controls */}
            {file && (
              <div className="mt-6 glass-card p-5 sm:p-6 animate-slide-up">
                <div className="flex gap-2 mb-5 flex-wrap">
                  {ASPECT_PRESETS.map((p) => {
                    const active = aspect === p.value;
                    return (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => handleAspect(p.value)}
                        className="px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer"
                        style={
                          active
                            ? {
                                backgroundColor: 'var(--home-btn-primary-bg)',
                                color: 'var(--home-btn-primary-fg)',
                              }
                            : {
                                backgroundColor: 'var(--home-input-bg)',
                                color: 'var(--home-text-primary)',
                                border: '1px solid var(--home-border-subtle)',
                              }
                        }
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between mb-4">
                  <span
                    className="text-sm font-semibold"
                    style={{ color: 'var(--home-text-primary)' }}
                  >
                    裁剪参数
                  </span>
                  <span
                    className="text-sm font-mono tabular-nums"
                    style={{ color: 'var(--home-text-secondary)' }}
                  >
                    {naturalCrop.width} × {naturalCrop.height} 像素
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-6">
                  {(
                    [
                      ['X 坐标', 'x', naturalCrop.x, 0, imageSize.width],
                      ['Y 坐标', 'y', naturalCrop.y, 0, imageSize.height],
                      ['宽度', 'width', naturalCrop.width, 1, imageSize.width],
                      ['高度', 'height', naturalCrop.height, 1, imageSize.height],
                    ] as const
                  ).map(([label, field, value, min, max]) => (
                    <div key={label}>
                      <label
                        className="block text-xs font-medium mb-1.5"
                        style={{ color: 'var(--home-text-secondary)' }}
                      >
                        {label}
                      </label>
                      <div
                        className="site-focus-shell rounded-xl px-3.5 py-2"
                        style={{
                          backgroundColor: 'var(--home-input-bg)',
                          border: '1px solid var(--home-border-subtle)',
                        }}
                      >
                        <input
                          type="number"
                          value={value}
                          onChange={(e) =>
                            handleInputChange(field, e.target.value)
                          }
                          className="site-focus-inner w-full bg-transparent text-sm font-mono"
                          style={{ color: 'var(--home-text-primary)' }}
                          min={min}
                          max={max}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={doCrop}
                    className="flex-1 py-3 rounded-xl text-sm font-bold active:scale-[0.98] cursor-pointer"
                    style={{
                      backgroundColor: 'var(--home-btn-primary-bg)',
                      color: 'var(--home-btn-primary-fg)',
                    }}
                  >
                    开始裁剪
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="px-6 py-3 rounded-xl text-sm font-medium transition-colors cursor-pointer"
                    style={{
                      backgroundColor: 'var(--home-input-bg)',
                      border: '1px solid var(--home-border-subtle)',
                      color: 'var(--home-text-primary)',
                    }}
                  >
                    重置
                  </button>
                </div>
              </div>
            )}

            {/* ③ Crop Zone */}
            {file && (
              <div className="mt-6 glass-card p-4 sm:p-5 animate-slide-up">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <span
                    className="text-sm font-semibold"
                    style={{ color: 'var(--home-text-primary)' }}
                  >
                    拖拽选区 · 滚轮缩放
                  </span>
                  <div className="flex items-center gap-2">
                    <span
                      className="text-xs sm:text-sm font-mono"
                      style={{ color: 'var(--home-text-secondary)' }}
                    >
                      原始: {imageSize.width} × {imageSize.height}
                    </span>
                    <div
                      className="site-focus-shell flex items-center rounded-lg px-2 py-0.5"
                      style={{
                        backgroundColor: 'var(--home-input-bg)',
                        border: '1px solid var(--home-border-subtle)',
                      }}
                    >
                      <input
                        type="number"
                        value={Math.round(scale * 100)}
                        onChange={(e) => {
                          const v = parseInt(e.target.value) || 100;
                          setScale(
                            Math.max(
                              SCALE_MIN * 100,
                              Math.min(SCALE_MAX * 100, v)
                            ) / 100
                          );
                        }}
                        className="site-focus-inner w-12 text-xs text-center bg-transparent font-mono"
                        style={{ color: 'var(--home-text-primary)' }}
                        min={Math.round(SCALE_MIN * 100)}
                        max={Math.round(SCALE_MAX * 100)}
                        step={5}
                      />
                      <span
                        className="text-xs ml-0.5"
                        style={{ color: 'var(--home-text-secondary)' }}
                      >
                        %
                      </span>
                    </div>
                    {scale !== 1 && (
                      <button
                        type="button"
                        onClick={resetZoom}
                        aria-label="重置缩放"
                        title="重置缩放"
                        className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer"
                        style={{
                          backgroundColor: 'var(--home-tag-bg)',
                          color: 'var(--home-accent-ink)',
                        }}
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsFullscreen(true)}
                      aria-label="全屏裁剪"
                      title="全屏裁剪"
                      className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer"
                      style={{
                        backgroundColor: 'var(--home-input-bg)',
                        border: '1px solid var(--home-border-subtle)',
                        color: 'var(--home-text-primary)',
                      }}
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                {cropZone('overflow-auto max-h-[55vh] rounded-xl')}
              </div>
            )}

            {/* ④ Result */}
            {cropped && (
              <div className="mt-6 glass-card p-5 sm:p-6 animate-slide-up">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-6 h-6 rounded-full flex items-center justify-center"
                      style={{
                        backgroundColor: 'rgba(16, 185, 129, 0.16)',
                        color: '#059669',
                      }}
                    >
                      <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                    </div>
                    <span
                      className="font-semibold"
                      style={{ color: 'var(--home-text-primary)' }}
                    >
                      裁剪完成
                    </span>
                  </div>
                  <span
                    className="text-sm font-mono tabular-nums"
                    style={{ color: 'var(--home-text-secondary)' }}
                  >
                    {naturalCrop.width} × {naturalCrop.height} 像素
                  </span>
                </div>
                <img
                  src={cropped}
                  alt="裁剪后"
                  className="max-h-64 mx-auto rounded-xl shadow-lg mb-6"
                />
                <button
                  type="button"
                  onClick={handleDownload}
                  className="w-full py-3 rounded-xl text-sm font-bold active:scale-[0.98] cursor-pointer"
                  style={{
                    backgroundColor: 'var(--home-btn-primary-bg)',
                    color: 'var(--home-btn-primary-fg)',
                  }}
                >
                  下载裁剪图片
                </button>
              </div>
            )}
          </div>
        </ToolShell>
      )}
    </>
  );
}
