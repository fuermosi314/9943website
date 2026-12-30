// lib/pdf-to-office.ts
// PDF → Office（.docx / .xlsx / .pptx）：
// 复用项目已有 pdfjs-dist 提取真实文本层，按坐标聚合成行与段落，写入 Word / Excel / PowerPoint。

import { Document, Packer, Paragraph, TextRun } from 'docx';
import * as XLSX from 'xlsx';
import PptxGenJS from 'pptxgenjs';

export type OutputFormat = 'docx' | 'xlsx' | 'pptx';

export interface ExtractedPdfPage {
  pageNumber: number;
  lines: string[];
  paragraphs: string[];
  charCount: number;
}

export interface ExtractedPdfDocument {
  pageCount: number;
  pages: ExtractedPdfPage[];
  totalChars: number;
  pagesWithText: number;
  isScanned: boolean;
}

export interface OfficeExportMeta {
  fileName: string;
  fileSize: number;
}

export interface OfficeExportResult {
  bytes: Uint8Array;
  blob: Blob;
  fileName: string;
}

export const SCANNED_PDF_NOTICE =
  '未检测到可选中文本层（可能为扫描件），本次仅生成页码框架；如需识别图片文字可使用「MD/HTML/PDF 互转 → PDF 转 Markdown（AI 增强）」';

const EMPTY_PAGE_PLACEHOLDER = '（本页未检测到可选中文本，可能为空白页或扫描图片）';
const EXCEL_MAX_SHEET_NAME_LEN = 31;
const EXCEL_SAFE_CELL_MAX_LEN = 32000; // Excel 硬上限 32,767 字符，预留安全余量
const EXCEL_PER_PAGE_SHEET_LIMIT = 50; // 超过 50 页改用单表按页码汇总，防止工作表过多卡顿
const PPTX_LINE_WEIGHT_LIMIT = 76; // 每视觉行约 38 个中文字符或 76 个半角字符
const PPTX_MAX_VISUAL_LINES_PER_SLIDE = 16;

// ─── pdf.js 动态加载（严格复用 lib/pdf2md.ts 方案，仅浏览器端初始化 Worker） ───
let pdfjsPromise: Promise<typeof import('pdfjs-dist')> | null = null;

async function getPdfJs() {
  if (!pdfjsPromise) {
    pdfjsPromise = (async () => {
      const mod = await import('pdfjs-dist');
      const pdfjs = (mod.default ?? mod) as typeof import('pdfjs-dist');
      if (!pdfjs.GlobalWorkerOptions.workerSrc) {
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdfjs/pdf.worker.min.mjs';
      }
      return pdfjs;
    })();
  }
  return pdfjsPromise;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * 清理 XML 1.0 非法控制字符与孤立 UTF-16 代理项，防止生成的 .docx/.xlsx/.pptx 被 Office 报损坏。
 */
export function sanitizeXmlText(input: string): string {
  let out = '';
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);

    // 合法高代理项 + 低代理项成对保留，孤立代理项丢弃
    if (code >= 0xd800 && code <= 0xdbff) {
      if (i + 1 < input.length) {
        const next = input.charCodeAt(i + 1);
        if (next >= 0xdc00 && next <= 0xdfff) {
          out += input[i] + input[i + 1];
          i++;
        }
      }
      continue;
    }
    if (code >= 0xdc00 && code <= 0xdfff) {
      continue;
    }

    // 允许 TAB (0x09)、LF (0x0A)、CR (0x0D) 与标准可打印区
    const isAllowed =
      code === 0x09 ||
      code === 0x0a ||
      code === 0x0d ||
      (code >= 0x20 && code <= 0x7e) ||
      (code >= 0xa0 && code <= 0xd7ff) ||
      (code >= 0xe000 && code <= 0xfffd);

    if (isAllowed) {
      out += input[i];
    }
  }
  return out;
}

interface RawPdfFragment {
  x: number;
  y: number;
  size: number;
  width: number;
  text: string;
}

interface ClusteredLine {
  y: number;
  size: number;
  text: string;
}

