import { NextRequest, NextResponse } from 'next/server';
import { resolveDouyin } from '@/lib/douyin-browser';
import { checkSharedRateLimit } from '@/lib/upstash';

interface ParseResult {
  success: boolean;
  platform: string;
  type?: 'video' | 'images';
  title?: string;
  videoUrl?: string;
  imageUrls?: string[];
  coverUrl?: string;
  author?: string;
  error?: string;
  fallbackUrl?: string;
}

// 每 IP 每分钟最多 10 次。
// 走 Upstash 的跨实例共享计数（见 lib/upstash.ts）——
// 原先是进程内 Map，Serverless 下每个实例各记一份、冷启动即清零，等于没有限流。
const RATE_LIMIT_PER_MIN = 10;

function detectPlatform(url: string): string | null {
  if (/douyin\.com|iesdouyin\.com/.test(url)) return 'douyin';
  if (/bilibili\.com|b23\.tv/.test(url)) return 'bilibili';
  if (/kuaishou\.com|v\.kuaishou\.com/.test(url)) return 'kuaishou';
  if (/xiaohongshu\.com|xhslink\.com/.test(url)) return 'xiaohongshu';
  return null;
}

const HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
};

// ===== 抖音解析 =====
//
// 短链 → aweme_id → （缓存 / 无头浏览器）→ uri → 无水印直链
//
// 历史：原实现走 `iesdouyin.com/web/api/v2/aweme/iteminfo/`，该接口已下线
// （全球范围返回 200 空响应）。替代接口需要登录态 + secsdk 签名，只能用
// 浏览器跑。细节见 lib/douyin-browser.ts 顶部注释。

const DOUYIN_SHARE_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1';

// 从分享链接（或整段分享文字）里解析出 aweme_id
async function resolveDouyinAwemeId(url: string): Promise<string | null> {
  // 先看链接本身是否已经带 id，省一次请求
  const direct =
    url.match(/\/video\/(\d+)/) || url.match(/\/note\/(\d+)/) || url.match(/aweme_id=(\d+)/);
  if (direct) return direct[1];

  try {
    const resp = await fetch(url, {
      headers: { ...HEADERS, 'User-Agent': DOUYIN_SHARE_UA },
      redirect: 'follow',
      signal: AbortSignal.timeout(8000),
    });
    const finalUrl = resp.url || url;
    const m =
      finalUrl.match(/\/video\/(\d+)/) ||
      finalUrl.match(/\/note\/(\d+)/) ||
      finalUrl.match(/aweme_id=(\d+)/) ||
      finalUrl.match(/\/(\d{15,})/);
    return m ? m[1] : null;
  } catch {
    return null;
  }
}

// 用视频内部 uri 换取无水印直链。
// 该地址永久有效（不带过期 token），且不需要任何鉴权。
function douyinPlayUrl(uri: string): string {
  return `https://aweme.snssdk.com/aweme/v1/play/?video_id=${encodeURIComponent(uri)}&ratio=1080p&line=0`;
}

const DOUYIN_FALLBACK = {
  success: false as const,
  platform: 'douyin',
  error: '解析失败，视频可能已删除或账号登录态已过期',
  fallbackUrl: 'https://douyin.wtf/',
};

async function parseDouyin(url: string): Promise<ParseResult> {
  const awemeId = await resolveDouyinAwemeId(url);
  if (!awemeId) {
    return { success: false, platform: 'douyin', error: '未能从链接中解析出视频 ID', fallbackUrl: 'https://douyin.wtf/' };
  }

  const detail = await resolveDouyin(awemeId);
  if (!detail) return { ...DOUYIN_FALLBACK };

  if (detail.type === 'images' && detail.images?.length) {
    return {
      success: true,
      platform: 'douyin',
      type: 'images',
      title: detail.desc || '抖音作品',
      imageUrls: detail.images,
      coverUrl: detail.images[0],
      author: detail.author,
    };
  }

  if (!detail.uri) return { ...DOUYIN_FALLBACK };

  return {
    success: true,
    platform: 'douyin',
    type: 'video',
    title: detail.desc || '抖音作品',
    videoUrl: douyinPlayUrl(detail.uri),
    coverUrl: detail.cover,
    author: detail.author,
  };
}

