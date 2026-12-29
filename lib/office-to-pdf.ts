// lib/office-to-pdf.ts
// 纯前端 Office 文档（.docx / .xlsx / .pptx）文本提取与 PDF 生成
// - .docx / .pptx：使用已安装的 jszip 解压 XML + DOMParser 提取段落与文本
// - .xlsx：使用已安装的 xlsx（SheetJS）逐表提取非空行
// - 中文字体：使用 @pdf-lib/fontkit 优先嵌入同源 /fonts/noto-sans-sc-regular.ttf，
//   失败时回退 jsDelivr 霞鹜文楷（带 8s 超时），再失败降级 StandardFonts.Helvetica。
// - 防崩兜底：所有 widthOfTextAtSize / drawText 前均基于当前字体真实字符集预过滤码点，
//   避免生僻字、Emoji 或缺字触发 pdf-lib "cannot encode" 异常。

import { PDFDocument, StandardFonts, rgb, type PDFFont } from 'pdf-lib';

export type OfficeType = 'docx' | 'xlsx' | 'pptx';
export type FontSource = 'local' | 'cdn' | 'helvetica';

export interface GenerateOfficePdfOptions {
  fileName: string;
  fileSize: number;
  fileType: OfficeType;
  text: string;
  loadLocalFont?: () => Promise<Uint8Array | null>;
  loadFallbackFont?: () => Promise<Uint8Array | null>;
  forceHelvetica?: boolean;
}

export interface GenerateOfficePdfResult {
  pdfBytes: Uint8Array;
  fontSource: FontSource;
  replacedCount: number;
  pageCount: number;
}

export const TYPE_LABELS: Record<OfficeType, string> = {
  docx: 'Word 文档',
  xlsx: 'Excel 表格',
  pptx: 'PPT 演示文稿',
};

const LOCAL_FONT_URL = '/fonts/noto-sans-sc-regular.ttf';
const CDN_FONT_URL =
  'https://cdn.jsdelivr.net/gh/lxgw/LxgwWenKai/fonts/TTF/LXGWWenKai-Regular.ttf';
const FONT_FETCH_TIMEOUT_MS = 8000;

export function formatOfficeFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// OLE2 复合文档魔数：旧版 .doc/.xls/.ppt 或带密码加密的 OOXML 文档
function isOle2File(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 8 &&
    bytes[0] === 0xd0 &&
    bytes[1] === 0xcf &&
    bytes[2] === 0x11 &&
    bytes[3] === 0xe0 &&
    bytes[4] === 0xa1 &&
    bytes[5] === 0xb1 &&
    bytes[6] === 0x1a &&
    bytes[7] === 0xe1
  );
}

// ZIP 文件魔数（PK\x03\x04 / PK\x05\x06 / PK\x07\x08）
function isZipFile(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    ((bytes[2] === 0x03 && bytes[3] === 0x04) ||
      (bytes[2] === 0x05 && bytes[3] === 0x06) ||
      (bytes[2] === 0x07 && bytes[3] === 0x08))
  );
}

function assertOoxmlContainer(buffer: ArrayBuffer, type: OfficeType): void {
  const bytes = new Uint8Array(buffer);
  if (bytes.length === 0) {
    throw new Error('文件内容为空，请重新选择有效文件');
  }
  if (isOle2File(bytes)) {
    throw new Error(
      '不支持加密文件或旧版二进制格式（.doc/.xls/.ppt），请另存为未加密的 .docx/.xlsx/.pptx 后重试',
    );
  }
  if (!isZipFile(bytes)) {
    throw new Error(
      `文件不是有效的 .${type} 文档（可能已损坏或后缀名被修改）`,
    );
  }
}

function parseXmlDocument(xml: string, label: string): Document {
  if (typeof DOMParser === 'undefined') {
    throw new Error('当前运行环境缺少 XML 解析器（DOMParser）');
  }
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const parserError = doc.getElementsByTagName('parsererror')[0];
  if (parserError) {
    throw new Error(`${label} XML 内容已损坏，无法解析`);
  }
  return doc;
}

