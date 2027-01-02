'use client';

import { useState } from 'react';
import QRCode from 'qrcode';
import { Download, QrCode } from 'lucide-react';
import ToolShell from '@/components/ToolShell';
import { useToolHistory } from '@/lib/useToolHistory';

export default function QRCodeGenerator() {
  useToolHistory('qrcode');
  const [text, setText] = useState('');
  const [size, setSize] = useState(200);
  const [color, setColor] = useState('#000000');
  const [bgColor, setBgColor] = useState('#ffffff');
  const [qrCodeUrl, setQrCodeUrl] = useState('');

  const generateQRCode = async () => {
    if (!text.trim()) return;

    try {
      const url = await QRCode.toDataURL(text, {
        width: size,
        margin: 2,
        color: {
          dark: color,
          light: bgColor,
        },
      });
      setQrCodeUrl(url);
    } catch (err) {
      console.error('生成二维码失败:', err);
    }
  };

  const handleDownload = () => {
    if (!qrCodeUrl) return;

    const link = document.createElement('a');
    link.href = qrCodeUrl;
    link.download = 'qrcode.png';
    link.click();
  };

  return (
    <ToolShell
      title="二维码生成"
      toolId="qrcode"
      category="entertainment"
      maxWidth="4xl"
      icon={
        <QrCode
          className="w-4 h-4"
          style={{ color: 'var(--home-accent-ink)' }}
          strokeWidth={2.1}
        />
      }
    >
      <div className="animate-fade-in">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Settings */}
          <div className="glass-card p-5 sm:p-6">
            <h2
              className="text-base font-bold mb-5"
              style={{ color: 'var(--home-text-primary)' }}
            >
              设置
            </h2>

            <div className="space-y-5">
              <div>
                <label
                  htmlFor="qr-content"
                  className="block text-sm font-medium mb-2"
                  style={{ color: 'var(--home-text-secondary)' }}
                >
                  内容
                </label>
                <div
                  className="site-focus-shell rounded-xl px-3.5 py-2.5"
                  style={{
                    backgroundColor: 'var(--home-input-bg)',
                    border: '1px solid var(--home-border-subtle)',
                  }}
                >
                  <textarea
                    id="qr-content"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="输入网址或文本..."
                    className="site-focus-inner w-full bg-transparent text-sm resize-none"
                    style={{ color: 'var(--home-text-primary)' }}
                    rows={3}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="qr-size"
                    className="text-sm font-medium"
                    style={{ color: 'var(--home-text-secondary)' }}
                  >
                    尺寸
                  </label>
                  <span
                    className="text-sm font-bold font-mono tabular-nums"
                    style={{ color: 'var(--home-accent-ink)' }}
                  >
                    {size}px
                  </span>
                </div>
                <input
                  id="qr-size"
                  type="range"
                  min="100"
                  max="400"
                  step="10"
                  value={size}
                  onChange={(e) => setSize(Number(e.target.value))}
                  className="w-full h-2 rounded-full cursor-pointer"
                  style={{
                    backgroundColor: 'var(--home-chip-muted-bg)',
                    accentColor: 'var(--home-accent)',
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="qr-fg"
                    className="block text-sm font-medium mb-2"
                    style={{ color: 'var(--home-text-secondary)' }}
                  >
                    前景色
                  </label>
                  <div
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl"
                    style={{
                      backgroundColor: 'var(--home-input-bg)',
                      border: '1px solid var(--home-border-subtle)',
                    }}
                  >
                    <input
                      id="qr-fg"
                      type="color"
                      value={color}
                      onChange={(e) => setColor(e.target.value)}
                      className="w-7 h-7 rounded-md border-0 bg-transparent cursor-pointer"
                    />
                    <span
                      className="text-xs font-mono uppercase"
                      style={{ color: 'var(--home-text-primary)' }}
                    >
                      {color}
                    </span>
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="qr-bg"
                    className="block text-sm font-medium mb-2"
                    style={{ color: 'var(--home-text-secondary)' }}
                  >
                    背景色
                  </label>
                  <div
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl"
                    style={{
                      backgroundColor: 'var(--home-input-bg)',
                      border: '1px solid var(--home-border-subtle)',
                    }}
                  >
                    <input
                      id="qr-bg"
                      type="color"
                      value={bgColor}
                      onChange={(e) => setBgColor(e.target.value)}
                      className="w-7 h-7 rounded-md border-0 bg-transparent cursor-pointer"
                    />
                    <span
                      className="text-xs font-mono uppercase"
                      style={{ color: 'var(--home-text-primary)' }}
                    >
                      {bgColor}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={generateQRCode}
                disabled={!text.trim()}
                className="w-full py-3 rounded-xl text-sm font-bold transition-all hover:opacity-95 active:scale-[0.99] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                style={{
                  backgroundColor: 'var(--home-btn-primary-bg)',
                  color: 'var(--home-btn-primary-fg)',
                }}
              >
                生成二维码
              </button>
            </div>
          </div>

          {/* Preview */}
          <div className="glass-card p-5 sm:p-6 flex flex-col">
            <h2
              className="text-base font-bold mb-5"
              style={{ color: 'var(--home-text-primary)' }}
            >
              预览
            </h2>

            <div className="flex-1 flex items-center justify-center">
              {qrCodeUrl ? (
                <div className="text-center animate-fade-in">
                  <div className="bg-white p-4 rounded-2xl shadow-lg mb-6 inline-block border border-black/5">
                    <img src={qrCodeUrl} alt="二维码" className="mx-auto" />
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={handleDownload}
                      className="inline-flex items-center justify-center gap-2 px-8 py-3 rounded-xl text-sm font-bold transition-all hover:opacity-95 active:scale-[0.99] cursor-pointer"
                      style={{
                        backgroundColor: 'var(--home-btn-primary-bg)',
                        color: 'var(--home-btn-primary-fg)',
                      }}
                    >
                      <Download className="w-4 h-4" />
                      <span>下载二维码</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12">
                  <div
                    className="w-16 h-16 mx-auto mb-4 rounded-2xl flex items-center justify-center"
                    style={{
                      background: 'var(--home-icon-bg)',
                      border: '1px solid var(--home-icon-border)',
                      color: 'var(--home-accent-ink)',
                    }}
                  >
                    <QrCode className="w-8 h-8" strokeWidth={1.6} />
                  </div>
                  <p
                    className="text-sm"
                    style={{ color: 'var(--home-text-secondary)' }}
                  >
                    输入内容后点击生成
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </ToolShell>
  );
}
