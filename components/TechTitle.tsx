'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

export interface TechTitleProps {
  /** 要渲染的标题文本（兼容中英文、数字、符号） */
  text: string;
  /** 可选右侧副标题（仅首页 hero 模式使用） */
  subtitle?: string;
  /** 视觉规格：hero 为首页 40px 品牌主标题；header 为 ToolShell 子页顶栏醒目标题 */
  variant?: 'hero' | 'header';
  /** 语义标签，默认 h1 */
  as?: 'h1' | 'h2' | 'span';
  /** 可选覆盖静态降级（默认仅按屏幕尺寸、指针类型与 prefers-reduced-motion 自动判断） */
  downgraded?: boolean;
  /** 供外层传入的自定义类名 */
  className?: string;
  /** 供自动化测试或定位使用的 testId */
  testId?: string;
}

interface CharMetrics {
  width: number;
  height: number;
  fontSize: number;
}

/**
 * 9943 全站共享科技感矢量文字标题组件
 * - 桌面端精确指针设备（>=1024px 且未开启系统减动效）悬停任一非空字符时，
 *   切换为干净的空心虚线内联 SVG 轮廓 + 紧贴字形高度的四角锚点选框（无尺寸小字标签）
 * - 放宽逐字间距，确保悬停虚线框与四角锚点留出舒适呼吸感、不压住相邻字符
 * - 移动端、触屏及 prefers-reduced-motion 自动降级为普通静态文字
 */