/** 递归提取单个段落节点（<w:p> 或 <a:p>）内的文本，正确处理换行与制表符 */
function extractParagraphText(pNode: Element): string {
  const parts: string[] = [];

  const walk = (node: Node) => {
    if (node.nodeType !== 1) return; // ELEMENT_NODE
    const el = node as Element;
    const local = el.localName;

    if (local === 't') {
      if (el.textContent) parts.push(el.textContent);
      return;
    }
    if (local === 'br' || local === 'cr') {
      parts.push('\n');
      return;
    }
    if (local === 'tab') {
      parts.push('    ');
      return;
    }
    // 忽略删除修订/域指令等非正文节点
    if (local === 'delText' || local === 'instrText' || local === 'del') {
      return;
    }

    for (let i = 0; i < el.childNodes.length; i++) {
      walk(el.childNodes[i]);
    }
  };

  for (let i = 0; i < pNode.childNodes.length; i++) {
    walk(pNode.childNodes[i]);
  }
  return parts.join('');
}

/** 从 OOXML 的 Document 中按段落标签提取所有非空/分隔行 */
function extractLinesFromXmlDoc(doc: Document, paraLocalName: string): string[] {
  const lines: string[] = [];
  const all = doc.getElementsByTagName('*');

  for (let i = 0; i < all.length; i++) {
    const el = all[i];
    if (el.localName !== paraLocalName) continue;
    const rawPara = extractParagraphText(el);
    // 段落内可能因 <w:br/> 或 <a:br/> 产生多行
    const subLines = rawPara.split(/\r?\n/);
    for (const sub of subLines) {
      lines.push(sub.replace(/\r/g, ''));
    }
  }

  // 合并连续多余空行，去掉首尾空白行
  const cleaned: string[] = [];
  let lastEmpty = true;
  for (const line of lines) {
    const isEmpty = line.trim().length === 0;
    if (isEmpty) {
      if (!lastEmpty) {
        cleaned.push('');
        lastEmpty = true;
      }
    } else {
      cleaned.push(line);
      lastEmpty = false;
    }
  }
  while (cleaned.length > 0 && cleaned[cleaned.length - 1] === '') {
    cleaned.pop();
  }
  return cleaned;
}

export async function extractDocxText(buffer: ArrayBuffer): Promise<string> {
  assertOoxmlContainer(buffer, 'docx');
  const JSZip = (await import('jszip')).default;
  let zip: InstanceType<typeof JSZip>;
  try {
    zip = await JSZip.loadAsync(buffer);
  } catch {
    throw new Error('Word 文档压缩包已损坏，无法解压读取');
  }

  const docEntry = zip.file('word/document.xml');
  if (!docEntry) {
    throw new Error('未找到 Word 正文（word/document.xml），请确认文件是有效的 .docx 文档');
  }

  const xml = await docEntry.async('text');
  const xmlDoc = parseXmlDocument(xml, 'Word 文档');
  const lines = extractLinesFromXmlDoc(xmlDoc, 'p');

  if (lines.length === 0) {
    throw new Error('未在 Word 文档中提取到可读文字（文档可能为空或仅包含图片）');
  }
  return lines.join('\n');
}

export async function extractPptxText(buffer: ArrayBuffer): Promise<string> {
  assertOoxmlContainer(buffer, 'pptx');
  const JSZip = (await import('jszip')).default;
  let zip: InstanceType<typeof JSZip>;
  try {
    zip = await JSZip.loadAsync(buffer);
  } catch {
    throw new Error('PPT 演示文稿压缩包已损坏，无法解压读取');
  }

  const slideEntries: Array<{ num: number; name: string }> = [];
  zip.forEach((relativePath, file) => {
    if (file.dir) return;
    const match = relativePath.match(/^ppt\/slides\/slide(\d+)\.xml$/i);
    if (match) {
      slideEntries.push({ num: Number(match[1]), name: relativePath });
    }
  });

  if (slideEntries.length === 0) {
    throw new Error('未找到幻灯片内容（ppt/slides/slide*.xml），请确认文件是有效的 .pptx 文档');
  }

  // 按页码数字自然排序（确保 slide2 在 slide10 之前）
  slideEntries.sort((a, b) => a.num - b.num);

  const sections: string[] = [];
  let hasAnyText = false;

  for (const slide of slideEntries) {
    const file = zip.file(slide.name);
    if (!file) continue;
    const xml = await file.async('text');
    const xmlDoc = parseXmlDocument(xml, `幻灯片第 ${slide.num} 页`);
    const lines = extractLinesFromXmlDoc(xmlDoc, 'p');

    sections.push(`--- 第 ${slide.num} 页 ---`);
    if (lines.length > 0) {
      hasAnyText = true;
      sections.push(...lines);
    } else {
      sections.push('(本页无文字)');
    }
    sections.push('');
  }

  if (!hasAnyText) {
    throw new Error('未在 PPT 演示文稿中提取到可读文字（可能为空或仅包含图片）');
  }
  while (sections.length > 0 && sections[sections.length - 1] === '') {
    sections.pop();
  }
  return sections.join('\n');
}

