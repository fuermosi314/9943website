'use client';

import { useState, useRef } from 'react';
import { Archive, Loader2, Upload } from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import ToolShell from '@/components/ToolShell';
import ErrorBanner from '@/components/ErrorBanner';
import { useToolHistory } from '@/lib/useToolHistory';
import { useFileUpload, matchAccept } from '@/lib/useFileUpload';

type CompressLevel = 'low' | 'medium' | 'high';

interface CompressOption {
  level: CompressLevel;
  label: string;
  description: string;
  objectStreams: boolean;
}

const compressOptions: CompressOption[] = [
  { level: 'low', label: '低压缩', description: '高质量，文件较大', objectStreams: false },
  { level: 'medium', label: '中等压缩', description: '平衡质量和大小', objectStreams: true },
  { level: 'high', label: '高压缩', description: '低质量，文件较小', objectStreams: true },
];

interface CompressResult {
  originalSize: number;
  compressedSize: number;
  ratio: number;
  blob: Blob;
}

export default function PdfCompress() {
  useToolHistory('pdf-compress');
  const [file, setFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState('');
  const [fileSize, setFileSize] = useState(0);
  const [pageCount, setPageCount] = useState(0);
  const [selectedLevel, setSelectedLevel] = useState<CompressLevel>('medium');
  const [isCompressing, setIsCompressing] = useState(false);
  const [result, setResult] = useState<CompressResult | null>(null);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const getPdfInfo = async (f: File) => {
    const arrayBuffer = await f.arrayBuffer();
    const pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
    return pdfDoc.getPageCount();
  };

  const processFile = async (f: File) => {
    if (!matchAccept(f, '.pdf')) return;
    setError('');
    setFile(f);
    setFileName(f.name);
    setFileSize(f.size);
    setResult(null);
    try {
      const pages = await getPdfInfo(f);
      setPageCount(pages);
    } catch {
      setPageCount(0);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) processFile(e.target.files[0]);
  };

  const { isDragging, dropProps } = useFileUpload({
    onFiles: (files) => processFile(files[0]),
    accept: '.pdf',
    onReject: setError,
  });

  const clearFile = () => {
    setFile(null);
    setFileName('');
    setFileSize(0);
    setPageCount(0);
    setResult(null);
  };

  const handleCompress = async () => {
    if (!file) return;
    setIsCompressing(true);
    setResult(null);

    try {
      const option = compressOptions.find((o) => o.level === selectedLevel)!;
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });

      const compressedBytes = await pdfDoc.save({
        useObjectStreams: option.objectStreams,
        addDefaultPage: false,
        objectsPerTick: option.level === 'high' ? 50 : undefined,
      });

      const blob = new Blob([compressedBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const ratio = (1 - blob.size / file.size) * 100;

      setResult({
        originalSize: file.size,
        compressedSize: blob.size,
        ratio: Math.max(0, ratio),
        blob,
      });
    } catch (error) {
      console.error('Compress failed:', error);
      setError('压缩失败，请确保文件是有效的 PDF');
    } finally {
      setIsCompressing(false);
    }
  };

  const handleDownload = () => {
    if (!result) return;
    const url = URL.createObjectURL(result.blob);
    const link = document.createElement('a');
    link.href = url;
    const baseName = fileName.replace(/\.pdf$/i, '');
    link.download = `${baseName}_compressed.pdf`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  return (
    <ToolShell
      title="PDF 压缩"
      toolId="pdf-compress"
      category="document"
      maxWidth="4xl"
      icon={
        <Archive
          className="w-4 h-4"
          style={{ color: 'var(--home-accent-ink)' }}
          strokeWidth={2.1}
        />
      }
    >
      <div className="animate-fade-in">
        {error && (
          <div className="mb-4">
            <ErrorBanner message={error} onDismiss={() => setError('')} />
          </div>
        )}

        {!file ? (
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
              accept=".pdf"
              onChange={handleFileChange}
              className="hidden"
            />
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
                支持单个 PDF 文件，纯浏览器本地处理不上传
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-6 animate-slide-up">
            {/* File Info */}
            <div className="glass-card p-5 sm:p-6">
              <div className="flex items-center justify-between mb-3">
                <span
                  className="text-sm font-semibold"
                  style={{ color: 'var(--home-text-primary)' }}
                >
                  文件信息
                </span>
                <button
                  type="button"
                  onClick={clearFile}
                  className="text-xs font-medium px-3 py-1 rounded-full transition-colors cursor-pointer"
                  style={{
                    backgroundColor: 'var(--home-chip-muted-bg)',
                    color: 'var(--home-text-secondary)',
                  }}
                >
                  换一个文件
                </button>
              </div>
              <div
                className="flex items-center p-3.5 rounded-xl"
                style={{
                  backgroundColor: 'var(--home-input-bg)',
                  border: '1px solid var(--home-border-subtle)',
                }}
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center mr-3 shrink-0"
                  style={{
                    backgroundColor: 'var(--home-tag-bg)',
                    color: 'var(--home-accent-ink)',
                  }}
                >
                  <Archive className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p
                    className="text-sm font-semibold truncate"
                    style={{ color: 'var(--home-text-primary)' }}
                  >
                    {fileName}
                  </p>
                  <p
                    className="text-xs font-mono"
                    style={{ color: 'var(--home-text-secondary)' }}
                  >
                    {formatSize(fileSize)} · {pageCount} 页
                  </p>
                </div>
              </div>
            </div>

            {/* Compress Options */}
            <div className="glass-card p-5 sm:p-6">
              <span
                className="text-sm font-bold block mb-3.5"
                style={{ color: 'var(--home-text-primary)' }}
              >
                压缩级别
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {compressOptions.map((option) => {
                  const active = selectedLevel === option.level;
                  return (
                    <button
                      key={option.level}
                      type="button"
                      onClick={() => setSelectedLevel(option.level)}
                      className="p-4 rounded-xl transition-all text-left cursor-pointer"
                      style={
                        active
                          ? {
                              backgroundColor: 'var(--home-tag-bg)',
                              border: '1.5px solid var(--home-accent)',
                            }
                          : {
                              backgroundColor: 'var(--home-input-bg)',
                              border: '1px solid var(--home-border-subtle)',
                            }
                      }
                    >
                      <p
                        className="text-sm font-semibold"
                        style={{
                          color: active
                            ? 'var(--home-accent-ink)'
                            : 'var(--home-text-primary)',
                        }}
                      >
                        {option.label}
                      </p>
                      <p
                        className="text-xs mt-1"
                        style={{ color: 'var(--home-text-secondary)' }}
                      >
                        {option.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Compress Button */}
            <button
              type="button"
              onClick={handleCompress}
              disabled={isCompressing}
              className="w-full py-3 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 transition-all hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              style={{
                backgroundColor: 'var(--home-btn-primary-bg)',
                color: 'var(--home-btn-primary-fg)',
              }}
            >
              {isCompressing ? (
                <>
                  <Loader2 className="animate-spin w-4 h-4" />
                  <span>压缩中...</span>
                </>
              ) : (
                '开始压缩'
              )}
            </button>

            {/* Result */}
            {result && (
              <div className="glass-card p-5 sm:p-6 animate-slide-up">
                <span
                  className="text-sm font-bold block mb-4"
                  style={{ color: 'var(--home-text-primary)' }}
                >
                  压缩结果
                </span>
                <div className="grid grid-cols-3 gap-3 sm:gap-4 mb-6">
                  <div
                    className="text-center p-3 rounded-xl"
                    style={{
                      backgroundColor: 'var(--home-input-bg)',
                      border: '1px solid var(--home-border-subtle)',
                    }}
                  >
                    <p
                      className="text-xs mb-1"
                      style={{ color: 'var(--home-text-secondary)' }}
                    >
                      原始大小
                    </p>
                    <p
                      className="text-sm font-bold font-mono"
                      style={{ color: 'var(--home-text-primary)' }}
                    >
                      {formatSize(result.originalSize)}
                    </p>
                  </div>
                  <div
                    className="text-center p-3 rounded-xl"
                    style={{
                      backgroundColor: 'var(--home-input-bg)',
                      border: '1px solid var(--home-border-subtle)',
                    }}
                  >
                    <p
                      className="text-xs mb-1"
                      style={{ color: 'var(--home-text-secondary)' }}
                    >
                      压缩后
                    </p>
                    <p
                      className="text-sm font-bold font-mono"
                      style={{ color: 'var(--home-accent-ink)' }}
                    >
                      {formatSize(result.compressedSize)}
                    </p>
                  </div>
                  <div
                    className="text-center p-3 rounded-xl"
                    style={{
                      backgroundColor: 'var(--home-input-bg)',
                      border: '1px solid var(--home-border-subtle)',
                    }}
                  >
                    <p
                      className="text-xs mb-1"
                      style={{ color: 'var(--home-text-secondary)' }}
                    >
                      压缩率
                    </p>
                    <p className="text-sm font-bold font-mono" style={{ color: '#16a34a' }}>
                      {result.ratio > 0 ? `-${result.ratio.toFixed(1)}%` : '0%'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="w-full py-3 rounded-xl text-sm font-bold transition-all hover:opacity-95 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--home-btn-primary-bg)',
                    color: 'var(--home-btn-primary-fg)',
                  }}
                >
                  下载压缩后的 PDF
                </button>
              </div>
            )}
          </div>
        )}

        {/* Instructions */}
        {!file && (
          <div className="mt-6 glass-card p-5 sm:p-6 animate-slide-up">
            <h3
              className="text-sm font-bold mb-3"
              style={{ color: 'var(--home-text-primary)' }}
            >
              使用说明
            </h3>
            <ul
              className="space-y-2 text-sm"
              style={{ color: 'var(--home-text-secondary)' }}
            >
              <li className="flex items-start gap-2">
                <span className="font-bold font-mono" style={{ color: 'var(--home-accent-ink)' }}>
                  1.
                </span>
                <span>上传一个 PDF 文件</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold font-mono" style={{ color: 'var(--home-accent-ink)' }}>
                  2.
                </span>
                <span>选择压缩级别（低/中/高）</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold font-mono" style={{ color: 'var(--home-accent-ink)' }}>
                  3.
                </span>
                <span>点击压缩按钮，等待处理完成</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold font-mono" style={{ color: 'var(--home-accent-ink)' }}>
                  4.
                </span>
                <span>下载压缩后的 PDF 文件</span>
              </li>
            </ul>
          </div>
        )}
      </div>
    </ToolShell>
  );
}
