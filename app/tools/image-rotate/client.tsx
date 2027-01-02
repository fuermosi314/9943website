'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { Check, RotateCw, Upload } from 'lucide-react';
import ToolShell from '@/components/ToolShell';
import ErrorBanner from '@/components/ErrorBanner';
import { useToolHistory } from '@/lib/useToolHistory';
import { useFileUpload } from '@/lib/useFileUpload';

export default function ImageRotate() {
  useToolHistory('image-rotate');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>('');
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [rotation, setRotation] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [customAngle, setCustomAngle] = useState('');
  const [result, setResult] = useState<string>('');
  const [error, setError] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = (selectedFile: File) => {
    setError('');
    setFile(selectedFile);
    setResult('');
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
    setCustomAngle('');
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        setImageSize({ width: img.width, height: img.height });
      };
      img.src = event.target?.result as string;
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

  const updatePreview = useCallback(() => {
    if (!preview || !canvasRef.current) return;

    const img = new Image();
    img.onload = () => {
      const canvas = canvasRef.current!;
      const rad = (rotation * Math.PI) / 180;
      const absCos = Math.abs(Math.cos(rad));
      const absSin = Math.abs(Math.sin(rad));
      const newW = img.width * absCos + img.height * absSin;
      const newH = img.width * absSin + img.height * absCos;

      canvas.width = newW;
      canvas.height = newH;

      const ctx = canvas.getContext('2d')!;
      ctx.clearRect(0, 0, newW, newH);
      ctx.save();
      ctx.translate(newW / 2, newH / 2);
      ctx.rotate(rad);
      ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
      ctx.drawImage(img, -img.width / 2, -img.height / 2);
      ctx.restore();
    };
    img.src = preview;
  }, [preview, rotation, flipH, flipV]);

  useEffect(() => {
    updatePreview();
  }, [updatePreview]);

  const applyCustomAngle = () => {
    const angle = parseFloat(customAngle);
    if (!isNaN(angle) && angle >= 0 && angle <= 360) {
      setRotation(angle % 360);
    }
  };

  const handleApply = () => {
    if (!canvasRef.current) return;
    setResult(canvasRef.current.toDataURL('image/png'));
  };

  const handleDownload = () => {
    if (!result || !file) return;
    const link = document.createElement('a');
    link.href = result;
    // 输出恒为 PNG，文件名必须跟着走，不能沿用原扩展名
    link.download = `rotated_${file.name.replace(/\.[^.]+$/, '')}.png`;
    link.click();
  };

  const handleReset = () => {
    setFile(null);
    setPreview('');
    setResult('');
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
    setCustomAngle('');
    setImageSize({ width: 0, height: 0 });
  };

  return (
    <ToolShell
      title="图片旋转/翻转"
      toolId="image-rotate"
      category="image"
      maxWidth="4xl"
      icon={
        <RotateCw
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
              <canvas
                ref={canvasRef}
                className="max-h-64 mx-auto rounded-xl shadow-lg"
                style={{
                  display: rotation !== 0 || flipH || flipV ? 'block' : 'none',
                }}
              />
              {rotation === 0 && !flipH && !flipV && (
                <img
                  src={preview}
                  alt="预览"
                  className="max-h-64 mx-auto rounded-xl shadow-lg"
                />
              )}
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

        {/* Controls */}
        {file && (
          <div className="mt-6 glass-card p-5 sm:p-6 animate-slide-up">
            {/* Rotation Buttons */}
            <div className="mb-6">
              <span
                className="text-sm font-semibold block mb-3"
                style={{ color: 'var(--home-text-primary)' }}
              >
                旋转
              </span>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setRotation((r) => (r - 90 + 360) % 360)}
                  className="flex-1 min-w-[100px] py-2.5 px-4 rounded-xl text-sm font-medium transition-colors cursor-pointer"
                  style={{
                    backgroundColor: 'var(--home-input-bg)',
                    border: '1px solid var(--home-border-subtle)',
                    color: 'var(--home-text-primary)',
                  }}
                >
                  ↺ 左旋 90°
                </button>
                <button
                  type="button"
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                  className="flex-1 min-w-[100px] py-2.5 px-4 rounded-xl text-sm font-medium transition-colors cursor-pointer"
                  style={{
                    backgroundColor: 'var(--home-input-bg)',
                    border: '1px solid var(--home-border-subtle)',
                    color: 'var(--home-text-primary)',
                  }}
                >
                  ↻ 右旋 90°
                </button>
                <button
                  type="button"
                  onClick={() => setRotation((r) => (r + 180) % 360)}
                  className="flex-1 min-w-[100px] py-2.5 px-4 rounded-xl text-sm font-medium transition-colors cursor-pointer"
                  style={{
                    backgroundColor: 'var(--home-input-bg)',
                    border: '1px solid var(--home-border-subtle)',
                    color: 'var(--home-text-primary)',
                  }}
                >
                  ↻ 180°
                </button>
              </div>
            </div>

            {/* Flip Buttons */}
            <div className="mb-6">
              <span
                className="text-sm font-semibold block mb-3"
                style={{ color: 'var(--home-text-primary)' }}
              >
                翻转
              </span>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setFlipH((v) => !v)}
                  className="flex-1 py-2.5 px-4 rounded-xl text-sm font-semibold transition-all cursor-pointer"
                  style={
                    flipH
                      ? {
                          backgroundColor: 'var(--home-btn-primary-bg)',
                          color: 'var(--home-btn-primary-fg)',
                        }
                      : {
                          backgroundColor: 'var(--home-input-bg)',
                          border: '1px solid var(--home-border-subtle)',
                          color: 'var(--home-text-primary)',
                        }
                  }
                >
                  ⇔ 水平翻转
                </button>
                <button
                  type="button"
                  onClick={() => setFlipV((v) => !v)}
                  className="flex-1 py-2.5 px-4 rounded-xl text-sm font-semibold transition-all cursor-pointer"
                  style={
                    flipV
                      ? {
                          backgroundColor: 'var(--home-btn-primary-bg)',
                          color: 'var(--home-btn-primary-fg)',
                        }
                      : {
                          backgroundColor: 'var(--home-input-bg)',
                          border: '1px solid var(--home-border-subtle)',
                          color: 'var(--home-text-primary)',
                        }
                  }
                >
                  ⇕ 垂直翻转
                </button>
              </div>
            </div>

            {/* Custom Angle */}
            <div className="mb-6">
              <span
                className="text-sm font-semibold block mb-3"
                style={{ color: 'var(--home-text-primary)' }}
              >
                自定义角度
              </span>
              <div className="flex gap-3">
                <div
                  className="site-focus-shell flex-1 rounded-xl px-3.5 py-2"
                  style={{
                    backgroundColor: 'var(--home-input-bg)',
                    border: '1px solid var(--home-border-subtle)',
                  }}
                >
                  <input
                    type="number"
                    value={customAngle}
                    onChange={(e) => setCustomAngle(e.target.value)}
                    placeholder="0-360"
                    min="0"
                    max="360"
                    className="site-focus-inner w-full bg-transparent text-sm font-mono"
                    style={{ color: 'var(--home-text-primary)' }}
                  />
                </div>
                <button
                  type="button"
                  onClick={applyCustomAngle}
                  className="px-6 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer"
                  style={{
                    backgroundColor: 'var(--home-tag-bg)',
                    border: '1px solid var(--home-tag-border)',
                    color: 'var(--home-tag-ink)',
                  }}
                >
                  应用
                </button>
              </div>
            </div>

            {/* Current State */}
            <div
              className="mb-6 flex flex-wrap items-center gap-2 text-sm"
              style={{ color: 'var(--home-text-secondary)' }}
            >
              <span>当前：</span>
              <span
                className="font-semibold"
                style={{ color: 'var(--home-text-primary)' }}
              >
                旋转 {rotation}°
              </span>
              {flipH && (
                <span
                  className="font-semibold"
                  style={{ color: 'var(--home-accent-ink)' }}
                >
                  | 水平翻转
                </span>
              )}
              {flipV && (
                <span
                  className="font-semibold"
                  style={{ color: 'var(--home-accent-ink)' }}
                >
                  | 垂直翻转
                </span>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleApply}
                className="flex-1 py-3 rounded-xl text-sm font-bold transition-all hover:opacity-95 active:scale-[0.99] cursor-pointer"
                style={{
                  backgroundColor: 'var(--home-btn-primary-bg)',
                  color: 'var(--home-btn-primary-fg)',
                }}
              >
                应用变换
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

        {/* Result */}
        {result && (
          <div className="mt-6 glass-card p-5 sm:p-6 animate-slide-up">
            <div className="flex items-center gap-2 mb-4">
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
                变换完成
              </span>
            </div>

            <img
              src={result}
              alt="变换后"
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
              下载变换后的图片
            </button>
          </div>
        )}
      </div>
    </ToolShell>
  );
}
