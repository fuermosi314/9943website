'use client';

import { useState, useRef, useEffect } from 'react';
import { FileSpreadsheet, Loader2, Upload } from 'lucide-react';
import ToolShell from '@/components/ToolShell';
import ErrorBanner from '@/components/ErrorBanner';
import { useToolHistory } from '@/lib/useToolHistory';
import { useFileUpload } from '@/lib/useFileUpload';
import {
  type OutputFormat,
  type ExtractedPdfDocument,
  SCANNED_PDF_NOTICE,
  formatFileSize,
  getPdfPageCount,
  extractPdfPages,
  convertExtractedPdfToOffice,
} from '@/lib/pdf-to-office';

interface PdfInfo {
  name: string;
  size: number;
  pages: number;
}

interface ConvertResult {
  url: string;
  name: string;
  format: OutputFormat;
  pageCount: number;
  pagesWithText: number;
  totalChars: number;
  isScanned: boolean;
}

export default function PdfToOffice() {
  useToolHistory('pdf-to-office');
  const [file, setFile] = useState<File | null>(null);
  const [pdfInfo, setPdfInfo] = useState<PdfInfo | null>(null);
  const [extractedCache, setExtractedCache] = useState<ExtractedPdfDocument | null>(null);
  const [outputFormat, setOutputFormat] = useState<OutputFormat>('docx');
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<ConvertResult | null>(null);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultUrlRef = useRef<string | null>(null);

  const revokeCurrentResultUrl = () => {
    if (resultUrlRef.current) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      revokeCurrentResultUrl();
    };
  }, []);

  const processFile = async (selectedFile: File) => {
    const isPdf =
      selectedFile.type === 'application/pdf' ||
      selectedFile.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setError('请选择 PDF 文件');
      return;
    }

    revokeCurrentResultUrl();
    setError('');
    setResult(null);
    setExtractedCache(null);
    setFile(selectedFile);

    try {
      const pages = await getPdfPageCount(selectedFile);
      setPdfInfo({
        name: selectedFile.name,
        size: selectedFile.size,
        pages,
      });
    } catch {
      setError('无法解析 PDF 文件，请检查文件是否损坏或已加密');
      setFile(null);
      setPdfInfo(null);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) processFile(selectedFile);
  };

  const { isDragging, dropProps } = useFileUpload({
    onFiles: (files) => processFile(files[0]),
    accept: '.pdf,application/pdf',
    onReject: setError,
  });

  const handleConvert = async () => {
    if (!file) return;
    setIsProcessing(true);
    setError('');

    try {
      const docData = extractedCache ?? (await extractPdfPages(file));
      if (!extractedCache) {
        setExtractedCache(docData);
      }

      const exported = await convertExtractedPdfToOffice(
        docData,
        { fileName: file.name, fileSize: file.size },
        outputFormat
      );

      revokeCurrentResultUrl();
      const url = URL.createObjectURL(exported.blob);
      resultUrlRef.current = url;

      setResult({
        url,
        name: exported.fileName,
        format: outputFormat,
        pageCount: docData.pageCount,
        pagesWithText: docData.pagesWithText,
        totalChars: docData.totalChars,
        isScanned: docData.isScanned,
      });
    } catch {
      setError('转换失败，请检查 PDF 文件是否受密码保护或已损坏');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = () => {
    if (!result) return;
    const link = document.createElement('a');
    link.href = result.url;
    link.download = result.name;
    link.click();
  };

  const handleReset = () => {
    revokeCurrentResultUrl();
    setFile(null);
    setPdfInfo(null);
    setExtractedCache(null);
    setResult(null);
    setError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <ToolShell
      title="PDF 转 Office"
      toolId="pdf-to-office"
      category="document"
      maxWidth="4xl"
      icon={
        <FileSpreadsheet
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
            上传 PDF 文件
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
              accept=".pdf,application/pdf"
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
                : '拖拽 PDF 到此，或点击选择文件，或按 Ctrl+V 粘贴'}
            </p>
            <p
              className="text-xs mt-2"
              style={{ color: 'var(--home-text-secondary)' }}
            >
              支持 .pdf 格式 · 纯本地提取文本层，文件不上传服务器
            </p>
          </div>
        </div>

        {/* File Info */}
        {pdfInfo && (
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
                  title={pdfInfo.name}
                >
                  {pdfInfo.name}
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
                  {formatFileSize(pdfInfo.size)}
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
                  页数
                </div>
                <div
                  className="text-sm font-bold font-mono"
                  style={{ color: 'var(--home-accent-ink)' }}
                >
                  {pdfInfo.pages} 页
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Format Selection */}
        {pdfInfo && !result && (
          <div className="glass-card p-5 sm:p-6 animate-slide-up">
            <h2
              className="text-base font-bold mb-4"
              style={{ color: 'var(--home-text-primary)' }}
            >
              目标格式
            </h2>
            <div className="grid grid-cols-3 gap-3">
              {(
                [
                  { value: 'docx' as OutputFormat, label: 'Word (.docx)', icon: '📝' },
                  { value: 'xlsx' as OutputFormat, label: 'Excel (.xlsx)', icon: '📊' },
                  { value: 'pptx' as OutputFormat, label: 'PowerPoint (.pptx)', icon: '📽️' },
                ]
              ).map((fmt) => {
                const active = outputFormat === fmt.value;
                return (
                  <button
                    key={fmt.value}
                    type="button"
                    onClick={() => setOutputFormat(fmt.value)}
                    className="relative rounded-xl p-4 text-center transition-all cursor-pointer"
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
                    <div className="text-2xl mb-2">{fmt.icon}</div>
                    <div
                      className="text-xs font-semibold"
                      style={{
                        color: active
                          ? 'var(--home-accent-ink)'
                          : 'var(--home-text-primary)',
                      }}
                    >
                      {fmt.label}
                    </div>
                    {active && (
                      <div
                        className="absolute top-2 right-2 text-[10px] px-1.5 py-0.5 rounded font-semibold"
                        style={{
                          backgroundColor: 'var(--home-btn-primary-bg)',
                          color: 'var(--home-btn-primary-fg)',
                        }}
                      >
                        已选
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        {pdfInfo && !result && (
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
                  <span>正在提取文本并生成...</span>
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
              <div className="text-4xl mb-3">{result.isScanned ? '⚠️' : '✅'}</div>
              <p
                className="text-sm font-semibold mb-1.5"
                style={{ color: 'var(--home-text-primary)' }}
              >
                {result.name}
              </p>
              {result.isScanned ? (
                <div
                  className="mt-3 mb-5 max-w-xl mx-auto rounded-xl px-4 py-3 text-xs leading-relaxed"
                  style={{
                    backgroundColor: 'rgba(217, 119, 6, 0.12)',
                    border: '1px solid rgba(217, 119, 6, 0.34)',
                    color: 'var(--home-text-primary)',
                  }}
                >
                  {SCANNED_PDF_NOTICE}
                </div>
              ) : (
                <p
                  className="text-xs mb-5"
                  style={{ color: 'var(--home-text-secondary)' }}
                >
                  已从 {result.pagesWithText}/{result.pageCount} 页提取共{' '}
                  <span
                    className="font-bold font-mono"
                    style={{ color: 'var(--home-accent-ink)' }}
                  >
                    {result.totalChars.toLocaleString()}
                  </span>{' '}
                  字，并写入 {result.format.toUpperCase()} 文件
                </p>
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
                  下载文件
                </button>
                <button
                  type="button"
                  onClick={() => {
                    revokeCurrentResultUrl();
                    setResult(null);
                  }}
                  className="px-5 py-2.5 text-sm font-medium rounded-xl transition-colors cursor-pointer"
                  style={{
                    backgroundColor: 'var(--home-tag-bg)',
                    border: '1px solid var(--home-tag-border)',
                    color: 'var(--home-tag-ink)',
                  }}
                >
                  切换格式重转
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-5 py-2.5 text-sm font-medium rounded-xl transition-colors cursor-pointer"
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
              提示：本工具提取 PDF 原生文本层并按页/段落整理；复杂排版或图片内容请结合专业文档工具微调
            </p>
          </div>
        )}

        {/* Error */}
        {error && <ErrorBanner message={error} onDismiss={() => setError('')} />}
      </div>
    </ToolShell>
  );
}
