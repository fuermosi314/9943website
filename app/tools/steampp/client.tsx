'use client';
import Link from 'next/link';
import { useToolHistory } from '@/lib/useToolHistory';
import { useEffect, useState } from 'react';
import ToolShell from '@/components/ToolShell';

const FALLBACK_VERSION = '3.4.0';

interface DownloadItem {
  name: string;
  icon: string;
  url: string;
  desc: string;
  color: string;
  isGithubRelease?: boolean;
}

const fallbackDownloads: DownloadItem[] = [
  {
    name: 'Windows x64 安装版',
    icon: '🪟',
    url: `https://github.com/BeyondDimension/SteamTools/releases/download/${FALLBACK_VERSION}/Steam++_v${FALLBACK_VERSION}_win_x64_aot.exe`,
    desc: 'Windows 64 位 · AOT 安装版 · 推荐',
    color: 'from-blue-500 to-blue-600',
    isGithubRelease: true,
  },
  {
    name: 'Windows x64 便携版',
    icon: '📦',
    url: `https://github.com/BeyondDimension/SteamTools/releases/download/${FALLBACK_VERSION}/Steam++_v${FALLBACK_VERSION}_win_x64_aot.7z`,
    desc: 'Windows 64 位 · 7z 压缩包，解压即用',
    color: 'from-cyan-500 to-teal-600',
    isGithubRelease: true,
  },
  {
    name: 'macOS',
    icon: '🍎',
    url: 'https://steampp.net',
    desc: '前往官网下载 macOS 版本',
    color: 'from-slate-500 to-slate-600',
  },
  {
    name: 'Linux',
    icon: '🐧',
    url: 'https://steampp.net',
    desc: '前往官网下载 Linux 版本',
    color: 'from-indigo-500 to-violet-600',
  },
];

interface SteamppReleaseResponse {
  version?: string;
  exeUrl?: string;
  zipUrl?: string;
}

