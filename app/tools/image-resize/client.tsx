'use client';

import { useState, useRef } from 'react';
import { Check, Maximize2, Upload } from 'lucide-react';
import ToolShell from '@/components/ToolShell';
import ErrorBanner from '@/components/ErrorBanner';
import { useToolHistory } from '@/lib/useToolHistory';
import { useFileUpload } from '@/lib/useFileUpload';

export default function ImageResize() {
  useToolHistory('image-resize');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>('');
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [newWidth, setNewWidth] = useState<number>(0);
  const [newHeight, setNewHeight] = useState<number>(0);
  const [lockRatio, setLockRatio] = useState(true);
  const [resized, setResized] = useState<string>('');
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = (selectedFile: File) => {
    setError('');
    setFile(selectedFile);
    setResized('');
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        setImageSize({ width: img.width, height: img.height });
        setNewWidth(img.width);
        setNewHeight(img.height);
      };
      img.src = event.target?.result as string;
      setPreview(event.target?.result as string);
    };
    reader.readAsDataURL(selectedFile);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      processFile(selectedFile);
    }
  };

  const { isDragging, dropProps } = useFileUpload({
    onFiles: (files) => processFile(files[0]),
    accept: 'image/*',
    onReject: setError,
  });

  const handleWidthChange = (value: string) => {
    const w = parseInt(value) || 0;
    setNewWidth(w);
    if (lockRatio && imageSize.width > 0) {
      setNewHeight(Math.round((w / imageSize.width) * imageSize.height));
    }
  };

  const handleHeightChange = (value: string) => {
    const h = parseInt(value) || 0;
    setNewHeight(h);
    if (lockRatio && imageSize.height > 0) {
      setNewWidth(Math.round((h / imageSize.height) * imageSize.width));
    }
  };

  const handleResize = () => {
    if (!preview || newWidth <= 0 || newHeight <= 0) return;

    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = newWidth;
      canvas.height = newHeight;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.drawImage(img, 0, 0, newWidth, newHeight);

      const resizedDataUrl = canvas.toDataURL('image/png');
      setResized(resizedDataUrl);
    };
    img.src = preview;
  };

  const handleDownload = () => {
    if (!resized || !file) return;

    const link = document.createElement('a');
    link.href = resized;
    // 输出恒为 PNG，文件名必须跟着走，不能沿用原扩展名
    link.download = `resized_${file.name.replace(/\.[^.]+$/, '')}.png`;
    link.click();
  };

  return (
    <ToolShell
      title="图片调整大小"
      toolId="image-resize"
      category="image"
      maxWidth="4xl"
      icon={
        <Maximize2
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
              <p
                className="text-center text-sm font-mono mt-2.5"
                style={{ color: 'var(--home-text-secondary)' }}
              >
                {imageSize.width} × {imageSize.height} 像素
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
                支持各种常见图片格式，输出为 PNG
              </p>
            </div>
          )}
        </div>

        {error && (
          <div className="mt-4">
            <ErrorBanner message={error} onDismiss={() => setError('')} />
          </div>
        )}

        {/* Resize Settings */}
        {file && (
          <div className="mt-6 glass-card p-5 sm:p-6 animate-slide-up">
            <div className="flex items-center justify-between mb-4">
              <span
                className="text-sm font-semibold"
                style={{ color: 'var(--home-text-primary)' }}
              >
                调整大小
              </span>
              <span
                className="text-sm font-mono tabular-nums"
                style={{ color: 'var(--home-text-secondary)' }}
              >
                原始尺寸: {imageSize.width} × {imageSize.height}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label
                  className="block text-xs font-medium mb-1.5"
                  style={{ color: 'var(--home-text-secondary)' }}
                >
                  宽度 (px)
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
                    value={newWidth || ''}
                    onChange={(e) => handleWidthChange(e.target.value)}
                    className="site-focus-inner w-full bg-transparent text-sm font-mono"
                    style={{ color: 'var(--home-text-primary)' }}
                    min="1"
                  />
                </div>
              </div>
              <div>
                <label
                  className="block text-xs font-medium mb-1.5"
                  style={{ color: 'var(--home-text-secondary)' }}
                >
                  高度 (px)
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
                    value={newHeight || ''}
                    onChange={(e) => handleHeightChange(e.target.value)}
                    className="site-focus-inner w-full bg-transparent text-sm font-mono"
                    style={{ color: 'var(--home-text-primary)' }}
                    min="1"
                  />
                </div>
              </div>
            </div>

            <label className="inline-flex items-center gap-2.5 mb-6 cursor-pointer select-none">
              <div className="relative">
                <input
                  type="checkbox"
                  checked={lockRatio}
                  onChange={(e) => setLockRatio(e.target.checked)}
                  className="sr-only"
                />
                <div
                  className="w-5 h-5 rounded-md transition-all duration-150 flex items-center justify-center"
                  style={
                    lockRatio
                      ? {
                          backgroundColor: 'var(--home-btn-primary-bg)',
                          color: 'var(--home-btn-primary-fg)',
                          border: '1px solid transparent',
                        }
                      : {
                          backgroundColor: 'var(--home-input-bg)',
                          border: '1.5px solid var(--home-border-strong)',
                        }
                  }
                >
                  {lockRatio && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                </div>
              </div>
              <span
                className="text-sm font-medium"
                style={{ color: 'var(--home-text-primary)' }}
              >
                锁定宽高比
              </span>
            </label>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleResize}
                disabled={newWidth <= 0 || newHeight <= 0}
                className="flex-1 py-3 rounded-xl text-sm font-bold transition-all hover:opacity-95 active:scale-[0.99] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                style={{
                  backgroundColor: 'var(--home-btn-primary-bg)',
                  color: 'var(--home-btn-primary-fg)',
                }}
              >
                调整大小
              </button>
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setPreview('');
                  setResized('');
                  setNewWidth(0);
                  setNewHeight(0);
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
        {resized && (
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
                  调整完成
                </span>
              </div>
              <span
                className="text-sm font-mono tabular-nums"
                style={{ color: 'var(--home-text-secondary)' }}
              >
                {newWidth} × {newHeight} 像素
              </span>
            </div>

            <img
              src={resized}
              alt="调整后"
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
              下载调整后的图片
            </button>
          </div>
        )}
      </div>
    </ToolShell>
  );
}