function shouldInsertJoinSpace(prevText: string, nextText: string): boolean {
  if (!prevText || !nextText) return false;
  if (/\s$/.test(prevText) || /^\s/.test(nextText)) return false;
  const lastChar = prevText[prevText.length - 1];
  const firstChar = nextText[0];
  // 英文/数字/标点连接时补空格；中日韩字符连续拼接不插多余空格
  return /[A-Za-z0-9,.;:!?)]/.test(lastChar) && /[A-Za-z0-9(]/.test(firstChar);
}

/**
 * 将 pdf.js 单页文本项按基线坐标聚合成可读行与段落。
 */
export function aggregatePdfTextItems(
  items: Array<Record<string, unknown>>,
): { lines: string[]; paragraphs: string[]; charCount: number } {
  const fragments: RawPdfFragment[] = [];

  for (const item of items) {
    if (typeof item.str !== 'string' || item.str.length === 0) continue;
    const transform = Array.isArray(item.transform) ? (item.transform as number[]) : null;
    if (!transform || transform.length < 6) continue;

    const text = sanitizeXmlText(item.str);
    if (!text) continue;

    const scaleX = Math.hypot(transform[0] || 0, transform[1] || 0);
    const scaleY = Math.hypot(transform[2] || 0, transform[3] || 0);
    const size = scaleY || scaleX || 12;
    const x = Number(transform[4]) || 0;
    const y = Number(transform[5]) || 0;
    const width = typeof item.width === 'number' && Number.isFinite(item.width) ? item.width : 0;

    fragments.push({ x, y, size, width, text });
  }

  if (fragments.length === 0) {
    return { lines: [], paragraphs: [], charCount: 0 };
  }

  // 按基线 y 聚类（查找已有最接近的同基线行，容忍非顺序 PDF 内容流）
  const rows: { y: number; size: number; items: RawPdfFragment[] }[] = [];
  for (const frag of fragments) {
    const tolerance = Math.max(2, frag.size * 0.35);
    let matchedRow: (typeof rows)[number] | null = null;
    let bestDiff = Infinity;

    for (const row of rows) {
      const diff = Math.abs(row.y - frag.y);
      if (diff <= Math.max(tolerance, row.size * 0.35) && diff < bestDiff) {
        bestDiff = diff;
        matchedRow = row;
      }
    }

    if (matchedRow) {
      matchedRow.items.push(frag);
      matchedRow.size = Math.max(matchedRow.size, frag.size);
    } else {
      rows.push({ y: frag.y, size: frag.size, items: [frag] });
    }
  }

  // 行按 y 降序（从上到下），行内按 x 升序（从左到右）
  rows.sort((a, b) => b.y - a.y);

  const clusteredLines: ClusteredLine[] = [];
  for (const row of rows) {
    row.items.sort((a, b) => a.x - b.x);
    let lineText = '';
    let prev: RawPdfFragment | null = null;

    for (const frag of row.items) {
      if (prev) {
        const prevEnd =
          prev.width > 0 ? prev.x + prev.width : prev.x + prev.text.length * prev.size * 0.55;
        const gap = frag.x - prevEnd;
        const spaceThreshold = Math.max(prev.size * 0.28, 2);
        if (gap > spaceThreshold && !lineText.endsWith(' ') && !frag.text.startsWith(' ')) {
          lineText += ' ';
        }
      }
      lineText += frag.text;
      prev = frag;
    }

    const cleaned = lineText.replace(/[ \t]+/g, ' ').trim();
    if (cleaned.length > 0) {
      clusteredLines.push({ y: row.y, size: row.size, text: cleaned });
    }
  }

  const lines = clusteredLines.map((l) => l.text);
  if (lines.length === 0) {
    return { lines: [], paragraphs: [], charCount: 0 };
  }

  // 估算常规行距（优先在合理行距范围内取下中位数，避免少量行时被大段距拉偏）
  const allGaps: number[] = [];
  const normalGaps: number[] = [];
  for (let i = 1; i < clusteredLines.length; i++) {
    const gap = clusteredLines[i - 1].y - clusteredLines[i].y;
    const refSize = Math.max(clusteredLines[i - 1].size, clusteredLines[i].size, 10);
    if (gap > 0) {
      allGaps.push(gap);
      if (gap <= refSize * 2.4) {
        normalGaps.push(gap);
      }
    }
  }
  const gapPool = normalGaps.length > 0 ? normalGaps : allGaps;
  gapPool.sort((a, b) => a - b);
  const medianGap = gapPool.length > 0 ? gapPool[Math.floor((gapPool.length - 1) / 2)] : 0;

  const paragraphs: string[] = [];
  let currentPara = clusteredLines[0].text;

  for (let i = 1; i < clusteredLines.length; i++) {
    const prevLine = clusteredLines[i - 1];
    const currLine = clusteredLines[i];
    const gap = prevLine.y - currLine.y;
    const baseSize = Math.max(prevLine.size, currLine.size, 10);
    const paraThreshold = Math.max(
      medianGap > 0 ? medianGap * 1.45 : baseSize * 1.85,
      baseSize * 1.65,
    );

    const isListStart = /^([-*•·]|\d+[.、)）])\s*/.test(currLine.text);
    const isHeadingLike =
      currLine.size >= prevLine.size * 1.25 || prevLine.size >= currLine.size * 1.25;

    if (gap > paraThreshold || isListStart || isHeadingLike) {
      paragraphs.push(currentPara);
      currentPara = currLine.text;
    } else {
      currentPara += shouldInsertJoinSpace(currentPara, currLine.text)
        ? ` ${currLine.text}`
        : currLine.text;
    }
  }
  if (currentPara) {
    paragraphs.push(currentPara);
  }

  const charCount = lines.join('').replace(/\s+/g, '').length;
  return { lines, paragraphs, charCount };
}

