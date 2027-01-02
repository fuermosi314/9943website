'use client';

import { useState, useRef, useEffect } from 'react';
import { RefreshCw, Upload } from 'lucide-react';
import ToolShell from '@/components/ToolShell';
import ErrorBanner from '@/components/ErrorBanner';
import { useToolHistory } from '@/lib/useToolHistory';
import { useFileUpload } from '@/lib/useFileUpload';

type Format = 'image/png' | 'image/jpeg' | 'image/webp' | 'image/bmp';

const FORMAT_OPTIONS: { label: string; value: Format; ext: string }[] = [
  { label: 'PNG', value: 'image/png', ext: 'png' },
  { label: 'JPG', value: 'image/jpeg', ext: 'jpg' },
  { label: 'WebP', value: 'image/webp', ext: 'webp' },
  { label: 'BMP', value: 'image/bmp', ext: 'bmp' },
];

/** canvas 遇到不支持编码的格式会静默退回 PNG，所以每个格式都要实测一次 */
function supportsFormat(mime: Format): boolean {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    return canvas.toDataURL(mime).startsWith(`data:${mime}`);
  } catch {
    return false;
  }
}

/** 从 dataURL 的真实 MIME 推扩展名，不假定所选格式一定生效（BMP 就会退回 PNG） */
function extFromDataUrl(dataUrl: string): string {
  if (dataUrl.startsWith('data:image/webp')) return 'webp';
  if (dataUrl.startsWith('data:image/jpeg')) return 'jpg';
  if (dataUrl.startsWith('data:image/bmp')) return 'bmp';
  return 'png';
}

export default function ImageConvert() {
  useToolHistory('image-convert');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>('');
  const [targetFormat, setTargetFormat] = useState<Format>('image/png');
  const [quality, setQuality] = useState(90);
  const [isConverting, setIsConverting] = useState(false);
  const [error, setError] = useState('');
  const [availableFormats, setAvailableFormats] = useState(FORMAT_OPTIONS);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setAvailableFormats(FORMAT_OPTIONS.filter((o) => supportsFormat(o.value)));
  }, []);

  const processFile = (selectedFile: File) => {
    setError('');
    setFile(selectedFile);
    const reader = new FileReader();
    reader.onload = (event) => {
      setPreview(event.target?.result as string);
    };
    reader.readAsDataURL(selectedFile);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) processFile(selectedFile);
  };

  const { isDragging, dropProps } = useFileUpload({
    onFiles: (files) => processFile(files[0]),
    accept: 'image/*',
    onReject: setError,
  });

  const showQualitySlider =
    targetFormat === 'image/jpeg' || targetFormat === 'image/webp';

  const handleConvert = () => {
    if (!preview) return;
    setIsConverting(true);

    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setIsConverting(false);
        return;
      }

      // JPEG 和 BMP 不支持透明度，铺白色背景避免透明区域变黑
      if (targetFormat === 'image/jpeg' || targetFormat === 'image/bmp') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      ctx.drawImage(img, 0, 0);

      const exportQuality = showQualitySlider ? quality / 100 : undefined;
      const dataUrl = canvas.toDataURL(targetFormat, exportQuality);

      const ext = extFromDataUrl(dataUrl);
      const baseName = file?.name.replace(/\.[^.]+$/, '') ?? 'image';

      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `${baseName}.${ext}`;
      link.click();

      setIsConverting(false);
    };
    img.onerror = () => setIsConverting(false);
    img.src = preview;
  };

  const handleReset = () => {
    setFile(null);
    setPreview('');
    setTargetFormat('image/png');
    setQuality(90);
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  return (
    <ToolShell
      title="图片格式转换"
      toolId="image-convert"
      category="image"
      maxWidth="4xl"
      icon={
        <RefreshCw
          className="w-4 h-4"
          style={{ color: 'var(--home-accent-ink)' }}
          strokeWidth={2.1}
        />
      }
    >
      <div className="animate-fade-in">
        {/* Upload Area */}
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
            onChange={handleFileChange}
            className="hidden"
          />

          {preview ? (
            <div className="p-2 sm:p-4">
              <img
                src={preview}
                alt="预览"
                className="max-h-64 mx-auto rounded-xl shadow-lg"
              />
              {file && (
                <p
                  className="text-center text-sm mt-3"
                  style={{ color: 'var(--home-text-secondary)' }}
                >
                  {file.name} ({formatSize(file.size)})
                </p>
              )}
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
                支持 JPG、PNG、WebP、BMP 等常见图片格式
              </p>
            </div>
          )}
        </div>

        {error && (
          <div className="mt-4">
            <ErrorBanner message={error} onDismiss={() => setError('')} />
          </div>
        )}

        {/* Format Selection */}
        {file && (
          <div className="mt-6 glass-card p-5 sm:p-6 animate-slide-up">
            <h3
              className="text-sm font-semibold mb-4"
              style={{ color: 'var(--home-text-primary)' }}
            >
              目标格式
            </h3>
            <div
              className={`grid gap-3 ${
                availableFormats.length >= 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'
              }`}
            >
              {availableFormats.map((opt) => {
                const active = targetFormat === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setTargetFormat(opt.value)}
                    className="py-3 rounded-xl text-sm font-semibold transition-all cursor-pointer"
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--home-btn-primary-bg)',
                            color: 'var(--home-btn-primary-fg)',
                            border: '1px solid transparent',
                          }
                        : {
                            backgroundColor: 'var(--home-input-bg)',
                            color: 'var(--home-text-primary)',
                            border: '1px solid var(--home-border-subtle)',
                          }
                    }
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Quality Slider (JPG/WebP only) */}
            {showQualitySlider && (
              <div className="mt-6">
                <div className="flex items-center justify-between mb-2">
                  <span
                    className="text-sm font-medium"
                    style={{ color: 'var(--home-text-secondary)' }}
                  >
                    输出质量
                  </span>
                  <span
                    className="text-sm font-bold font-mono tabular-nums"
                    style={{ color: 'var(--home-accent-ink)' }}
                  >
                    {quality}%
                  </span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="100"
                  value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))}
                  className="w-full h-2 rounded-full cursor-pointer"
                  style={{
                    backgroundColor: 'var(--home-chip-muted-bg)',
                    accentColor: 'var(--home-accent)',
                  }}
                />
                <div className="flex justify-between mt-1">
                  <span
                    className="text-xs"
                    style={{ color: 'var(--home-text-secondary)' }}
                  >
                    10%
                  </span>
                  <span
                    className="text-xs"
                    style={{ color: 'var(--home-text-secondary)' }}
                  >
                    100%
                  </span>
                </div>
              </div>
            )}

            <div className="flex gap-3 mt-6">
              <button
                type="button"
                onClick={handleConvert}
                disabled={isConverting}
                className="flex-1 py-3 rounded-xl text-sm font-bold transition-all hover:opacity-95 active:scale-[0.99] disabled:opacity-50 cursor-pointer"
                style={{
                  backgroundColor: 'var(--home-btn-primary-bg)',
                  color: 'var(--home-btn-primary-fg)',
                }}
              >
                {isConverting ? '转换中...' : '转换并下载'}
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
      </div>
    </ToolShell>
  );
}
