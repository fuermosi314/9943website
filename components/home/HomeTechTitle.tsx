'use client';

import { useEffect, useRef, useState } from 'react';

interface HomeTechTitleProps {
  downgraded?: boolean;
}

const BRAND_DIGITS = ['9', '9', '4', '3'] as const;

interface CharMetrics {
  width: number;
  height: number;
}

/**
 * 轻量零依赖版科技感文字主标题组件
 * - 仅在桌面精确指针设备且未开启减动效/省电简洁背景模式时启用逐字悬停矢量选框
 * - 悬停「9 / 9 / 4 / 3」任一字符时切换为空心虚线内联 SVG 轮廓 + 锚点选框 + 宽高微标
 * - 右侧「小工具大全」保持实心清晰可读且支持划选
 */
export default function HomeTechTitle({ downgraded = false }: HomeTechTitleProps) {
  const [interactive, setInteractive] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [metrics, setMetrics] = useState<CharMetrics>({ width: 24, height: 40 });
  const charRefs = useRef<Array<HTMLSpanElement | null>>([]);

  useEffect(() => {
    const evaluate = () => {
      const fine =
        window.matchMedia?.('(hover: hover) and (pointer: fine)').matches ?? false;
      const reduced =
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
      setInteractive(window.innerWidth >= 1024 && fine && !reduced && !downgraded);
    };
    evaluate();
    window.addEventListener('resize', evaluate);
    return () => window.removeEventListener('resize', evaluate);
  }, [downgraded]);

  useEffect(() => {
    if (!interactive && hoveredIdx !== null) {
      setHoveredIdx(null);
    }
  }, [interactive, hoveredIdx]);

  const handleEnter = (idx: number) => {
    if (!interactive) return;
    const el = charRefs.current[idx];
    if (el) {
      const r = el.getBoundingClientRect();
      setMetrics({
        width: Math.max(1, Math.round(r.width)),
        height: Math.max(1, Math.round(r.height)),
      });
    }
    setHoveredIdx(idx);
  };

  const handleLeave = () => {
    setHoveredIdx(null);
  };

  return (
    <div
      className="hidden lg:flex items-baseline gap-3"
      data-testid="home-tech-title"
      data-interactive={interactive ? 'true' : 'false'}
    >
      <h1
        className="inline-flex items-baseline text-[40px] font-bold tracking-tight leading-none select-text"
        style={{ color: 'var(--home-text-primary)' }}
        data-home-text-selectable="true"
        aria-label="9943"
      >
        {BRAND_DIGITS.map((ch, idx) => {
          const isHovered = interactive && hoveredIdx === idx;
          return (
            <span
              key={`${ch}-${idx}`}
              ref={(el) => {
                charRefs.current[idx] = el;
              }}
              onMouseEnter={() => handleEnter(idx)}
              onMouseLeave={handleLeave}
              data-testid={`home-tech-char-${idx}`}
              data-hovered={isHovered ? 'true' : 'false'}
              className="relative inline-flex items-center justify-center px-[1px]"
            >
              <span
                className="transition-opacity duration-150"
                style={{ opacity: isHovered ? 0 : 1 }}
              >
                {ch}
              </span>

              {isHovered && (
                <>
                  <svg
                    aria-hidden="true"
                    data-testid={`home-tech-svg-${idx}`}
                    viewBox={`0 0 ${metrics.width} ${metrics.height}`}
                    className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
                  >
                    <text
                      x="50%"
                      y="52%"
                      dominantBaseline="central"
                      textAnchor="middle"
                      fill="transparent"
                      stroke="var(--home-accent)"
                      strokeWidth="1.35"
                      strokeDasharray="3.2 2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      style={{
                        fontSize: '40px',
                        fontWeight: 700,
                        fontFamily: 'inherit',
                      }}
                    >
                      {ch}
                    </text>
                  </svg>

                  <span
                    aria-hidden="true"
                    data-testid={`home-tech-box-${idx}`}
                    className="pointer-events-none absolute -inset-x-[2px] -inset-y-[2px]"
                    style={{
                      border: '1px solid var(--home-tech-box-border)',
                    }}
                  >
                    <span className="home-tech-anchor -top-[2.5px] -left-[2.5px]" />
                    <span className="home-tech-anchor -top-[2.5px] -right-[2.5px]" />
                    <span className="home-tech-anchor -bottom-[2.5px] -left-[2.5px]" />
                    <span className="home-tech-anchor -bottom-[2.5px] -right-[2.5px]" />
                  </span>

                  <span
                    aria-hidden="true"
                    data-testid={`home-tech-meta-${idx}`}
                    className="pointer-events-none absolute -top-[22px] -left-[2px] whitespace-nowrap px-1.5 py-[1px] rounded-[5px] text-[10px] font-mono font-medium leading-tight tabular-nums"
                    style={{
                      backgroundColor: 'var(--home-tag-bg)',
                      border: '1px solid var(--home-tag-border)',
                      color: 'var(--home-tag-ink)',
                    }}
                  >
                    {ch} {metrics.width} × {metrics.height}
                  </span>
                </>
              )}
            </span>
          );
        })}
      </h1>

      <span
        className="text-base font-medium tracking-wide select-text"
        style={{ color: 'var(--home-text-secondary)' }}
        data-home-text-selectable="true"
        data-testid="home-title-subtitle"
      >
        小工具大全
      </span>
    </div>
  );
}