export async function extractXlsxText(buffer: ArrayBuffer): Promise<string> {
  assertOoxmlContainer(buffer, 'xlsx');
  const XLSX = await import('xlsx');

  let workbook: ReturnType<typeof XLSX.read>;
  try {
    workbook = XLSX.read(new Uint8Array(buffer), { type: 'array' });
  } catch {
    throw new Error('Excel 表格解析失败，文件可能已损坏或受密码保护');
  }

  if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
    throw new Error('未在 Excel 表格中找到任何工作表');
  }

  const sections: string[] = [];
  let hasAnyText = false;

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) continue;
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });

    const nonEmptyRows: string[] = [];
    for (const row of rows) {
      if (!Array.isArray(row)) continue;
      const cells = row.map((cell) =>
        cell === null || cell === undefined ? '' : String(cell).replace(/\r?\n/g, ' ').trim(),
      );
      // 去掉行尾空白单元格
      while (cells.length > 0 && cells[cells.length - 1] === '') {
        cells.pop();
      }
      if (cells.length === 0 || cells.every((c) => c === '')) continue;
      nonEmptyRows.push(cells.join(' | '));
    }

    sections.push(`--- 工作表：${sheetName} ---`);
    if (nonEmptyRows.length > 0) {
      hasAnyText = true;
      sections.push(...nonEmptyRows);
    } else {
      sections.push('(本表无数据)');
    }
    sections.push('');
  }

  if (!hasAnyText) {
    throw new Error('未在 Excel 表格中提取到可读数据（所有工作表可能均为空）');
  }
  while (sections.length > 0 && sections[sections.length - 1] === '') {
    sections.pop();
  }
  return sections.join('\n');
}

export async function extractOfficeText(
  buffer: ArrayBuffer,
  type: OfficeType,
): Promise<string> {
  if (type === 'docx') return extractDocxText(buffer);
  if (type === 'pptx') return extractPptxText(buffer);
  return extractXlsxText(buffer);
}

async function fetchFontBytesWithTimeout(
  url: string,
  timeoutMs: number,
): Promise<Uint8Array | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    if (buf.byteLength < 1024) return null;
    return new Uint8Array(buf);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * 创建与当前 PDFFont 严格绑定的字符集预过滤器：
 * 按 Unicode 码点逐一校验，将字体无法编码的字符（Emoji、生僻字、控制字符等）
 * 替换为安全占位符，保证后续 widthOfTextAtSize 与 drawText 零 cannot encode 崩溃。
 */
export function createFontSanitizer(font: PDFFont, isCustomFont: boolean) {
  const supported = new Set<number>(font.getCharacterSet());
  const replacement = supported.has(0x3f) ? '?' : supported.has(0x20) ? ' ' : '';
  let replacedCount = 0;

  const sanitize = (input: string): string => {
    let out = '';
    for (const ch of input) {
      if (ch === '\r') continue;
      if (ch === '\t') {
        out += '    ';
        continue;
      }
      const cp = ch.codePointAt(0);
      if (cp === undefined) continue;
      // 过滤不可见控制字符
      if (cp < 0x20 || (cp >= 0x7f && cp <= 0x9f)) {
        out += replacement;
        replacedCount++;
        continue;
      }
      if (!isCustomFont && cp > 0xff) {
        out += replacement;
        replacedCount++;
        continue;
      }
      if (supported.has(cp)) {
        out += ch;
      } else {
        out += replacement;
        replacedCount++;
      }
    }
    return out;
  };

  return {
    sanitize,
    getReplacedCount: () => replacedCount,
  };
}

/** 按 Unicode 码点与可用宽度二分折行（不截断代理对，输入须已通过字符集预过滤） */
function wrapSafeLine(
  safeLine: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number,
): string[] {
  if (safeLine.length === 0) return [''];
  if (font.widthOfTextAtSize(safeLine, fontSize) <= maxWidth) return [safeLine];

  const chars = Array.from(safeLine);
  const result: string[] = [];
  let start = 0;

  while (start < chars.length) {
    let low = 1;
    let high = chars.length - start;
    let best = 1;

    while (low <= high) {
      const mid = (low + high) >> 1;
      const candidate = chars.slice(start, start + mid).join('');
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        best = mid;
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }

    result.push(chars.slice(start, start + best).join(''));
    start += best;
  }

  return result;
}