export default function SteamppPage() {
  useToolHistory('steampp');
  const [version, setVersion] = useState(FALLBACK_VERSION);
  const [downloads, setDownloads] = useState<DownloadItem[]>(fallbackDownloads);

  useEffect(() => {
    fetch('/api/steampp-release')
      .then((res) => {
        if (!res.ok) throw new Error('获取版本失败');
        return res.json();
      })
      .then((data: SteamppReleaseResponse) => {
        if (data.version) {
          setVersion(data.version.replace(/^v/i, ''));
        }
        if (!data.exeUrl && !data.zipUrl) return;

        setDownloads((prev) =>
          prev.map((d) => {
            if (d.name === 'Windows x64 安装版' && data.exeUrl) {
              return { ...d, url: data.exeUrl };
            }
            if (d.name === 'Windows x64 便携版' && data.zipUrl) {
              return { ...d, url: data.zipUrl };
            }
            return d;
          })
        );
      })
      .catch(() => {
        // 保留内置最新稳定版 GitHub 直链兜底
      });
  }, []);

  return (
    <ToolShell title="Watt Toolkit 下载" toolId="steampp" category="website" maxWidth="2xl">
      <div className="max-w-lg mx-auto">
        <div className="text-center mb-8">
          <div
            className="w-20 h-20 mx-auto mb-4 flex items-center justify-center"
            data-testid="tool-hero-icon"
            data-icon-kind="native-image"
          >
            <img src="/site-icons/steampp.png" alt="Watt Toolkit" className="w-20 h-20 object-contain rounded-2xl drop-shadow-sm" />
          </div>
          <h2 className="text-2xl font-bold text-[var(--home-text-primary)] mb-2">Watt Toolkit</h2>
          <p className="text-[var(--home-text-secondary)] text-sm" data-testid="steampp-version">
            原 Steam++ · Steam 加速/令牌/多账号管理工具（官方最新版 v{version}）
          </p>
        </div>

        <div className="space-y-4">
          {downloads.map((d) =>
            d.isGithubRelease ? (
              <div
                key={d.name}
                className="glass-card p-5 flex flex-col sm:flex-row sm:items-center gap-4 hover:border-[var(--home-accent)] transition-all"
              >
                <div className="flex items-center gap-4 flex-1 min-w-0">
                  <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${d.color} flex items-center justify-center text-2xl shrink-0 shadow-sm`}>
                    {d.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-[var(--home-text-primary)] font-semibold text-lg">{d.name}</h3>
                    <p className="text-[var(--home-text-secondary)] text-sm">{d.desc}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 justify-end">
                  <Link
                    href={`/tools/fast-download?url=${encodeURIComponent(d.url)}`}
                    data-testid={`steampp-fast-${d.name.includes('便携') ? '7z' : 'exe'}`}
                    className="px-3.5 py-2 bg-[var(--home-btn-primary-bg)] text-[var(--home-btn-primary-fg)] rounded-lg text-sm font-medium hover:opacity-90 transition-opacity whitespace-nowrap"
                  >
                    高速下载
                  </Link>
                  <a
                    href={d.url}
                    download
                    data-testid={`steampp-direct-${d.name.includes('便携') ? '7z' : 'exe'}`}
                    className="px-3 py-2 rounded-lg text-sm font-medium border border-[var(--home-border-subtle)] bg-[var(--home-input-bg)] text-[var(--home-text-primary)] hover:border-[var(--home-accent)] transition-colors whitespace-nowrap"
                  >
                    GitHub 直连
                  </a>
                </div>
              </div>
            ) : (
              <a
                key={d.name}
                href={d.url}
                target="_blank"
                rel="noopener noreferrer"
                className="glass-card p-5 flex items-center gap-4 group hover:border-[var(--home-accent)] transition-all"
              >
                <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${d.color} flex items-center justify-center text-2xl shrink-0 shadow-sm`}>
                  {d.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-[var(--home-text-primary)] font-semibold text-lg">{d.name}</h3>
                  <p className="text-[var(--home-text-secondary)] text-sm">{d.desc}</p>
                </div>
                <div className="shrink-0 px-4 py-2 bg-[var(--home-btn-primary-bg)] text-[var(--home-btn-primary-fg)] rounded-lg text-sm font-medium group-hover:opacity-90 transition-opacity">
                  前往
                </div>
              </a>
            )
          )}
        </div>

        <div className="mt-8 glass-card p-5">
          <h3 className="text-[var(--home-text-primary)] font-semibold mb-3">核心功能</h3>
          <ul className="space-y-2 text-[var(--home-text-secondary)] text-sm">
            <li>• <span className="text-[var(--home-text-primary)] font-medium">网络加速</span>：Steam 商店/社区/CDN 加速，解决国内访问慢</li>
            <li>• <span className="text-[var(--home-text-primary)] font-medium">本地令牌</span>：多账号令牌管理，一键切换</li>
            <li>• <span className="text-[var(--home-text-primary)] font-medium">库存管理</span>：游戏库存浏览，本地存档备份</li>
            <li>• <span className="text-[var(--home-text-primary)] font-medium">账号切换</span>：多平台账号一键切换（Steam/Epic/EA 等）</li>
            <li>• <span className="text-[var(--home-text-primary)] font-medium">挂卡功能</span>：Steam 挂卡，自动掉卡</li>
          </ul>
        </div>

        <div className="mt-4 glass-card p-5">
          <h3 className="text-[var(--home-text-primary)] font-semibold mb-3">安装提示</h3>
          <ul className="space-y-2 text-[var(--home-text-secondary)] text-sm">
            <li>• 国内网络推荐使用「高速下载」，自动匹配 GitHub 镜像加速通道</li>
            <li>• Windows 安装版：双击 .exe 运行，按提示安装</li>
            <li>• Windows 便携版：下载 .7z 解压，运行 Steam++.exe</li>
            <li>• macOS/Linux：前往官网选择对应版本下载</li>
            <li>• 安装后首次启动需登录 Watt 账号</li>
          </ul>
        </div>

        <div className="mt-4 text-center space-x-4">
          <a
            href="https://steampp.net"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-[var(--home-text-secondary)] hover:text-[var(--home-accent-ink)] transition-colors"
          >
            官网：steampp.net
          </a>
          <a
            href="https://github.com/BeyondDimension/SteamTools"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-[var(--home-text-secondary)] hover:text-[var(--home-accent-ink)] transition-colors"
          >
            GitHub 开源仓库
          </a>
        </div>
      </div>
    </ToolShell>
  );
}