/**
 * 仅读取 PDF 页数（用于上传后的文件信息预览）。
 */
export async function getPdfPageCount(file: File): Promise<number> {
  const pdfjs = await getPdfJs();
  const data = new Uint8Array(await file.arrayBuffer());
  const loadingTask = pdfjs.getDocument({ data });
  try {
    const doc = await loadingTask.promise;
    return doc.numPages;
  } finally {
    await loadingTask.destroy();
  }
}

/**
 * 从字节缓冲区逐页提取 PDF 真实文本。
 */
export async function extractPdfPagesFromBuffer(
  buffer: ArrayBuffer | Uint8Array,
): Promise<ExtractedPdfDocument> {
  const pdfjs = await getPdfJs();
  const data = buffer instanceof Uint8Array ? buffer.slice() : new Uint8Array(buffer).slice();
  const loadingTask = pdfjs.getDocument({ data });

  const pages: ExtractedPdfPage[] = [];
  let totalChars = 0;
  let pagesWithText = 0;

  try {
    const doc = await loadingTask.promise;
    for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber++) {
      const page = await doc.getPage(pageNumber);
      const textContent = await page.getTextContent();
      const rawItems = textContent.items as unknown as Array<Record<string, unknown>>;
      const { lines, paragraphs, charCount } = aggregatePdfTextItems(rawItems);

      if (charCount > 0) {
        pagesWithText++;
        totalChars += charCount;
      }

      pages.push({
        pageNumber,
        lines,
        paragraphs,
        charCount,
      });
    }

    return {
      pageCount: doc.numPages,
      pages,
      totalChars,
      pagesWithText,
      isScanned: totalChars === 0,
    };
  } finally {
    await loadingTask.destroy();
  }
}

export async function extractPdfPages(file: File): Promise<ExtractedPdfDocument> {
  return extractPdfPagesFromBuffer(await file.arrayBuffer());
}

function getBaseFileName(fileName: string): string {
  const base = fileName.replace(/\.pdf$/i, '').trim();
  return base || 'converted-pdf';
}

