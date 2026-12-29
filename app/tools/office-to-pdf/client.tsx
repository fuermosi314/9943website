'use client';
import { useToolHistory } from '@/lib/useToolHistory';

import { useState, useRef, useEffect } from 'react';
import BackButton from '@/components/BackButton';
import FullscreenButton from '@/components/FullscreenButton';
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
    <div className="min-h-screen relative z-10">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-black/40 backdrop-blur-xl safe-area-top border-b border-white/10">
        <div className="max-w-4xl mx-auto px-6 py-3 flex items-center">
          <BackButton category="document" />
          <div className="flex items-center space-x-3">
            <img src="/logo.png" alt="9943" className="w-8 h-8 rounded-lg shadow-lg shadow-orange-500/30" />
            <h1 className="text-lg font-semibold text-white">Office 转 PDF</h1>
          </div>
          <FullscreenButton className="ml-auto" />
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 pt-24 pb-16">
        <div className="animate-fade-in space-y-6">
          {/* Upload Area */}
          <div className="glass-card p-6 animate-slide-up">
            <h2 className="text-base font-semibold text-white mb-4">上传 Office 文件</h2>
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
                accept={acceptStr}
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="text-4xl mb-3">📑</div>
              <p className="text-white/60 text-sm">
                {isDragging ? '释放文件到这里' : '拖拽 Office 文件到此，或点击选择文件，或按 Ctrl+V 粘贴'}
              </p>
              <p className="text-white/30 text-xs mt-2">支持 .docx、.xlsx、.pptx 格式</p>
            </div>
          </div>

          {/* File Info */}
          {fileInfo && (
            <div className="glass-card p-6 animate-slide-up">
              <h2 className="text-base font-semibold text-white mb-4">文件信息</h2>
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-white/5 rounded-xl p-4 text-center">
                  <div className="text-xs text-white/40 mb-1">文件名</div>
                  <div className="text-sm text-white truncate" title={fileInfo.name}>
                    {fileInfo.name}
                  </div>
                </div>
                <div className="bg-white/5 rounded-xl p-4 text-center">
                  <div className="text-xs text-white/40 mb-1">文件大小</div>
                  <div className="text-sm text-[#fb6400] font-semibold">
                    {formatOfficeFileSize(fileInfo.size)}
                  </div>
                </div>
                <div className="bg-white/5 rounded-xl p-4 text-center">
                  <div className="text-xs text-white/40 mb-1">文件类型</div>
                  <div className="text-sm text-[#fb6400] font-semibold">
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
                    转换中...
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
                <div className="text-4xl mb-3">✅</div>
                <p className="text-white text-sm mb-1">{result.name}</p>
                <p className="text-white/40 text-xs mb-4">
                  共 {result.pageCount} 页 · 文本内容已提取并保存为 PDF 文件
                </p>

                {result.fontSource === 'helvetica' && (
                  <div className="mb-4 px-4 py-2.5 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs">
                    中文字体加载失败，已降级为基础字体（中文可能被替换）
                  </div>
                )}

                {result.fontSource !== 'helvetica' && result.replacedCount > 0 && (
                  <div className="mb-4 px-4 py-2.5 rounded-lg bg-white/5 border border-white/10 text-white/50 text-xs">
                    有 {result.replacedCount} 个当前字体不支持的特殊字符（如 Emoji 或生僻字）已替换为占位符
                  </div>
                )}

                <div className="flex gap-3 justify-center">
                  <button
                    onClick={handleDownload}
                    className="px-6 py-2.5 bg-gradient-to-r from-[#fb6400] to-[#ff8c00] text-white text-sm font-medium rounded-xl hover:shadow-lg hover:shadow-orange-500/30 transition-all"
                  >
                    下载 PDF
                  </button>
                  <button
                    onClick={handleReset}
                    className="px-6 py-2.5 bg-white/10 text-white/60 text-sm rounded-xl hover:bg-white/20 transition-all"
                  >
                    转换其他文件
                  </button>
                </div>
              </div>
              <p className="text-xs text-white/30 mt-3 text-center">
                提示：纯前端 Office 转 PDF 仅提取可读文本内容（不保留复杂排版/图片），如需高保真转换请使用专业工具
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
