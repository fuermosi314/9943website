// Upstash Redis 的极简封装（原生 fetch 打 REST pipeline，不引 npm 依赖）
//
// 为什么要有这个文件：这个模式在项目里原本已经出现过多次
// （app/api/chat/route.ts 的共享限流、lib/douyin-browser.ts 的解析缓存等），
// 统一抽到这里维护可信 IP 提取、跨实例共享限流与 fail-open 内存降级。
//
// 统一原则是 **fail-open**：Redis 不可用时返回 null 或自动降级为进程内内存限流，
// 绝不让缓存/限流这类辅助设施把主流程拖挂，也不在 Redis 抖动时彻底裸奔。

const REDIS_TIMEOUT_MS = 3000;
const MAX_MEMORY_RATE_KEYS = 5000;

interface MemoryRateRecord {
  count: number;
  resetTime: number;
}

const memoryRateLimits = new Map<string, MemoryRateRecord>();

/**
 * 提取可信客户端 IP。
 * 优先取平台注入的 `x-real-ip`（trim 后非空）；
 * 否则取 `x-forwarded-for` 逗号切分后的**最右有效段**（对齐 Cloudflare + Vercel 代理链路，
 * 避免客户端伪造最左段绕过限流）；兜底返回 `'unknown'`。
 */
export function getClientIp(req: Request): string {
  const realIp = req.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;

  const xff = req.headers.get('x-forwarded-for');
  if (xff) {
    const hops = xff
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean);
    if (hops.length > 0) return hops[hops.length - 1];
  }
  return 'unknown';
}

export function redisEnv(): { url: string; token: string } | null {
  const url = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;
  return url && token ? { url, token } : null;
}

/**
 * 执行一批 Redis 命令。失败（含未配置）时返回 null，调用方需自行降级。
 */
export async function redisPipeline(
  commands: unknown[][],
): Promise<{ result?: unknown }[] | null> {
  const env = redisEnv();
  if (!env) return null;
  try {
    const res = await fetch(`${env.url}/pipeline`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(commands),
      signal: AbortSignal.timeout(REDIS_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as { result?: unknown }[];
  } catch (err) {
    console.error('[upstash] 不可用', err instanceof Error ? err.message : err);
    return null;
  }
}

/**
 * 进程内固定窗口内存限流（作为 Upstash 不可用时的 fail-open 降级层）。
 */
export function checkMemoryRateLimit(
  key: string,
  limit: number,
  windowSec = 60,
): boolean {
  const now = Date.now();
  const windowMs = windowSec * 1000;
  const mapKey = `${key}:${windowSec}`;
  const record = memoryRateLimits.get(mapKey);

  if (!record || now > record.resetTime) {
    // 防伪造 key 刷爆内存：超上限直接清空，不做全表扫描放大 CPU
    if (memoryRateLimits.size >= MAX_MEMORY_RATE_KEYS) {
      memoryRateLimits.clear();
    }
    memoryRateLimits.set(mapKey, { count: 1, resetTime: now + windowMs });
    return true;
  }

  if (record.count >= limit) return false;
  record.count++;
  return true;
}

/**
 * 跨实例共享的分钟级计数器限流。
 *
 * 取代各 route 里自建的进程内 Map —— 那种实现在 Serverless 下形同虚设：
 * 每个实例各记一份，冷启动即清零，扩容后更是完全没有上限。
 *
 * @returns true = 放行；false = 超限；null = Redis 不可用（调用方按 fail-open 处理）
 */
export async function checkSharedRateLimit(
  key: string,
  limit: number,
  windowSec = 60,
): Promise<boolean | null> {
  const bucket = Math.floor(Date.now() / (windowSec * 1000));
  const redisKey = `rl:${key}:${bucket}`;
  const r = await redisPipeline([
    ['INCR', redisKey],
    ['EXPIRE', redisKey, String(windowSec * 2)],
  ]);
  if (!r) return null;
  const count = Number(r[0]?.result);
  if (!Number.isFinite(count)) return null;
  return count <= limit;
}

/**
 * 跨实例共享限流 + fail-open 内存 Map 降级。
 * 优先走 Upstash Redis 计数；Redis 未配置、超时或网络异常时自动退回本实例内存限流，
 * 绝不因 Redis 抖动抛出 500，也避免完全失去限流保护。
 *
 * @returns true = 放行；false = 超限
 */
export async function checkRateLimitWithFallback(
  key: string,
  limit: number,
  windowSec = 60,
): Promise<boolean> {
  const shared = await checkSharedRateLimit(key, limit, windowSec);
  if (shared !== null) return shared;
  return checkMemoryRateLimit(key, limit, windowSec);
}