function sanitizeSheetName(rawName: string, usedNames: Set<string>): string {
  const cleaned = sanitizeXmlText(rawName)
    .replace(/[\\/?*[\]:]/g, '_')
    .trim();
  const base = (cleaned || 'Sheet').slice(0, EXCEL_MAX_SHEET_NAME_LEN);

  if (!usedNames.has(base)) {
    usedNames.add(base);
    return base;
  }

  for (let suffix = 2; suffix < 10000; suffix++) {
    const tag = `_${suffix}`;
    const candidate = `${base.slice(0, EXCEL_MAX_SHEET_NAME_LEN - tag.length)}${tag}`;
    if (!usedNames.has(candidate)) {
      usedNames.add(candidate);
      return candidate;
    }
  }
  return `Sheet_${usedNames.size + 1}`.slice(0, EXCEL_MAX_SHEET_NAME_LEN);
}

function splitExcelCellText(text: string, maxLen = EXCEL_SAFE_CELL_MAX_LEN): string[] {
  const clean = sanitizeXmlText(text);
  if (clean.length <= maxLen) return [clean];
  const chunks: string[] = [];
  for (let i = 0; i < clean.length; i += maxLen) {
    chunks.push(clean.slice(i, i + maxLen));
  }
  return chunks;
}

function estimateCharWeight(ch: string): number {
  const code = ch.charCodeAt(0);
  // 中日韩及全角符号按 2 个半角宽度估算
  if (code > 0x2e7f) return 2;
  return 1;
}

function wrapLongTextForSlide(line: string, maxWeight = PPTX_LINE_WEIGHT_LIMIT): string[] {
  const clean = sanitizeXmlText(line).trim();
  if (!clean) return [];

  const result: string[] = [];
  let current = '';
  let weight = 0;

  for (const ch of clean) {
    const w = estimateCharWeight(ch);
    if (weight + w > maxWeight && current.length > 0) {
      result.push(current);
      current = ch;
      weight = w;
    } else {
      current += ch;
      weight += w;
    }
  }
  if (current) result.push(current);
  return result;
}

/**
 * 将单页文本行按视觉行数拆分为若干张幻灯片文本块，避免文字溢出画布。
 */
export function splitLinesForSlides(
  lines: string[],
  maxVisualLines = PPTX_MAX_VISUAL_LINES_PER_SLIDE,
): string[][] {
  const wrappedLines: string[] = [];
  for (const line of lines) {
    wrappedLines.push(...wrapLongTextForSlide(line));
  }

  if (wrappedLines.length === 0) return [];

  const slides: string[][] = [];
  for (let i = 0; i < wrappedLines.length; i += maxVisualLines) {
    slides.push(wrappedLines.slice(i, i + maxVisualLines));
  }
  return slides;
}

/**
 * 生成 .docx 字节内容（Word）
 */
export async function buildDocxBytes(
  docData: ExtractedPdfDocument,
  meta: OfficeExportMeta,
): Promise<Uint8Array> {
  const safeFileName = sanitizeXmlText(meta.fileName);
  const children: Paragraph[] = [
    new Paragraph({
      spacing: { after: 120 },
      children: [new TextRun({ text: safeFileName, bold: true, size: 32 })],
    }),
    new Paragraph({
      spacing: { after: 80 },
      children: [
        new TextRun({
          text: `总页数：${docData.pageCount} 页 ｜ 大小：${formatFileSize(meta.fileSize)} ｜ 提取统计：${docData.pagesWithText}/${docData.pageCount} 页有文本，共 ${docData.totalChars} 字`,
          size: 20,
          color: '666666',
        }),
      ],
    }),
  ];

  if (docData.isScanned) {
    children.push(
      new Paragraph({
        spacing: { before: 120, after: 160 },
        children: [
          new TextRun({
            text: sanitizeXmlText(SCANNED_PDF_NOTICE),
            bold: true,
            size: 22,
            color: 'B45309',
          }),
        ],
      }),
    );
  } else {
    children.push(new Paragraph({ spacing: { after: 120 }, children: [] }));
  }

  for (const page of docData.pages) {
    children.push(
      new Paragraph({
        spacing: { before: 200, after: 100 },
        children: [
          new TextRun({
            text: `第 ${page.pageNumber} 页`,
            bold: true,
            size: 26,
            color: 'FB6400',
          }),
        ],
      }),
    );

    if (page.paragraphs.length === 0) {
      children.push(
        new Paragraph({
          spacing: { after: 120 },
          children: [
            new TextRun({
              text: EMPTY_PAGE_PLACEHOLDER,
              italics: true,
              size: 22,
              color: '888888',
            }),
          ],
        }),
      );
    } else {
      for (const para of page.paragraphs) {
        const cleanPara = sanitizeXmlText(para);
        if (!cleanPara) continue;
        children.push(
          new Paragraph({
            spacing: { after: 120, line: 340 },
            children: [new TextRun({ text: cleanPara, size: 22 })],
          }),
        );
      }
    }
  }

  const doc = new Document({
    sections: [{ children }],
  });
  const arrayBuffer = await Packer.toArrayBuffer(doc);
  return new Uint8Array(arrayBuffer);
}