export default function TechTitle({
  text,
  subtitle,
  variant = 'header',
  as = 'h1',
  downgraded = false,
  className = '',
  testId,
}: TechTitleProps) {
  const [interactive, setInteractive] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [metrics, setMetrics] = useState<CharMetrics>(() =>
    variant === 'hero'
      ? { width: 26, height: 40, fontSize: 40 }
      : { width: 22, height: 22, fontSize: 21 }
  );
  const charRefs = useRef<Array<HTMLSpanElement | null>>([]);

  const chars = useMemo(() => Array.from(text), [text]);

  useEffect(() => {
    const mqFine = window.matchMedia?.('(hover: hover) and (pointer: fine)');
    const mqReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const evaluate = () => {
      const fine = mqFine?.matches ?? false;
      const reduced = mqReduced?.matches ?? false;
      setInteractive(
        window.innerWidth >= 1024 && fine && !reduced && !downgraded
      );
    };
    evaluate();
    window.addEventListener('resize', evaluate, { passive: true });
    mqFine?.addEventListener?.('change', evaluate);
    mqReduced?.addEventListener?.('change', evaluate);
    return () => {
      window.removeEventListener('resize', evaluate);
      mqFine?.removeEventListener?.('change', evaluate);
      mqReduced?.removeEventListener?.('change', evaluate);
    };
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
      const computedFs = parseFloat(window.getComputedStyle(el).fontSize);
      setMetrics({
        width: Math.max(1, Math.round(r.width)),
        height: Math.max(1, Math.round(r.height)),
        fontSize:
          Number.isFinite(computedFs) && computedFs > 0
            ? computedFs
            : variant === 'hero'
              ? 40
              : 21,
      });
    }
    setHoveredIdx(idx);
  };

  const handleLeave = () => {
    setHoveredIdx(null);
  };

  const isHero = variant === 'hero';
  const HeadingTag = as;

  // 非对称校准上下留白（抵消字体 ascent/cap-height 与 central 基线的视觉下移），配合舒适字距保证选框清爽不碰相邻字符
  const boxInsetClass = isHero
    ? 'top-[2.5px] -bottom-[2.5px] -left-[3.5px] -right-[3.5px]'
    : '-top-[1px] -bottom-[3px] -left-[2px] -right-[2px]';
  const charPadClass = isHero ? 'px-[1.5px]' : 'px-[1px]';
  const anchorClass = isHero ? 'home-tech-anchor' : 'home-tech-anchor home-tech-anchor-sm';
  const anchorOffset = isHero ? '-2.5px' : '-2px';
  const strokeWidth = isHero ? 1.35 : 1.05;
  const strokeDasharray = isHero ? '3.2 2.2' : '2.4 1.7';

  const headingNode = interactive ? (
    <HeadingTag
      className={
        isHero
          ? `inline-flex items-baseline gap-[6px] text-[40px] font-bold leading-none select-text ${className}`
          : `inline-flex items-center gap-[2.5px] text-[16px] sm:text-[19px] md:text-[20px] font-bold leading-none select-text whitespace-nowrap max-w-full ${className}`
      }
      style={{ color: 'var(--home-text-primary)' }}
      data-home-text-selectable="true"
      data-testid={testId || (isHero ? undefined : 'tool-shell-title')}
      data-tech-interactive="true"
      aria-label={text}
    >
      {chars.map((ch, idx) => {
        if (ch === ' ') {
          return (
            <span key={`sp-${idx}`} className="inline-block whitespace-pre">
              {' '}
            </span>
          );
        }
        const isHovered = hoveredIdx === idx;
        return (
          <span
            key={`${ch}-${idx}`}
            ref={(el) => {
              charRefs.current[idx] = el;
            }}
            onMouseEnter={() => handleEnter(idx)}
            onMouseLeave={handleLeave}
            data-testid={isHero ? `home-tech-char-${idx}` : `tool-tech-char-${idx}`}
            data-hovered={isHovered ? 'true' : 'false'}
            className={`relative inline-flex items-center justify-center leading-none ${charPadClass}`}
          >
            <span
              className="transition-opacity duration-150 leading-none"
              style={{ opacity: isHovered ? 0 : 1 }}
            >
              {ch}
            </span>

            {isHovered && (
              <>
                <svg
                  aria-hidden="true"
                  data-testid={isHero ? `home-tech-svg-${idx}` : `tool-tech-svg-${idx}`}
                  viewBox={`0 0 ${metrics.width} ${metrics.height}`}
                  className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
                >
                  <text
                    x="50%"
                    y="51%"
                    dominantBaseline="central"
                    textAnchor="middle"
                    fill="transparent"
                    stroke="var(--home-accent)"
                    strokeWidth={strokeWidth}
                    strokeDasharray={strokeDasharray}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{
                      fontSize: `${metrics.fontSize}px`,
                      fontWeight: 700,
                      fontFamily: 'inherit',
                    }}
                  >
                    {ch}
                  </text>
                </svg>

                <span
                  aria-hidden="true"
                  data-testid={isHero ? `home-tech-box-${idx}` : `tool-tech-box-${idx}`}
                  className={`pointer-events-none absolute ${boxInsetClass}`}
                  style={{
                    border: '1px solid var(--home-tech-box-border)',
                  }}
                >
                  <span
                    className={anchorClass}
                    style={{ top: anchorOffset, left: anchorOffset }}
                  />
                  <span
                    className={anchorClass}
                    style={{ top: anchorOffset, right: anchorOffset }}
                  />
                  <span
                    className={anchorClass}
                    style={{ bottom: anchorOffset, left: anchorOffset }}
                  />
                  <span
                    className={anchorClass}
                    style={{ bottom: anchorOffset, right: anchorOffset }}
                  />
                </span>
              </>
            )}
          </span>
        );
      })}
    </HeadingTag>
  ) : (
    <HeadingTag
      className={
        isHero
          ? `inline-flex items-baseline text-[40px] font-bold tracking-[0.04em] leading-none select-text ${className}`
          : `block max-w-full text-[15px] sm:text-[19px] md:text-[20px] font-bold tracking-[0.02em] leading-none truncate select-text ${className}`
      }
      style={{ color: 'var(--home-text-primary)' }}
      data-home-text-selectable="true"
      data-testid={testId || (isHero ? undefined : 'tool-shell-title')}
      data-tech-interactive="false"
    >
      {text}
    </HeadingTag>
  );

  if (isHero) {
    return (
      <div
        className="hidden lg:flex items-baseline gap-3.5"
        data-testid="home-tech-title"
        data-interactive={interactive ? 'true' : 'false'}
      >
        {headingNode}
        {subtitle && (
          <span
            className="text-base font-medium tracking-wide select-text"
            style={{ color: 'var(--home-text-secondary)' }}
            data-home-text-selectable="true"
            data-testid="home-title-subtitle"
          >
            {subtitle}
          </span>
        )}
      </div>
    );
  }

  return headingNode;
}