export async function generateOfficePdf(
  options: GenerateOfficePdfOptions,
): Promise<GenerateOfficePdfResult> {
  const {
    fileName,
    fileSize,
    fileType,
    text,
    loadLocalFont = () => fetchFontBytesWithTimeout(LOCAL_FONT_URL, FONT_FETCH_TIMEOUT_MS),
    loadFallbackFont = () => fetchFontBytesWithTimeout(CDN_FONT_URL, FONT_FETCH_TIMEOUT_MS),
    forceHelvetica = false,
  } = options;

  const pdfDoc = await PDFDocument.create();

  let font: PDFFont | null = null;
  let fontSource: FontSource = 'helvetica';

  if (!forceHelvetica) {
    const fontkitMod = await import('@pdf-lib/fontkit');
    const fontkit =
      'create' in fontkitMod
        ? fontkitMod
        : ((fontkitMod as { default?: unknown }).default ?? fontkitMod);
    pdfDoc.registerFontkit(fontkit as Parameters<typeof pdfDoc.registerFontkit>[0]);

    // 1. 优先加载本站同源字体
    const localBytes = await loadLocalFont();
    if (localBytes) {
      try {
        font = await pdfDoc.embedFont(localBytes, { subset: true });
        fontSource = 'local';
      } catch {
        font = null;
      }
    }

    // 2. 同源失败时回退 jsDelivr 霞鹜文楷（带超时）
    if (!font) {
      const cdnBytes = await loadFallbackFont();
      if (cdnBytes) {
        try {
          font = await pdfDoc.embedFont(cdnBytes, { subset: true });
          fontSource = 'cdn';
        } catch {
          font = null;
        }
      }
    }
  }

  // 3. 均失败时降级至 Helvetica
  if (!font) {
    font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    fontSource = 'helvetica';
  }

  const isCustomFont = fontSource !== 'helvetica';
  const sanitizer = createFontSanitizer(font, isCustomFont);

  const fontSize = 11;
  const lineHeight = 16;
  const margin = 50;
  const pageWidth = 595.28; // A4
  const pageHeight = 841.89;
  const textWidth = pageWidth - margin * 2;

  const rawHeaderLines = [
    `文件：${fileName}`,
    `类型：${TYPE_LABELS[fileType]}`,
    `大小：${formatOfficeFileSize(fileSize)}`,
    '',
    '--- 提取内容 ---',
    '',
  ];

  const rawBodyLines = text.length > 0 ? text.split('\n') : ['(未提取到可读文本)'];
  const wrappedLines: string[] = [];

  for (const rawLine of [...rawHeaderLines, ...rawBodyLines]) {
    const safeLine = sanitizer.sanitize(rawLine);
    wrappedLines.push(...wrapSafeLine(safeLine, font, fontSize, textWidth));
  }

  const drawFooter = (page: ReturnType<typeof pdfDoc.addPage>, pageNum: number) => {
    const footerText = sanitizer.sanitize(
      isCustomFont ? `第 ${pageNum} 页` : `Page ${pageNum}`,
    );
    const footerWidth = font!.widthOfTextAtSize(footerText, 9);
    page.drawText(footerText, {
      x: (pageWidth - footerWidth) / 2,
      y: 28,
      size: 9,
      font: font!,
      color: rgb(0.5, 0.5, 0.5),
    });
  };

  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;
  let pageNum = 1;

  for (const line of wrappedLines) {
    if (y - lineHeight < margin) {
      drawFooter(page, pageNum);
      page = pdfDoc.addPage([pageWidth, pageHeight]);
      y = pageHeight - margin;
      pageNum++;
    }
    if (line.length > 0) {
      page.drawText(line, {
        x: margin,
        y,
        size: fontSize,
        font,
        color: rgb(0.1, 0.1, 0.1),
      });
    }
    y -= lineHeight;
  }

  drawFooter(page, pageNum);

  const pdfBytes = await pdfDoc.save();
  return {
    pdfBytes,
    fontSource,
    replacedCount: sanitizer.getReplacedCount(),
    pageCount: pageNum,
  };
}