/**
 * 生成 .xlsx 字节内容（Excel）
 */
export function buildXlsxBytes(
  docData: ExtractedPdfDocument,
  meta: OfficeExportMeta,
): Uint8Array {
  const wb = XLSX.utils.book_new();
  const usedSheetNames = new Set<string>();

  // 1. 概览表
  const summaryRows: (string | number)[][] = [
    ['项目', '内容'],
    ['文件名', sanitizeXmlText(meta.fileName)],
    ['文件大小', formatFileSize(meta.fileSize)],
    ['总页数', docData.pageCount],
    ['含文本页数', docData.pagesWithText],
    ['提取字符数', docData.totalChars],
    [
      '提取说明',
      docData.isScanned
        ? sanitizeXmlText(SCANNED_PDF_NOTICE)
        : `已提取 ${docData.pagesWithText}/${docData.pageCount} 页文本内容`,
    ],
    [],
    ['页码', '文本行数', '字符数', '内容预览'],
  ];

  for (const page of docData.pages) {
    const previewRaw =
      page.lines.length > 0 ? page.lines.join(' ') : EMPTY_PAGE_PLACEHOLDER;
    const preview = sanitizeXmlText(previewRaw).slice(0, 200);
    summaryRows.push([`第 ${page.pageNumber} 页`, page.lines.length, page.charCount, preview]);
  }

  const summarySheet = XLSX.utils.aoa_to_sheet(summaryRows);
  summarySheet['!cols'] = [{ wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 80 }];
  XLSX.utils.book_append_sheet(wb, summarySheet, sanitizeSheetName('概览', usedSheetNames));

  // 2. 正文内容表（<=50 页按页建表，>50 页合并为结构化全文表）
  if (docData.pageCount <= EXCEL_PER_PAGE_SHEET_LIMIT) {
    for (const page of docData.pages) {
      const rows: (string | number)[][] = [['行号', '文本内容']];
      if (page.lines.length === 0) {
        rows.push([1, EMPTY_PAGE_PLACEHOLDER]);
      } else {
        let rowIndex = 1;
        for (const line of page.lines) {
          for (const piece of splitExcelCellText(line)) {
            rows.push([rowIndex++, piece]);
          }
        }
      }
      const ws = XLSX.utils.aoa_to_sheet(rows);
      ws['!cols'] = [{ wch: 10 }, { wch: 100 }];
      const sheetName = sanitizeSheetName(`第${page.pageNumber}页`, usedSheetNames);
      XLSX.utils.book_append_sheet(wb, ws, sheetName);
    }
  } else {
    const allRows: (string | number)[][] = [['页码', '行号', '文本内容']];
    for (const page of docData.pages) {
      if (page.lines.length === 0) {
        allRows.push([`第 ${page.pageNumber} 页`, 1, EMPTY_PAGE_PLACEHOLDER]);
      } else {
        let rowIndex = 1;
        for (const line of page.lines) {
          for (const piece of splitExcelCellText(line)) {
            allRows.push([`第 ${page.pageNumber} 页`, rowIndex++, piece]);
          }
        }
      }
    }
    const allSheet = XLSX.utils.aoa_to_sheet(allRows);
    allSheet['!cols'] = [{ wch: 12 }, { wch: 10 }, { wch: 100 }];
    XLSX.utils.book_append_sheet(wb, allSheet, sanitizeSheetName('全文内容', usedSheetNames));
  }

  const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer | Uint8Array;
  return wbout instanceof Uint8Array ? wbout : new Uint8Array(wbout);
}