// ===== Bilibili 解析 =====
async function parseBilibili(url: string): Promise<ParseResult> {
  try {
    // 1. 提取 BV ID
    let bvId = '';
    const bvMatch = url.match(/BV[a-zA-Z0-9]+/);
    if (bvMatch) {
      bvId = bvMatch[0];
    } else {
      // 可能是短链 b23.tv，先跟随重定向
      const resp = await fetch(url, {
        headers: HEADERS,
        redirect: 'manual',
        signal: AbortSignal.timeout(10000),
      });
      const redirectUrl = resp.headers.get('location') || '';
      const redirectBv = redirectUrl.match(/BV[a-zA-Z0-9]+/);
      if (redirectBv) {
        bvId = redirectBv[0];
      }
    }

    if (!bvId) {
      return {
        success: false,
        platform: 'bilibili',
        error: '无法从链接中提取视频 BV 号',
        fallbackUrl: 'https://www.bilibili.com',
      };
    }

    // 2. 获取视频信息
    const infoResp = await fetch(`https://api.bilibili.com/x/web-interface/view?bvid=${bvId}`, {
      headers: {
        ...HEADERS,
        Referer: 'https://www.bilibili.com/',
      },
      signal: AbortSignal.timeout(10000),
    });

    const infoData = await infoResp.json();
    if (infoData.code !== 0 || !infoData.data) {
      return {
        success: false,
        platform: 'bilibili',
        error: infoData.message || '获取视频信息失败',
        fallbackUrl: 'https://www.bilibili.com',
      };
    }

    const { title, owner, cid } = infoData.data;
    const pic = infoData.data.pic;

    // 3. 获取音画合一 MP4 播放地址（fnval=1 + platform=html5 优先返回带音轨的 durl）
    const playResp = await fetch(
      `https://api.bilibili.com/x/player/playurl?bvid=${bvId}&cid=${cid}&qn=80&fnval=1&platform=html5&high_quality=1`,
      {
        headers: {
          ...HEADERS,
          Referer: `https://www.bilibili.com/video/${bvId}`,
        },
        signal: AbortSignal.timeout(10000),
      }
    );

    const playData = await playResp.json();
    if (playData.code !== 0) {
      return {
        success: false,
        platform: 'bilibili',
        error: '获取播放地址失败',
        fallbackUrl: 'https://www.bilibili.com',
      };
    }

    // 优先使用音画合一的 MP4 直链（durl）
    const playUrl = playData.data?.durl?.[0]?.url;
    if (playUrl) {
      return {
        success: true,
        platform: 'bilibili',
        title: title || 'B站视频',
        videoUrl: playUrl,
        coverUrl: pic,
        author: owner?.name,
      };
    }

    // 若仅返回音画分离的 DASH 流且无 durl，明确报错而非静默交付无声视频
    if (playData.data?.dash?.video?.[0]?.baseUrl) {
      return {
        success: false,
        platform: 'bilibili',
        error: '该视频当前仅返回音画分离（DASH）流，暂无法直接导出带声音的完整视频',
        fallbackUrl: 'https://www.bilibili.com',
      };
    }

    return {
      success: false,
      platform: 'bilibili',
      error: '无法获取视频播放地址（可能需要登录查看高清版本）',
      fallbackUrl: 'https://www.bilibili.com',
    };
  } catch (err) {
    return {
      success: false,
      platform: 'bilibili',
      error: `解析失败: ${err instanceof Error ? err.message : '未知错误'}`,
      fallbackUrl: 'https://www.bilibili.com',
    };
  }
}

// ===== 快手：返回第三方工具链接 =====
function parseKuaishou(_url: string): ParseResult {
  return {
    success: false,
    platform: 'kuaishou',
    error: '快手暂不支持服务端解析，请使用第三方工具',
    fallbackUrl: 'https://douyin.wtf/',
  };
}

// ===== 小红书：返回第三方工具链接 =====
function parseXiaohongshu(_url: string): ParseResult {
  return {
    success: false,
    platform: 'xiaohongshu',
    error: '小红书暂不支持服务端解析，请使用第三方工具',
    fallbackUrl: 'https://douyin.wtf/',
  };
}

const PARSERS: Record<string, (url: string) => Promise<ParseResult> | ParseResult> = {
  douyin: parseDouyin,
  bilibili: parseBilibili,
  kuaishou: parseKuaishou,
  xiaohongshu: parseXiaohongshu,
};

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0] || 'unknown';
  // fail-open：Redis 不可用时放行（宁可防护弱一点，也不让限流设施成为故障点）
  const allowed = await checkSharedRateLimit(`video:${ip}`, RATE_LIMIT_PER_MIN);
  if (allowed === false) {
    return NextResponse.json({ error: '请求过于频繁，请稍后再试' }, { status: 429 });
  }

  let body: { url?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: '请求格式错误' }, { status: 400 });
  }

  const { url } = body;
  if (!url) {
    return NextResponse.json({ error: '请提供视频链接' }, { status: 400 });
  }

  // 从分享文本中提取 URL（用户可能粘贴整段分享文字）
  const urlMatch = url.match(/https?:\/\/[^\s<>"')]+/);
  if (!urlMatch) {
    return NextResponse.json({ error: '未在输入中找到有效链接' }, { status: 400 });
  }

  // 基本 URL 校验
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(urlMatch[0]);
  } catch {
    return NextResponse.json({ error: '请输入有效的 URL 链接' }, { status: 400 });
  }

  const platform = detectPlatform(parsedUrl.href);
  if (!platform) {
    return NextResponse.json(
      {
        success: false,
        platform: 'unknown',
        error: '不支持的平台，目前支持：抖音、B站（快手、小红书支持第三方工具跳转）',
        supportedPlatforms: ['douyin', 'bilibili', 'kuaishou', 'xiaohongshu'],
      },
      { status: 400 }
    );
  }

  const parser = PARSERS[platform];
  const result = await parser(parsedUrl.href);

  return NextResponse.json(result);
}
