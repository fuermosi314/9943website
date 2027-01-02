'use client';

import { useState, useRef } from 'react';
import { GripVertical, Layers, Loader2, Upload, X } from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import ToolShell from '@/components/ToolShell';
import ErrorBanner from '@/components/ErrorBanner';
import { useToolHistory } from '@/lib/useToolHistory';
import { useFileUpload, matchAccept } from '@/lib/useFileUpload';

interface PdfFile {
  id: string;
  file: File;
  name: string;
  size: number;
  pageCount: number;
}

export default function PdfMerge() {
  useToolHistory('pdf-merge');
  const [files, setFiles] = useState<PdfFile[]>([]);
  const [isMerging, setIsMerging] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const getPdfPageCount = async (file: File): Promise<number> => {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
      return pdfDoc.getPageCount();
    } catch {
      return 0;
    }
  };

  const processFiles = async (selectedFiles: FileList | File[]) => {
    const newFiles: PdfFile[] = [];

    for (const file of Array.from(selectedFiles)) {
      if (matchAccept(file, '.pdf')) {
        const pageCount = await getPdfPageCount(file);
        newFiles.push({
          id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          file,
          name: file.name,
          size: file.size,
          pageCount,
        });
      }
    }

    setFiles((prev) => [...prev, ...newFiles]);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      processFiles(e.target.files);
    }
  };

  const { isDragging, dropProps } = useFileUpload({
    onFiles: (files) => processFiles(files),
    accept: '.pdf',
    onReject: setError,
  });

  const removeFile = (id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOverItem = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;

    const newFiles = [...files];
    const [removed] = newFiles.splice(draggedIndex, 1);
    newFiles.splice(index, 0, removed);
    setFiles(newFiles);
    setDraggedIndex(index);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  const handleMerge = async () => {
    if (files.length < 2) return;

    setIsMerging(true);
    try {
      const mergedPdf = await PDFDocument.create();

      for (const pdfFile of files) {
        const arrayBuffer = await pdfFile.file.arrayBuffer();
        const pdf = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
        const pages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
        pages.forEach((page) => mergedPdf.addPage(page));
      }

      const mergedBytes = await mergedPdf.save();
      const blob = new Blob([mergedBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = url;
      link.download = 'merged.pdf';
      link.click();

      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Merge failed:', error);
      setError('合并失败，请确保所有文件都是有效的 PDF');
    } finally {
      setIsMerging(false);
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  const totalPages = files.reduce((sum, f) => sum + f.pageCount, 0);

  return (
    <ToolShell
      title="PDF 合并"
      toolId="pdf-merge"
      category="document"
      maxWidth="4xl"
      icon={
        <Layers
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
            multiple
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
              支持同时上传多个 PDF 文件，纯本地处理
            </p>
          </div>
        </div>

        {/* File List */}
        {files.length > 0 && (
          <div className="mt-6 glass-card p-5 sm:p-6 animate-slide-up">
            <div className="flex items-center justify-between mb-4">
              <span
                className="text-sm font-semibold"
                style={{ color: 'var(--home-text-primary)' }}
              >
                已添加 {files.length} 个文件 · 共 {totalPages} 页
              </span>
              <button
                type="button"
                onClick={() => setFiles([])}
                className="text-xs font-medium px-3 py-1 rounded-full transition-colors cursor-pointer"
                style={{
                  backgroundColor: 'var(--home-chip-muted-bg)',
                  color: 'var(--home-text-secondary)',
                }}
              >
                清空全部
              </button>
            </div>

            <div className="space-y-2">
              {files.map((file, index) => (
                <div
                  key={file.id}
                  draggable
                  onDragStart={() => handleDragStart(index)}
                  onDragOver={(e) => handleDragOverItem(e, index)}
                  onDragEnd={handleDragEnd}
                  className={`flex items-center p-3 rounded-xl transition-all cursor-grab active:cursor-grabbing ${
                    draggedIndex === index ? 'opacity-50 scale-[0.98]' : ''
                  }`}
                  style={{
                    backgroundColor: 'var(--home-input-bg)',
                    border: '1px solid var(--home-border-subtle)',
                  }}
                >
                  <div className="flex items-center flex-1 min-w-0">
                    <GripVertical
                      className="w-4 h-4 mr-2.5 shrink-0"
                      style={{ color: 'var(--home-text-secondary)' }}
                    />
                    <div className="flex-1 min-w-0">
                      <p
                        className="text-sm font-medium truncate"
                        style={{ color: 'var(--home-text-primary)' }}
                      >
                        {file.name}
                      </p>
                      <p
                        className="text-xs font-mono"
                        style={{ color: 'var(--home-text-secondary)' }}
                      >
                        {formatSize(file.size)} · {file.pageCount} 页
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeFile(file.id);
                    }}
                    aria-label={`移除 ${file.name}`}
                    className="ml-3 w-7 h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer shrink-0"
                    style={{
                      backgroundColor: 'var(--home-chip-muted-bg)',
                      color: 'var(--home-text-secondary)',
                    }}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={handleMerge}
              disabled={files.length < 2 || isMerging}
              className="w-full mt-6 py-3 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 transition-all hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              style={{
                backgroundColor: 'var(--home-btn-primary-bg)',
                color: 'var(--home-btn-primary-fg)',
              }}
            >
              {isMerging ? (
                <>
                  <Loader2 className="animate-spin w-4 h-4" />
                  <span>合并中...</span>
                </>
              ) : (
                `合并 ${files.length} 个 PDF`
              )}
            </button>
          </div>
        )}

        {/* Instructions */}
        {files.length === 0 && (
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
                <span>上传两个或多个 PDF 文件</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold font-mono" style={{ color: 'var(--home-accent-ink)' }}>
                  2.
                </span>
                <span>拖拽文件调整合并顺序</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold font-mono" style={{ color: 'var(--home-accent-ink)' }}>
                  3.
                </span>
                <span>点击合并按钮生成新 PDF</span>
              </li>
            </ul>
          </div>
        )}
      </div>
    </ToolShell>
  );
}
