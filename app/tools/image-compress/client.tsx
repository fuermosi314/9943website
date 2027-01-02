'use client';

import { useState, useRef, useEffect } from 'react';
import { Check, Image as ImageIcon, Upload } from 'lucide-react';
import ToolShell from '@/components/ToolShell';
import ErrorBanner from '@/components/ErrorBanner';
import { useToolHistory } from '@/lib/useToolHistory';
import { useFileUpload } from '@/lib/useFileUpload';

type OutFormat = 'image/webp' | 'image/jpeg';

const FORMAT_OPTIONS: { label: string; value: OutFormat; ext: string }[] = [
  { label: 'WebP', value: 'image/webp', ext: 'webp' },
  { label: 'JPG', value: 'image/jpeg', ext: 'jpg' },
];

/** canvas 遇到不支持编码的格式会静默退回 PNG，所以必须实测一次再决定要不要给这个选项 */
function detectWebpSupport(): boolean {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    return canvas.toDataURL('image/webp').startsWith('data:image/webp');
  } catch {
    return false;
  }
}

/** 从 dataURL 的真实 MIME 推扩展名，不假定请求的格式一定生效 */
function extFromDataUrl(dataUrl: string): string {
  if (dataUrl.startsWith('data:image/webp')) return 'webp';
  if (dataUrl.startsWith('data:image/jpeg')) return 'jpg';
  return 'png';
}

export default function ImageCompress() {
  useToolHistory('image-compress');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>('');
  const [quality, setQuality] = useState(80);
  const [format, setFormat] = useState<OutFormat>('image/webp');
  const [webpSupported, setWebpSupported] = useState(true);
  const [compressed, setCompressed] = useState<string>('');
  const [compressedSize, setCompressedSize] = useState<number>(0);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const ok = detectWebpSupport();
    setWebpSupported(ok);
    if (!ok) setFormat('image/jpeg');
  }, []);

  const processFile = (selectedFile: File) => {
    setError('');
    setFile(selectedFile);
    setCompressed('');
    const reader = new FileReader();
    reader.onload = (event) => {
      setPreview(event.target?.result as string);
    };
    reader.readAsDataURL(selectedFile);
  };

  const { isDragging, dropProps } = useFileUpload({
    onFiles: (files) => processFile(files[0]),
    accept: 'image/*',
    onReject: setError,
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      processFile(selectedFile);
    }
  };

  const handleCompress = () => {
    if (!preview) return;

    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // JPEG 不支持透明，不铺底会渲染成黑块；铺白底更符合预期
      if (format === 'image/jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      ctx.drawImage(img, 0, 0);
      const compressedDataUrl = canvas.toDataURL(format, quality / 100);
      setCompressed(compressedDataUrl);

      const byteString = atob(compressedDataUrl.split(',')[1]);
      setCompressedSize(byteString.length);
    };
    img.src = preview;
  };

  const handleDownload = () => {
    if (!compressed || !file) return;

    const baseName = file.name.replace(/\.[^.]+$/, '');
    const link = document.createElement('a');
    link.href = compressed;
    link.download = `compressed_${baseName}.${extFromDataUrl(compressed)}`;
    link.click();
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  return (
    <ToolShell
      title="图片压缩"
      toolId="image-compress"
      category="image"
      maxWidth="4xl"
      icon={
        <ImageIcon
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
                支持各种常见图片格式，可压缩输出 WebP 或 JPG
              </p>
            </div>
          )}
        </div>

        {error && (
          <div className="mt-4">
            <ErrorBanner message={error} onDismiss={() => setError('')} />
          </div>
        )}

        {/* Compression Settings */}
        {file && (
          <div className="mt-6 glass-card p-5 sm:p-6 animate-slide-up">
            <div className="flex items-center justify-between mb-4">
              <span
                className="text-sm font-semibold"
                style={{ color: 'var(--home-text-primary)' }}
              >
                压缩设置
              </span>
              <span
                className="text-sm font-mono tabular-nums"
                style={{ color: 'var(--home-text-secondary)' }}
              >
                原始大小: {formatSize(file.size)}
              </span>
            </div>

            <div className="flex items-center justify-between mb-2.5">
              <span
                className="text-sm font-medium"
                style={{ color: 'var(--home-text-secondary)' }}
              >
                输出格式
              </span>
              <div className="flex gap-2">
                {FORMAT_OPTIONS.filter(
                  (o) => o.value !== 'image/webp' || webpSupported
                ).map((o) => {
                  const active = format === o.value;
                  return (
                    <button
                      key={o.value}
                      type="button"
                      onClick={() => setFormat(o.value)}
                      className="px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-all cursor-pointer"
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
                      {o.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <p
              className="text-xs mb-5"
              style={{ color: 'var(--home-text-secondary)' }}
            >
              {format === 'image/webp'
                ? 'WebP 体积通常比 JPG 更小，且保留透明背景'
                : 'JPG 不保留透明，透明部分会填成白底'}
            </p>

            <div className="relative mb-6">
              <div className="flex items-center justify-between mb-2">
                <span
                  className="text-sm font-medium"
                  style={{ color: 'var(--home-text-secondary)' }}
                >
                  压缩质量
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
              <div className="flex justify-between mt-1.5">
                <span
                  className="text-xs"
                  style={{ color: 'var(--home-text-secondary)' }}
                >
                  低质量
                </span>
                <span
                  className="text-xs"
                  style={{ color: 'var(--home-text-secondary)' }}
                >
                  高质量
                </span>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleCompress}
                className="flex-1 py-3 rounded-xl text-sm font-bold transition-all hover:opacity-95 active:scale-[0.99] cursor-pointer"
                style={{
                  backgroundColor: 'var(--home-btn-primary-bg)',
                  color: 'var(--home-btn-primary-fg)',
                }}
              >
                开始压缩
              </button>
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setPreview('');
                  setCompressed('');
                }}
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

        {/* Result */}
        {compressed && (
          <div className="mt-6 glass-card p-5 sm:p-6 animate-slide-up">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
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
                  压缩完成
                </span>
              </div>
              <span
                className="text-sm font-mono tabular-nums"
                style={{ color: 'var(--home-text-secondary)' }}
              >
                压缩后: {formatSize(compressedSize)} · 节省{' '}
                {((1 - compressedSize / file!.size) * 100).toFixed(1)}%
              </span>
            </div>

            <img
              src={compressed}
              alt="压缩后"
              className="max-h-64 mx-auto rounded-xl shadow-lg mb-6"
            />

            <button
              type="button"
              onClick={handleDownload}
              className="w-full py-3 rounded-xl text-sm font-bold transition-all hover:opacity-95 active:scale-[0.99] cursor-pointer"
              style={{
                backgroundColor: 'var(--home-btn-primary-bg)',
                color: 'var(--home-btn-primary-fg)',
              }}
            >
              下载压缩图片
            </button>
          </div>
        )}
      </div>
    </ToolShell>
  );
}
