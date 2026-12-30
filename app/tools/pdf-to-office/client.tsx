'use client';
import { useToolHistory } from '@/lib/useToolHistory';

import { useState, useRef, useEffect } from 'react';
import BackButton from '@/components/BackButton';
import FullscreenButton from '@/components/FullscreenButton';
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
        outputFormat,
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
    <div className="min-h-screen relative z-10">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-black/40 backdrop-blur-xl safe-area-top border-b border-white/10">
        <div className="max-w-4xl mx-auto px-6 py-3 flex items-center">
          <BackButton category="document" />
          <div className="flex items-center space-x-3">
            <img src="/logo.png" alt="9943" className="w-8 h-8 rounded-lg shadow-lg shadow-orange-500/30" />
            <h1 className="text-lg font-semibold text-white">PDF 转 Office</h1>
          </div>
          <FullscreenButton className="ml-auto" />
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 pt-24 pb-16">
        <div className="animate-fade-in space-y-6">
          {/* Upload Area */}
          <div className="glass-card p-6 animate-slide-up">
            <h2 className="text-base font-semibold text-white mb-4">上传 PDF 文件</h2>
            <div
              {...dropProps}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all ${
                isDragging
                  ? 'border-[#fb6400] bg-[#fb6400]/10'
                  : 'border-white/20 hover:border-[#fb6400]/50 hover:bg-white/5'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="text-4xl mb-3">📄</div>
              <p className="text-white/60 text-sm">
                {isDragging ? '释放文件到这里' : '拖拽 PDF 到此，或点击选择文件，或按 Ctrl+V 粘贴'}
              </p>
              <p className="text-white/30 text-xs mt-2">支持 .pdf 格式 · 纯本地提取文本层，文件不上传服务器</p>
            </div>
          </div>

          {/* File Info */}
          {pdfInfo && (
            <div className="glass-card p-6 animate-slide-up">
              <h2 className="text-base font-semibold text-white mb-4">文件信息</h2>
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-white/5 rounded-xl p-4 text-center">
                  <div className="text-xs text-white/40 mb-1">文件名</div>
                  <div className="text-sm text-white truncate" title={pdfInfo.name}>
                    {pdfInfo.name}
                  </div>
                </div>
                <div className="bg-white/5 rounded-xl p-4 text-center">
                  <div className="text-xs text-white/40 mb-1">文件大小</div>
                  <div className="text-sm text-[#fb6400] font-semibold">
                    {formatFileSize(pdfInfo.size)}
                  </div>
                </div>
                <div className="bg-white/5 rounded-xl p-4 text-center">
                  <div className="text-xs text-white/40 mb-1">页数</div>
                  <div className="text-sm text-[#fb6400] font-semibold">{pdfInfo.pages} 页</div>
                </div>
              </div>
            </div>
          )}

          {/* Format Selection */}
          {pdfInfo && !result && (
            <div className="glass-card p-6 animate-slide-up">
              <h2 className="text-base font-semibold text-white mb-4">目标格式</h2>
              <div className="grid grid-cols-3 gap-3">
                {([
                  { value: 'docx' as OutputFormat, label: 'Word (.docx)', icon: '📝' },
                  { value: 'xlsx' as OutputFormat, label: 'Excel (.xlsx)', icon: '📊' },
                  { value: 'pptx' as OutputFormat, label: 'PowerPoint (.pptx)', icon: '📽️' },
                ]).map((fmt) => (
                  <button
                    key={fmt.value}
                    onClick={() => setOutputFormat(fmt.value)}
                    className={`relative border rounded-xl p-4 text-center transition-all ${
                      outputFormat === fmt.value
                        ? 'bg-[#fb6400]/15 border-[#fb6400] shadow-lg shadow-orange-500/20'
                        : 'bg-white/5 border-white/10 hover:border-white/30 hover:bg-white/10'
                    }`}
                  >
                    <div className="text-2xl mb-2">{fmt.icon}</div>
                    <div className={`text-xs font-medium ${outputFormat === fmt.value ? 'text-[#fb6400]' : 'text-white/60'}`}>
                      {fmt.label}
                    </div>
                    {outputFormat === fmt.value && (
                      <div className="absolute top-2 right-2 text-[10px] text-[#fb6400] bg-[#fb6400]/20 px-1.5 py-0.5 rounded font-medium">
                        已选
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          {pdfInfo && !result && (
            <div className="flex gap-3 animate-slide-up">
              <button
                onClick={handleConvert}
                disabled={isProcessing}
                className="flex-1 py-3 bg-gradient-to-r from-[#fb6400] to-[#ff8c00] text-white font-medium rounded-xl hover:shadow-lg hover:shadow-orange-500/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isProcessing ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    正在提取文本并生成...
                  </span>
                ) : (
                  '开始转换'
                )}
              </button>
              <button
                onClick={handleReset}
                className="px-6 py-3 bg-white/10 text-white/60 rounded-xl hover:bg-white/20 transition-all"
              >
                重新选择
              </button>
            </div>
          )}

          {/* Result */}
          {result && (
            <div className="glass-card p-6 animate-slide-up">
              <h2 className="text-base font-semibold text-white mb-4">转换完成</h2>
              <div className="bg-white/5 rounded-xl p-6 text-center">
                <div className="text-4xl mb-3">{result.isScanned ? '⚠️' : '✅'}</div>
                <p className="text-white text-sm font-medium mb-1">{result.name}</p>
                {result.isScanned ? (
                  <div className="mt-3 mb-4 max-w-xl mx-auto rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-300 leading-relaxed">
                    {SCANNED_PDF_NOTICE}
                  </div>
                ) : (
                  <p className="text-white/50 text-xs mb-4">
                    已从 {result.pagesWithText}/{result.pageCount} 页提取共{' '}
                    <span className="text-[#fb6400] font-semibold">
                      {result.totalChars.toLocaleString()}
                    </span>{' '}
                    字，并写入 {result.format.toUpperCase()} 文件
                  </p>
                )}
                <div className="flex gap-3 justify-center">
                  <button
                    onClick={handleDownload}
                    className="px-6 py-2.5 bg-gradient-to-r from-[#fb6400] to-[#ff8c00] text-white text-sm font-medium rounded-xl hover:shadow-lg hover:shadow-orange-500/30 transition-all"
                  >
                    下载文件
                  </button>
                  <button
                    onClick={() => {
                      revokeCurrentResultUrl();
                      setResult(null);
                    }}
                    className="px-5 py-2.5 bg-white/10 text-white/70 text-sm rounded-xl hover:bg-white/20 transition-all"
                  >
                    切换格式重转
                  </button>
                  <button
                    onClick={handleReset}
                    className="px-5 py-2.5 bg-white/10 text-white/60 text-sm rounded-xl hover:bg-white/20 transition-all"
                  >
                    转换其他文件
                  </button>
                </div>
              </div>
              <p className="text-xs text-white/30 mt-3 text-center">
                提示：本工具提取 PDF 原生文本层并按页/段落整理；复杂排版或图片内容请结合专业文档工具微调
              </p>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="glass-card p-4 animate-fade-in border border-red-500/30">
              <p className="text-red-400 text-sm text-center">{error}</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
