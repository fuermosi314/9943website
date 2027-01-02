import { NextResponse } from 'next/server';

// 每小时重新拉取一次最新 release，避免构建期静态冻结与前端直调限流
export const revalidate = 3600;

const FALLBACK_VERSION = '3.4.0';
const FALLBACK_EXE = `https://github.com/BeyondDimension/SteamTools/releases/download/${FALLBACK_VERSION}/Steam++_v${FALLBACK_VERSION}_win_x64_aot.exe`;
const FALLBACK_7Z = `https://github.com/BeyondDimension/SteamTools/releases/download/${FALLBACK_VERSION}/Steam++_v${FALLBACK_VERSION}_win_x64_aot.7z`;

const UA = 'Mozilla/5.0 (compatible; 9943website/1.0)';

interface ReleasePayload {
  version: string;
  exeUrl: string;
  zipUrl: string;
  source: 'github-api' | 'github-web' | 'fallback';
}

function pickWinAssets(assets: { name: string; url: string }[]) {
  const exe =
    assets.find((a) => /win_x64_aot\.exe$/i.test(a.name)) ||
    assets.find((a) => /win_x64.*\.exe$/i.test(a.name));
  const zip =
    assets.find((a) => /win_x64_aot\.7z$/i.test(a.name)) ||
    assets.find((a) => /win_x64.*\.7z$/i.test(a.name));
  return { exe, zip };
}

async function fetchFromGitHubApi(): Promise<ReleasePayload | null> {
  try {
    const resp = await fetch(
      'https://api.github.com/repos/BeyondDimension/SteamTools/releases/latest',
      {
        headers: {
          Accept: 'application/vnd.github.v3+json',
          'User-Agent': UA,
        },
        signal: AbortSignal.timeout(10000),
      }
    );
    if (!resp.ok) return null;

    const data = (await resp.json()) as {
      tag_name?: string;
      assets?: { name: string; browser_download_url: string }[];
    };
    const assets = (data.assets || []).map((a) => ({
      name: a.name,
      url: a.browser_download_url,
    }));
    const { exe, zip } = pickWinAssets(assets);
    if (!exe && !zip) return null;

    return {
      version: (data.tag_name || FALLBACK_VERSION).replace(/^v/i, ''),
      exeUrl: exe?.url || FALLBACK_EXE,
      zipUrl: zip?.url || FALLBACK_7Z,
      source: 'github-api',
    };
  } catch {
    return null;
  }
}

async function fetchFromGitHubWeb(): Promise<ReleasePayload | null> {
  try {
    const latestResp = await fetch(
      'https://github.com/BeyondDimension/SteamTools/releases/latest',
      {
        headers: { 'User-Agent': UA },
        redirect: 'follow',
        signal: AbortSignal.timeout(10000),
      }
    );
    if (!latestResp.ok) return null;

    const tagFromUrl = latestResp.url.match(/\/releases\/tag\/([^/?#]+)/)?.[1];
    let tag = tagFromUrl;
    if (!tag) {
      const html = await latestResp.text();
      tag = html.match(
        /\/BeyondDimension\/SteamTools\/releases\/tag\/([^"'<\s]+)/
      )?.[1];
    }
    if (!tag) return null;

    const assetsResp = await fetch(
      `https://github.com/BeyondDimension/SteamTools/releases/expanded_assets/${encodeURIComponent(tag)}`,
      {
        headers: { 'User-Agent': UA },
        signal: AbortSignal.timeout(10000),
      }
    );
    if (!assetsResp.ok) return null;

    const assetsHtml = await assetsResp.text();
    const matches = Array.from(
      assetsHtml.matchAll(
        /href="(\/BeyondDimension\/SteamTools\/releases\/download\/[^"]+)"/g
      )
    );
    const assets = matches.map((m) => {
      const url = `https://github.com${m[1]}`;
      const name = decodeURIComponent(url.split('/').pop() || '');
      return { name, url };
    });
    const { exe, zip } = pickWinAssets(assets);
    if (!exe && !zip) return null;

    return {
      version: tag.replace(/^v/i, ''),
      exeUrl: exe?.url || FALLBACK_EXE,
      zipUrl: zip?.url || FALLBACK_7Z,
      source: 'github-web',
    };
  } catch {
    return null;
  }
}

export async function GET() {
  const fromApi = await fetchFromGitHubApi();
  if (fromApi) {
    return NextResponse.json(fromApi, {
      headers: {
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      },
    });
  }

  const fromWeb = await fetchFromGitHubWeb();
  if (fromWeb) {
    return NextResponse.json(fromWeb, {
      headers: {
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      },
    });
  }

  const fallback: ReleasePayload = {
    version: FALLBACK_VERSION,
    exeUrl: FALLBACK_EXE,
    zipUrl: FALLBACK_7Z,
    source: 'fallback',
  };
  return NextResponse.json(fallback, {
    headers: {
      'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=3600',
    },
  });
}