/**
 * 生成 .pptx 字节内容（PowerPoint）
 */
export async function buildPptxBytes(
  docData: ExtractedPdfDocument,
  meta: OfficeExportMeta,
): Promise<Uint8Array> {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';
  const baseName = sanitizeXmlText(getBaseFileName(meta.fileName));
  pptx.title = baseName;

  // 封面页
  const titleSlide = pptx.addSlide();
  titleSlide.addText(sanitizeXmlText(meta.fileName), {
    x: 0.6,
    y: 1.5,
    w: 8.8,
    h: 1.0,
    fontSize: 26,
    bold: true,
    color: '222222',
    breakLine: true,
  });
  titleSlide.addText(
    `总页数：${docData.pageCount} 页  |  文件大小：${formatFileSize(meta.fileSize)}  |  提取字数：${docData.totalChars} 字`,
    {
      x: 0.6,
      y: 2.7,
      w: 8.8,
      h: 0.6,
      fontSize: 15,
      color: '666666',
    },
  );
  if (docData.isScanned) {
    titleSlide.addText(sanitizeXmlText(SCANNED_PDF_NOTICE), {
      x: 0.6,
      y: 3.6,
      w: 8.8,
      h: 1.2,
      fontSize: 13,
      color: 'B45309',
      valign: 'top',
    });
  }

  // 内容页（超长页自动拆分为续页，避免文字溢出画布）
  for (const page of docData.pages) {
    const slideChunks = splitLinesForSlides(page.lines);

    if (slideChunks.length === 0) {
      const slide = pptx.addSlide();
      slide.addText(`第 ${page.pageNumber} 页`, {
        x: 0.6,
        y: 0.35,
        w: 8.8,
        h: 0.5,
        fontSize: 20,
        bold: true,
        color: 'FB6400',
      });
      slide.addText(EMPTY_PAGE_PLACEHOLDER, {
        x: 0.6,
        y: 1.2,
        w: 8.8,
        h: 3.8,
        fontSize: 14,
        color: '888888',
        valign: 'top',
      });
      continue;
    }

    const totalParts = slideChunks.length;
    slideChunks.forEach((chunkLines, idx) => {
      const slide = pptx.addSlide();
      const title =
        idx === 0
          ? `第 ${page.pageNumber} 页`
          : totalParts === 2
            ? `第 ${page.pageNumber} 页 (续)`
            : `第 ${page.pageNumber} 页 (续 ${idx})`;

      slide.addText(title, {
        x: 0.6,
        y: 0.35,
        w: 8.8,
        h: 0.5,
        fontSize: 20,
        bold: true,
        color: 'FB6400',
      });

      slide.addText(chunkLines.join('\n'), {
        x: 0.6,
        y: 1.0,
        w: 8.8,
        h: 4.3,
        fontSize: 13,
        color: '333333',
        valign: 'top',
        lineSpacingMultiple: 1.2,
      });
    });
  }

  const output = await pptx.write({ outputType: 'uint8array' });
  if (output instanceof Uint8Array) return output;
  if (output instanceof ArrayBuffer) return new Uint8Array(output);
  throw new Error('生成 PPTX 失败：意外的输出类型');
}

const MIME_BY_FORMAT: Record<OutputFormat, string> = {
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};

/**
 * 统一入口：将已提取的 PDF 文本结果转换为目标 Office 文件。
 */
export async function convertExtractedPdfToOffice(
  docData: ExtractedPdfDocument,
  meta: OfficeExportMeta,
  format: OutputFormat,
): Promise<OfficeExportResult> {
  const baseName = getBaseFileName(meta.fileName);
  let bytes: Uint8Array;

  if (format === 'docx') {
    bytes = await buildDocxBytes(docData, meta);
  } else if (format === 'xlsx') {
    bytes = buildXlsxBytes(docData, meta);
  } else {
    bytes = await buildPptxBytes(docData, meta);
  }

  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: MIME_BY_FORMAT[format] });
  return {
    bytes,
    blob,
    fileName: `${baseName}.${format}`,
  };
}
