// lib/download-db.ts — 下载状态持久化（断点续传）
// 主键始终使用规范化后的原始下载 URL（解耦 GitHub 镜像 URL），
// 当前实际请求地址（镜像或直链）保存在 activeUrl 字段中。

const DB_NAME = 'fast-download-db';
const DB_VERSION = 1;
const STORE_NAME = 'downloads';

// 与 app/api/github-mirrors/route.ts 保持一致的默认已知 GitHub 镜像前缀
export const DEFAULT_GITHUB_MIRROR_PREFIXES = [
  'https://gh-proxy.com/',
  'https://ghfast.top/',
  'https://github.ur1.fun/',
  'https://gh.llkk.cc/',
] as const;

export interface DownloadState {
  url: string;                           // 主键：规范化后的原始下载 URL（不含镜像前缀）
  activeUrl?: string;                    // 当前实际下载 URL（选中的镜像或直链）
  fileName: string;
  fileSize: number;
  contentType: string;
  threadCount: number;
  chunkSize?: number;                    // 单分片大小（字节），用于续传一致性校验
  chunkCount?: number;                   // 分片总数，用于续传一致性校验
  chunkBuffers: (ArrayBuffer | null)[];  // 按分片索引对齐的已下载分片数据
  completedChunks: boolean[];            // 哪些分片已完成
  startedAt: number;
  updatedAt: number;
}

function collectMirrorPrefixes(extraMirrorPrefixes: string[] = []): string[] {
  const seen = new Set<string>();
  const prefixes: string[] = [];

  for (const raw of [...DEFAULT_GITHUB_MIRROR_PREFIXES, ...extraMirrorPrefixes]) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const normalized = trimmed.endsWith('/') ? trimmed : `${trimmed}/`;
    const key = normalized.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      prefixes.push(normalized);
    }
  }
  return prefixes;
}

/**
 * 将用户输入或镜像包裹后的下载 URL 规范化为原始下载 URL，用作 IndexedDB 唯一主键。
 * 同一文件在原始链接与任意已知 GitHub 镜像之间切换时，始终映射到同一主键。
 */
export function normalizeDownloadUrl(
  rawUrl: string,
  extraMirrorPrefixes: string[] = [],
): string {
  let current = rawUrl.trim();
  if (!current) return '';

  const prefixes = collectMirrorPrefixes(extraMirrorPrefixes);

  // 循环剥离已知镜像代理前缀（支持嵌套或多层代理误粘贴场景）
  let stripped = true;
  while (stripped) {
    stripped = false;
    const lower = current.toLowerCase();
    for (const prefix of prefixes) {
      const lowerPrefix = prefix.toLowerCase();
      if (lower.startsWith(lowerPrefix)) {
        const rest = current.slice(prefix.length).trim();
        if (rest) {
          current = /^https?:\/\//i.test(rest)
            ? rest
            : `https://${rest.replace(/^\/+/, '')}`;
          stripped = true;
          break;
        }
      }
    }
  }

  try {
    const parsed = new URL(current);
    // 去掉不影响文件内容的 hash 片段；URL 构造会自动小写 scheme 与 host 并去除默认端口
    parsed.hash = '';
    return parsed.toString();
  } catch {
    return current;
  }
}

/**
 * 校验 IndexedDB 续传记录是否与当前文件大小及分片元数据一致，
 * 防止文件更新、分片边界变更或旧版压缩数组错位导致合并出损坏文件。
 */
export function isResumeStateCompatible(
  state: DownloadState | null | undefined,
  expectedFileSize: number,
): boolean {
  if (!state || !Number.isFinite(expectedFileSize) || expectedFileSize <= 0) {
    return false;
  }
  if (state.fileSize !== expectedFileSize) return false;
  if (!Number.isInteger(state.threadCount) || state.threadCount <= 0) return false;

  const expectedChunkSize = Math.ceil(expectedFileSize / state.threadCount);
  const expectedChunkCount = Math.ceil(expectedFileSize / expectedChunkSize);

  if (state.chunkSize !== undefined && state.chunkSize !== expectedChunkSize) {
    return false;
  }
  if (state.chunkCount !== undefined && state.chunkCount !== expectedChunkCount) {
    return false;
  }

  if (
    !Array.isArray(state.completedChunks) ||
    !Array.isArray(state.chunkBuffers) ||
    state.completedChunks.length !== expectedChunkCount ||
    state.chunkBuffers.length !== expectedChunkCount
  ) {
    return false;
  }

  for (let i = 0; i < expectedChunkCount; i++) {
    const start = i * expectedChunkSize;
    const end = Math.min(start + expectedChunkSize - 1, expectedFileSize - 1);
    const chunkTotal = end - start + 1;
    const buf = state.chunkBuffers[i];

    if (buf !== null && buf !== undefined) {
      if (typeof (buf as ArrayBuffer).byteLength !== 'number') return false;
      if (buf.byteLength < 0 || buf.byteLength > chunkTotal) return false;
    }

    if (state.completedChunks[i]) {
      if (!buf || buf.byteLength !== chunkTotal) return false;
    }
  }

  return true;
}

function buildLegacyLookupKeys(
  rawUrl: string,
  canonicalUrl: string,
  extraMirrorPrefixes: string[] = [],
): string[] {
  const keys = new Set<string>();
  if (canonicalUrl) keys.add(canonicalUrl);
  const trimmed = rawUrl.trim();
  if (trimmed) keys.add(trimmed);

  // 兼容旧版以镜像 URL 为主键写入的记录
  if (canonicalUrl && /^https?:\/\/github\.com\//i.test(canonicalUrl)) {
    for (const prefix of collectMirrorPrefixes(extraMirrorPrefixes)) {
      keys.add(`${prefix}${canonicalUrl}`);
    }
  }
  return Array.from(keys);
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'url' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function getByExactKey(store: IDBObjectStore, key: string): Promise<DownloadState | null> {
  return new Promise((resolve, reject) => {
    const req = store.get(key);
    req.onsuccess = () => resolve((req.result as DownloadState | undefined) || null);
    req.onerror = () => reject(req.error);
  });
}

export async function saveDownloadState(
  state: DownloadState,
  extraMirrorPrefixes: string[] = [],
): Promise<void> {
  const canonicalUrl = normalizeDownloadUrl(state.url, extraMirrorPrefixes);
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put({
      ...state,
      url: canonicalUrl,
      activeUrl: state.activeUrl || state.url,
      updatedAt: Date.now(),
    });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getDownloadState(
  url: string,
  extraMirrorPrefixes: string[] = [],
): Promise<DownloadState | null> {
  const canonicalUrl = normalizeDownloadUrl(url, extraMirrorPrefixes);
  const lookupKeys = buildLegacyLookupKeys(url, canonicalUrl, extraMirrorPrefixes);
  if (lookupKeys.length === 0) return null;

  const db = await openDB();
  const tx = db.transaction(STORE_NAME, 'readonly');
  const store = tx.objectStore(STORE_NAME);

  for (const key of lookupKeys) {
    const found = await getByExactKey(store, key);
    if (found) {
      return {
        ...found,
        url: canonicalUrl,
        activeUrl: found.activeUrl || found.url,
      };
    }
  }
  return null;
}

export async function deleteDownloadState(
  url: string,
  extraMirrorPrefixes: string[] = [],
): Promise<void> {
  const canonicalUrl = normalizeDownloadUrl(url, extraMirrorPrefixes);
  const keysToDelete = buildLegacyLookupKeys(url, canonicalUrl, extraMirrorPrefixes);
  if (keysToDelete.length === 0) return;

  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    for (const key of keysToDelete) {
      store.delete(key);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
