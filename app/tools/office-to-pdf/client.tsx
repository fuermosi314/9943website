'use client';

import { useState, useRef, useEffect } from 'react';
import { FileText, Loader2, Upload } from 'lucide-react';
import ToolShell from '@/components/ToolShell';
import ErrorBanner from '@/components/ErrorBanner';
import { useToolHistory } from '@/lib/useToolHistory';
import { useFileUpload } from '@/lib/useFileUpload';
import {
  extractOfficeText,
  generateOfficePdf,
  formatOfficeFileSize,
  TYPE_LABELS,
  type OfficeType,
  type FontSource,
} from '@/lib/office-to-pdf';

interface FileInfo {
  name: string;
  size: number;
  type: OfficeType;
}

const ACCEPT_MAP: Record<OfficeType, string> = {
  docx: '.docx',
  xlsx: '.xlsx',
  pptx: '.pptx',
};

function detectType(file: File): OfficeType | null {
  const name = file.name.toLowerCase();
  if (name.endsWith('.docx')) return 'docx';
  if (name.endsWith('.xlsx')) return 'xlsx';
  if (name.endsWith('.pptx')) return 'pptx';
  return null;
}

export default function OfficeToPdf() {
  useToolHistory('office-to-pdf');
  const [file, setFile] = useState<File | null>(null);
  const [fileInfo, setFileInfo] = useState<FileInfo | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<{
    url: string;
    name: string;
    pageCount: number;
    fontSource: FontSource;
    replacedCount: number;
  } | null>(null);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultUrlRef = useRef<string | null>(null);

  const revokeResultUrl = () => {
    if (resultUrlRef.current) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      revokeResultUrl();
    };
  }, []);

  const processFile = (selectedFile: File) => {
    const type = detectType(selectedFile);
    if (!type) {
      setError('请选择 Office 文件（.docx、.xlsx、.pptx）');
      return;
    }
    revokeResultUrl();
    setError('');
    setResult(null);
    setFile(selectedFile);
    setFileInfo({
      name: selectedFile.name,
      size: selectedFile.size,
      type,
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) processFile(selectedFile);
  };

  const handleConvert = async () => {
    if (!file || !fileInfo) return;
    setIsProcessing(true);
    setError('');

    try {
      const arrayBuffer = await file.arrayBuffer();
      const text = await extractOfficeText(arrayBuffer, fileInfo.type);
      const { pdfBytes, fontSource, replacedCount, pageCount } = await generateOfficePdf({
        fileName: file.name,
        fileSize: fileInfo.size,
        fileType: fileInfo.type,
        text,
      });

      revokeResultUrl();
      const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      resultUrlRef.current = url;
      const baseName = file.name.replace(/\.(docx|xlsx|pptx)$/i, '');
      setResult({ url, name: `${baseName}.pdf`, pageCount, fontSource, replacedCount });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '转换失败，请重试';
      setError(msg || '转换失败，请重试');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = () => {
    if (!result) return;
    const link = document.createElement('a');
    link.href = result.url;
    link.download = result.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleReset = () => {
    revokeResultUrl();
    setFile(null);
    setFileInfo(null);
    setResult(null);
    setError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const acceptStr = Object.values(ACCEPT_MAP).join(',');

  const { isDragging, dropProps } = useFileUpload({
    onFiles: (files) => processFile(files[0]),
    accept: acceptStr,
    onReject: setError,
  });

  return (
    <ToolShell
      title="Office 转 PDF"
      toolId="office-to-pdf"
      category="document"
      maxWidth="4xl"
      icon={
        <FileText
          className="w-4 h-4"
          style={{ color: 'var(--home-accent-ink)' }}
          strokeWidth={2.1}
        />
      }
    >
      <div className="animate-fade-in space-y-6">
        {/* Upload Area */}
        <div className="glass-card p-5 sm:p-6 animate-slide-up">
          <h2
            className="text-base font-bold mb-4"
            style={{ color: 'var(--home-text-primary)' }}
          >
            上传 Office 文件
          </h2>
          <div
            {...dropProps}
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed rounded-2xl p-8 sm:p-10 text-center cursor-pointer transition-all"
            style={{
              borderColor: isDragging
                ? 'var(--home-accent)'
                : 'var(--home-border-strong)',
              backgroundColor: isDragging
                ? 'var(--home-tag-bg)'
                : 'var(--home-input-bg)',
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept={acceptStr}
              onChange={handleFileChange}
              className="hidden"
            />
            <div
              className="w-14 h-14 mx-auto mb-3.5 rounded-2xl flex items-center justify-center"
              style={{
                background: 'var(--home-icon-bg)',
                border: '1px solid var(--home-icon-border)',
                color: 'var(--home-accent-ink)',
              }}
            >
              <Upload className="w-6 h-6" strokeWidth={1.8} />
            </div>
            <p
              className="text-sm font-semibold"
              style={{ color: 'var(--home-text-primary)' }}
            >
              {isDragging
                ? '释放文件到这里'
                : '拖拽 Office 文件到此，或点击选择文件，或按 Ctrl+V 粘贴'}
            </p>
            <p
              className="text-xs mt-2"
              style={{ color: 'var(--home-text-secondary)' }}
            >
              支持 .docx、.xlsx、.pptx 格式
            </p>
          </div>
        </div>

        {/* File Info */}
        {fileInfo && (
          <div className="glass-card p-5 sm:p-6 animate-slide-up">
            <h2
              className="text-base font-bold mb-4"
              style={{ color: 'var(--home-text-primary)' }}
            >
              文件信息
            </h2>
            <div className="grid grid-cols-3 gap-3 sm:gap-4">
              <div
                className="rounded-xl p-3.5 text-center"
                style={{
                  backgroundColor: 'var(--home-input-bg)',
                  border: '1px solid var(--home-border-subtle)',
                }}
              >
                <div
                  className="text-xs mb-1"
                  style={{ color: 'var(--home-text-secondary)' }}
                >
                  文件名
                </div>
                <div
                  className="text-sm font-medium truncate"
                  style={{ color: 'var(--home-text-primary)' }}
                  title={fileInfo.name}
                >
                  {fileInfo.name}
                </div>
              </div>
              <div
                className="rounded-xl p-3.5 text-center"
                style={{
                  backgroundColor: 'var(--home-input-bg)',
                  border: '1px solid var(--home-border-subtle)',
                }}
              >
                <div
                  className="text-xs mb-1"
                  style={{ color: 'var(--home-text-secondary)' }}
                >
                  文件大小
                </div>
                <div
                  className="text-sm font-bold font-mono"
                  style={{ color: 'var(--home-accent-ink)' }}
                >
                  {formatOfficeFileSize(fileInfo.size)}
                </div>
              </div>
              <div
                className="rounded-xl p-3.5 text-center"
                style={{
                  backgroundColor: 'var(--home-input-bg)',
                  border: '1px solid var(--home-border-subtle)',
                }}
              >
                <div
                  className="text-xs mb-1"
                  style={{ color: 'var(--home-text-secondary)' }}
                >
                  文件类型
                </div>
                <div
                  className="text-sm font-bold"
                  style={{ color: 'var(--home-accent-ink)' }}
                >
                  {TYPE_LABELS[fileInfo.type]}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        {fileInfo && !result && (
          <div className="flex gap-3 animate-slide-up">
            <button
              type="button"
              onClick={handleConvert}
              disabled={isProcessing}
              className="flex-1 py-3 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 transition-all hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              style={{
                backgroundColor: 'var(--home-btn-primary-bg)',
                color: 'var(--home-btn-primary-fg)',
              }}
            >
              {isProcessing ? (
                <>
                  <Loader2 className="animate-spin w-4 h-4" />
                  <span>转换中...</span>
                </>
              ) : (
                '开始转换'
              )}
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
              重新选择
            </button>
          </div>
        )}

        {/* Result */}
        {result && (
          <div className="glass-card p-5 sm:p-6 animate-slide-up">
            <h2
              className="text-base font-bold mb-4"
              style={{ color: 'var(--home-text-primary)' }}
            >
              转换完成
            </h2>
            <div
              className="rounded-2xl p-6 text-center"
              style={{
                backgroundColor: 'var(--home-input-bg)',
                border: '1px solid var(--home-border-subtle)',
              }}
            >
              <div className="text-4xl mb-3">✅</div>
              <p
                className="text-sm font-semibold mb-1.5"
                style={{ color: 'var(--home-text-primary)' }}
              >
                {result.name}
              </p>
              <p
                className="text-xs mb-5"
                style={{ color: 'var(--home-text-secondary)' }}
              >
                共 {result.pageCount} 页 · 文本内容已提取并保存为 PDF 文件
              </p>

              {result.fontSource === 'helvetica' && (
                <div
                  className="mb-4 px-4 py-2.5 rounded-xl text-xs leading-relaxed"
                  style={{
                    backgroundColor: 'rgba(217, 119, 6, 0.12)',
                    border: '1px solid rgba(217, 119, 6, 0.34)',
                    color: 'var(--home-text-primary)',
                  }}
                >
                  中文字体加载失败，已降级为基础字体（中文可能被替换）
                </div>
              )}

              {result.fontSource !== 'helvetica' && result.replacedCount > 0 && (
                <div
                  className="mb-4 px-4 py-2.5 rounded-xl text-xs leading-relaxed"
                  style={{
                    backgroundColor: 'var(--home-chip-muted-bg)',
                    border: '1px solid var(--home-border-subtle)',
                    color: 'var(--home-text-secondary)',
                  }}
                >
                  有 {result.replacedCount} 个当前字体不支持的特殊字符（如 Emoji 或生僻字）已替换为占位符
                </div>
              )}

              <div className="flex flex-wrap gap-3 justify-center">
                <button
                  type="button"
                  onClick={handleDownload}
                  className="px-6 py-2.5 text-sm font-bold rounded-xl transition-opacity hover:opacity-95 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--home-btn-primary-bg)',
                    color: 'var(--home-btn-primary-fg)',
                  }}
                >
                  下载 PDF
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-6 py-2.5 text-sm font-medium rounded-xl transition-colors cursor-pointer"
                  style={{
                    backgroundColor: 'var(--home-chip-muted-bg)',
                    color: 'var(--home-text-primary)',
                  }}
                >
                  转换其他文件
                </button>
              </div>
            </div>
            <p
              className="text-xs mt-3.5 text-center leading-relaxed"
              style={{ color: 'var(--home-text-secondary)' }}
            >
              提示：纯前端 Office 转 PDF 仅提取可读文本内容（不保留复杂排版/图片），如需高保真转换请使用专业工具
            </p>
          </div>
        )}

        {/* Error */}
        {error && <ErrorBanner message={error} onDismiss={() => setError('')} />}
      </div>
    </ToolShell>
  );
}
