'use client';

import { useState, useRef } from 'react';
import { FileText, Loader2, Scissors, Upload } from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import JSZip from 'jszip';
import ToolShell from '@/components/ToolShell';
import ErrorBanner from '@/components/ErrorBanner';
import { useToolHistory } from '@/lib/useToolHistory';
import { useFileUpload, matchAccept } from '@/lib/useFileUpload';

type SplitMode = 'each' | 'range' | 'count';

export default function PdfSplit() {
  useToolHistory('pdf-split');
  const [file, setFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState('');
  const [fileSize, setFileSize] = useState(0);
  const [pageCount, setPageCount] = useState(0);
  const [isSplitting, setIsSplitting] = useState(false);
  const [splitMode, setSplitMode] = useState<SplitMode>('each');
  const [rangeInput, setRangeInput] = useState('');
  const [splitCount, setSplitCount] = useState(2);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const getPdfInfo = async (f: File) => {
    try {
      const arrayBuffer = await f.arrayBuffer();
      const pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
      return pdfDoc.getPageCount();
    } catch {
      return 0;
    }
  };

  const processFile = async (selectedFile: File) => {
    if (!matchAccept(selectedFile, '.pdf')) return;
    setError('');
    const count = await getPdfInfo(selectedFile);
    setFile(selectedFile);
    setFileName(selectedFile.name);
    setFileSize(selectedFile.size);
    setPageCount(count);
    setRangeInput('');
    setSplitCount(2);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const { isDragging, dropProps } = useFileUpload({
    onFiles: (files) => processFile(files[0]),
    accept: '.pdf',
    onReject: setError,
  });

  const removeFile = () => {
    setFile(null);
    setFileName('');
    setFileSize(0);
    setPageCount(0);
    setRangeInput('');
    setSplitCount(2);
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  const parseRanges = (input: string, total: number): number[][] => {
    const parts = input.split(',').map((s) => s.trim()).filter(Boolean);
    const ranges: number[][] = [];
    for (const part of parts) {
      if (part.includes('-')) {
        const [startStr, endStr] = part.split('-').map((s) => s.trim());
        const start = parseInt(startStr, 10);
        const end = parseInt(endStr, 10);
        if (isNaN(start) || isNaN(end) || start < 1 || end > total || start > end) return [];
        const pages: number[] = [];
        for (let i = start; i <= end; i++) pages.push(i - 1);
        ranges.push(pages);
      } else {
        const num = parseInt(part, 10);
        if (isNaN(num) || num < 1 || num > total) return [];
        ranges.push([num - 1]);
      }
    }
    return ranges;
  };

  const splitByCount = (total: number, count: number): number[][] => {
    const chunkSize = Math.ceil(total / count);
    const ranges: number[][] = [];
    for (let i = 0; i < total; i += chunkSize) {
      const end = Math.min(i + chunkSize, total);
      const pages: number[] = [];
      for (let j = i; j < end; j++) pages.push(j);
      ranges.push(pages);
    }
    return ranges;
  };

  const downloadBlob = (blob: Blob, name: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleSplit = async () => {
    if (!file) return;

    setIsSplitting(true);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const srcDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
      const total = srcDoc.getPageCount();
      const baseName = fileName.replace(/\.pdf$/i, '');

      let pageGroups: number[][] = [];

      if (splitMode === 'each') {
        for (let i = 0; i < total; i++) pageGroups.push([i]);
      } else if (splitMode === 'range') {
        pageGroups = parseRanges(rangeInput, total);
        if (pageGroups.length === 0) {
          setError('页码范围格式错误，请检查输入');
          setIsSplitting(false);
          return;
        }
      } else {
        const count = Math.min(splitCount, total);
        pageGroups = splitByCount(total, count);
      }

      const zip = new JSZip();

      for (let g = 0; g < pageGroups.length; g++) {
        const newDoc = await PDFDocument.create();
        const indices = pageGroups[g];
        const copiedPages = await newDoc.copyPages(srcDoc, indices);
        copiedPages.forEach((p) => newDoc.addPage(p));
        const bytes = await newDoc.save();
        const suffix =
          splitMode === 'each'
            ? `_page${indices[0] + 1}`
            : splitMode === 'range'
              ? `_part${g + 1}_p${indices[0] + 1}-${indices[indices.length - 1] + 1}`
              : `_part${g + 1}`;
        zip.file(`${baseName}${suffix}.pdf`, bytes);
      }

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      downloadBlob(zipBlob, `${baseName}_split.zip`);
    } catch (error) {
      console.error('Split failed:', error);
      setError('拆分失败，请确保文件是有效的 PDF');
    } finally {
      setIsSplitting(false);
    }
  };

  const canSplit = (): boolean => {
    if (!file || pageCount === 0) return false;
    if (splitMode === 'range') return rangeInput.trim().length > 0;
    if (splitMode === 'count') return splitCount >= 2 && splitCount <= pageCount;
    return true;
  };

  return (
    <ToolShell
      title="PDF 拆分"
      toolId="pdf-split"
      category="document"
      maxWidth="4xl"
      icon={
        <Scissors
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
              支持单个 PDF 文件，拆分后打包 ZIP 下载
            </p>
          </div>
        </div>

        {/* File Info */}
        {file && (
          <div className="mt-6 glass-card p-5 sm:p-6 animate-slide-up">
            <div className="flex items-center justify-between mb-4">
              <span
                className="text-sm font-semibold"
                style={{ color: 'var(--home-text-primary)' }}
              >
                文件信息
              </span>
              <button
                type="button"
                onClick={removeFile}
                className="text-xs font-medium px-3 py-1 rounded-full transition-colors cursor-pointer"
                style={{
                  backgroundColor: 'var(--home-chip-muted-bg)',
                  color: 'var(--home-text-secondary)',
                }}
              >
                移除文件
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
                className="w-9 h-9 rounded-lg flex items-center justify-center mr-3 shrink-0"
                style={{
                  backgroundColor: 'var(--home-tag-bg)',
                  color: 'var(--home-accent-ink)',
                }}
              >
                <FileText className="w-4 h-4" />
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
        )}

        {/* Split Options */}
        {file && (
          <div className="mt-6 glass-card p-5 sm:p-6 animate-slide-up">
            <h3
              className="text-sm font-bold mb-4"
              style={{ color: 'var(--home-text-primary)' }}
            >
              拆分模式
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
              {(
                [
                  { key: 'each', label: '按页拆分', desc: '每页一个文件' },
                  { key: 'range', label: '按范围拆分', desc: '自定义页码范围' },
                  { key: 'count', label: '按份数拆分', desc: '指定拆分份数' },
                ] as const
              ).map((opt) => {
                const active = splitMode === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setSplitMode(opt.key)}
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
                      {opt.label}
                    </p>
                    <p
                      className="text-xs mt-1"
                      style={{ color: 'var(--home-text-secondary)' }}
                    >
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>

            {splitMode === 'range' && (
              <div className="animate-fade-in">
                <label
                  htmlFor="split-range"
                  className="block text-sm font-medium mb-2"
                  style={{ color: 'var(--home-text-primary)' }}
                >
                  输入页码范围（如 1-3, 5, 7-10）
                </label>
                <div
                  className="site-focus-shell rounded-xl px-4 py-3"
                  style={{
                    backgroundColor: 'var(--home-input-bg)',
                    border: '1px solid var(--home-border-subtle)',
                  }}
                >
                  <input
                    id="split-range"
                    type="text"
                    value={rangeInput}
                    onChange={(e) => setRangeInput(e.target.value)}
                    placeholder="1-3, 5, 7-10"
                    className="site-focus-inner w-full bg-transparent text-sm font-mono"
                    style={{ color: 'var(--home-text-primary)' }}
                  />
                </div>
                <p
                  className="text-xs mt-2"
                  style={{ color: 'var(--home-text-secondary)' }}
                >
                  用逗号分隔，支持单页（如 5）和范围（如 1-3），共 {pageCount} 页
                </p>
              </div>
            )}

            {splitMode === 'count' && (
              <div className="animate-fade-in">
                <label
                  htmlFor="split-count"
                  className="block text-sm font-medium mb-2"
                  style={{ color: 'var(--home-text-primary)' }}
                >
                  拆分成几份（2 - {pageCount}）
                </label>
                <div
                  className="site-focus-shell rounded-xl px-4 py-3"
                  style={{
                    backgroundColor: 'var(--home-input-bg)',
                    border: '1px solid var(--home-border-subtle)',
                  }}
                >
                  <input
                    id="split-count"
                    type="number"
                    min={2}
                    max={pageCount}
                    value={splitCount}
                    onChange={(e) => {
                      const v = parseInt(e.target.value, 10);
                      if (!isNaN(v)) setSplitCount(v);
                    }}
                    className="site-focus-inner w-full bg-transparent text-sm font-mono"
                    style={{ color: 'var(--home-text-primary)' }}
                  />
                </div>
                <p
                  className="text-xs mt-2"
                  style={{ color: 'var(--home-text-secondary)' }}
                >
                  每份约{' '}
                  {pageCount > 0
                    ? Math.ceil(pageCount / Math.min(splitCount, pageCount))
                    : 0}{' '}
                  页
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={handleSplit}
              disabled={!canSplit() || isSplitting}
              className="w-full mt-6 py-3 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 transition-all hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              style={{
                backgroundColor: 'var(--home-btn-primary-bg)',
                color: 'var(--home-btn-primary-fg)',
              }}
            >
              {isSplitting ? (
                <>
                  <Loader2 className="animate-spin w-4 h-4" />
                  <span>拆分中...</span>
                </>
              ) : (
                '拆分并下载'
              )}
            </button>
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
                <span>选择拆分模式（按页、按范围、按份数）</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold font-mono" style={{ color: 'var(--home-accent-ink)' }}>
                  3.
                </span>
                <span>点击拆分按钮，自动下载 ZIP 压缩包</span>
              </li>
            </ul>
          </div>
        )}
      </div>
    </ToolShell>
  );
}
