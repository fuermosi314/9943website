'use client';

import Link from 'next/link';
import type { HomeSkin, HomeTheme } from './HomeAtmosphere';

interface HomeBrandBadgeProps {
  theme: HomeTheme;
  skin: HomeSkin;
}

/**
 * 9943 顶栏透明棱镜徽章（保留首页顶栏左侧 Logo 跳转意见反馈页的既有契约）
 */
export default function HomeBrandBadge({ theme, skin }: HomeBrandBadgeProps) {
  const isLight = theme === 'light';
  const isSky = skin === 'sky-blue';

  const prismStroke = isLight
    ? isSky
      ? '#1D64A8'
      : '#2B543E'
    : isSky
      ? '#8ECBFB'
      : '#B3D9CA';

  const prismLine = isLight
    ? isSky
      ? '#4A6075'
      : '#4A5D52'
    : isSky
      ? '#5EB4FA'
      : '#8FB8A8';

  return (
    <Link
      href="/feedback"
      className="relative inline-flex items-center gap-2.5 pl-1 pr-2 py-0.5 rounded-full group shrink-0 transition-opacity duration-150 hover:opacity-90"
      aria-label="9943 小工具大全 · 意见反馈"
      title="意见反馈"
      data-testid="home-brand-badge"
    >
      {/* Translucent Prism Glass Mark */}
      <span
        className="relative w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200 group-hover:scale-[1.04] overflow-hidden"
        style={{
          background: 'var(--home-icon-bg)',
          border: '1px solid var(--home-border-strong)',
          boxShadow: 'inset 0 1px 0 var(--home-icon-inset)',
        }}
      >
        <svg viewBox="0 0 28 28" className="w-5 h-5" fill="none" aria-hidden="true">
          <path
            d="M14 3.5L23.5 9.2V18.8L14 24.5L4.5 18.8V9.2L14 3.5Z"
            stroke={prismStroke}
            strokeWidth="1.55"
            fill={
              isSky
                ? isLight
                  ? 'rgba(154,212,245,0.34)'
                  : 'rgba(94,180,250,0.20)'
                : isLight
                  ? 'rgba(168,200,196,0.28)'
                  : 'rgba(143,184,168,0.18)'
            }
          />
          <path
            d="M14 3.5V14M14 14L23.5 9.2M14 14L4.5 9.2M14 14V24.5"
            stroke={prismLine}
            strokeWidth="1.25"
            strokeOpacity="0.86"
          />
          <circle
            cx="14"
            cy="14"
            r="2.1"
            fill={isLight ? prismStroke : '#E8F2FA'}
          />
        </svg>
      </span>

      <span className="flex flex-col leading-none">
        <span
          className="text-[15px] font-bold tracking-tight"
          style={{ color: 'var(--home-text-primary)' }}
        >
          9943
        </span>
      </span>
    </Link>
  );
}
