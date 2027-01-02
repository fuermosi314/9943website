'use client';

import { useEffect, useRef, useState } from 'react';
import type { HomeTheme } from './HomeAtmosphere';

export const DEFAULT_CURSOR_COLOR = '#5BD49B';

interface RippleItem {
  id: number;
  x: number;
  y: number;
  color: string;
}

interface HomeCursorAndRippleProps {
  theme: HomeTheme;
  downgraded: boolean;
  /** 是否启用自定义指针（false 时彻底恢复系统原生指针） */
  enabled: boolean;
  /** 自定义指针 hex 色（默认薄荷浅绿 #5BD49B），4 形态光标与点击水波纹色实时跟随 */
  cursorColor: string;
}

const RIPPLE_SKIP_SELECTOR =
  'input, textarea, select, [contenteditable="true"], [data-home-native-cursor="true"]';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return [r, g, b];
  } else if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return [r, g, b];
  }
  return [91, 212, 155];
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const a = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
}

/**
 * 9943 首页净室原创 2 态圆润修长几何硬件光标套件（viewBox="0 0 24 24"）
 * - 常规箭头（default，26×26，热点 5, 3）：沿 67.5° 严格轴对称（±22.0°），修长苗条比例 1 : 1.43，柔和圆角 + 平滑浅内凹
 * - 文本竖杠（text，24×24，热点 12, 12）：纤细柔和现代书签感 I 字竖杠
 * - 开启自定义指针时全站交互元素统一沿用 default 箭头，仅输入/可选文字切至 text；关闭后彻底回退系统原生光标
 * - 双层纯外扩柔和描边：浅色用柔深青灰 #2C4356，深色用清透雾白 #E6F4FA（高对比不隐身）
 */
const DEFAULT_CURSOR_SIZE = 26;
const TEXT_CURSOR_SIZE = 24;
const CURSOR_OUTER_STROKE = 2.6;

export const CLEAN_ROOM_CURSOR_SPEC = {
  viewBox: '0 0 24 24',
  defaultSize: DEFAULT_CURSOR_SIZE,
  textSize: TEXT_CURSOR_SIZE,
  outerStrokeWidth: CURSOR_OUTER_STROKE,
  visibleBorderPx: CURSOR_OUTER_STROKE / 2,
  aspectRatio: '1 : 1.43',
  hotspots: {
    default: [5, 3] as const,
    text: [12, 12] as const,
  },
  defaultPath:
    'M5.02 4.70 Q5.00 2.60 6.47 4.10 L16.01 13.79 Q17.34 15.15 15.44 15.04 L11.82 14.83 Q10.02 14.72 8.82 16.07 L6.41 18.78 Q5.15 20.20 5.13 18.30 Z',
  textPath: 'M9.5 4.5 H14.5 M12.0 4.5 V19.5 M9.5 19.5 H14.5',
} as const;

function encodeSvgCursor(
  svg: string,
  hotspotX: number,
  hotspotY: number,
  fallback: string
): string {
  return `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}") ${hotspotX} ${hotspotY}, ${fallback}`;
}

export interface HomeCursorSuite {
  defaultCursor: string;
  textCursor: string;
}

/**
 * 构建 2 态净室原创软萌硬件光标套件（常规箭头 / 纤细文本竖杠）
 */
export function buildHomeCursorSuite(
  fillColor: string,
  theme: HomeTheme
): HomeCursorSuite {
  const rgb = hexToRgb(fillColor);
  const lum = relativeLuminance(rgb);
  const isLight = theme === 'light';
  // 柔和双主题高对比描边：浅色用深青灰 #2C4356（极深填充反白）；深色用清透雾白 #E6F4FA（极浅填充切深蓝灰）
  const stroke = isLight
    ? lum < 0.1
      ? '#F8FAFC'
      : '#2C4356'
    : lum > 0.78
      ? '#162636'
      : '#E6F4FA';
  const shadow = isLight ? 'rgba(26,43,60,0.14)' : 'rgba(2,8,16,0.38)';
  const sw = CURSOR_OUTER_STROKE;

  // 1. 常规态：软萌胖圆双脚无尾箭头（双层纯外扩柔和描边，26×26，热点 4, 3）
  const defaultSvg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${DEFAULT_CURSOR_SIZE}" height="${DEFAULT_CURSOR_SIZE}" viewBox="0 0 24 24" fill="none">`,
    `<g transform="translate(0.65 0.85)"><path d="${CLEAN_ROOM_CURSOR_SPEC.defaultPath}" fill="${shadow}" stroke="${shadow}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/></g>`,
    `<path d="${CLEAN_ROOM_CURSOR_SPEC.defaultPath}" fill="${stroke}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>`,
    `<path d="${CLEAN_ROOM_CURSOR_SPEC.defaultPath}" fill="${fillColor}"/>`,
    '</svg>',
  ].join('');

  // 2. 文本输入/选字态：纤细柔和现代书签感 I 字竖杠（24×24，热点 12, 12）
  const textSvg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${TEXT_CURSOR_SIZE}" height="${TEXT_CURSOR_SIZE}" viewBox="0 0 24 24" fill="none">`,
    `<g transform="translate(0.55 0.75)"><path d="${CLEAN_ROOM_CURSOR_SPEC.textPath}" stroke="${shadow}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></g>`,
    `<path d="${CLEAN_ROOM_CURSOR_SPEC.textPath}" stroke="${stroke}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`,
    `<path d="${CLEAN_ROOM_CURSOR_SPEC.textPath}" stroke="${fillColor}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`,
    '</svg>',
  ].join('');

  return {
    defaultCursor: encodeSvgCursor(
      defaultSvg,
      CLEAN_ROOM_CURSOR_SPEC.hotspots.default[0],
      CLEAN_ROOM_CURSOR_SPEC.hotspots.default[1],
      'auto'
    ),
    textCursor: encodeSvgCursor(
      textSvg,
      CLEAN_ROOM_CURSOR_SPEC.hotspots.text[0],
      CLEAN_ROOM_CURSOR_SPEC.hotspots.text[1],
      'text'
    ),
  };
}

/**
 * 4 形态同主题原生 CSS 硬件光标套件 + 独立点击同心清泉水波纹
 */
export default function HomeCursorAndRipple({
  theme,
  downgraded,
  enabled,
  cursorColor,
}: HomeCursorAndRippleProps) {
  const [finePointer, setFinePointer] = useState<boolean>(false);
  const [ripples, setRipples] = useState<RippleItem[]>([]);
  const rippleIdRef = useRef<number>(0);
  const colorRef = useRef<string>(cursorColor);
  colorRef.current = cursorColor;

  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const update = () => setFinePointer(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const clearAll = () => {
      root.style.removeProperty('--home-cursor-default');
      root.style.removeProperty('--home-cursor-text');
      delete document.body.dataset.homeCustomCursor;
      delete document.body.dataset.homeCursorColor;
    };

    if (!finePointer || !enabled) {
      clearAll();
      return undefined;
    }

    const suite = buildHomeCursorSuite(cursorColor, theme);
    root.style.setProperty('--home-cursor-default', suite.defaultCursor);
    root.style.setProperty('--home-cursor-text', suite.textCursor);
    document.body.dataset.homeCustomCursor = 'true';
    document.body.dataset.homeCursorColor = cursorColor;

    return clearAll;
  }, [finePointer, enabled, cursorColor, theme]);

  useEffect(() => {
    if (!finePointer || !enabled || downgraded) return undefined;

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      if (e.button !== 0) return;

      const reduced =
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
      if (reduced) return;

      if (
        e.clientX >= document.documentElement.clientWidth - 4 ||
        e.clientY >= document.documentElement.clientHeight - 4
      ) {
        return;
      }

      const target = e.target;
      if (target instanceof Element) {
        if (!target.closest('.home-scope')) return;
        if (target.closest(RIPPLE_SKIP_SELECTOR)) return;
      }

      const id = ++rippleIdRef.current;
      const nextRipple: RippleItem = {
        id,
        x: e.clientX,
        y: e.clientY,
        color: colorRef.current,
      };
      setRipples((prev) => [...prev.slice(-4), nextRipple]);

      window.setTimeout(() => {
        setRipples((prev) => prev.filter((item) => item.id !== id));
      }, 430);
    };

    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [finePointer, enabled, downgraded]);

  if (!finePointer) return null;

  const isLight = theme === 'light';

  return (
    <div
      className="fixed inset-0 z-[92] pointer-events-none overflow-hidden"
      aria-hidden="true"
      data-testid="home-ripple-layer"
    >
      {ripples.map((r) => {
        const [rr, rg, rb] = hexToRgb(r.color);
        const rLum = relativeLuminance([rr, rg, rb]);
        const outerRgb =
          isLight && rLum > 0.82
            ? [Math.round(rr * 0.62), Math.round(rg * 0.72), Math.round(rb * 0.84)]
            : [rr, rg, rb];
        const outerBorder = `1.5px solid rgba(${outerRgb[0]}, ${outerRgb[1]}, ${outerRgb[2]}, ${
          isLight ? 0.64 : 0.68
        })`;
        const outerGlow = `inset 0 0 12px rgba(${outerRgb[0]}, ${outerRgb[1]}, ${outerRgb[2]}, ${
          isLight ? 0.22 : 0.20
        })`;
        const innerBorder = `1.25px solid rgba(${outerRgb[0]}, ${outerRgb[1]}, ${outerRgb[2]}, ${
          isLight ? 0.42 : 0.46
        })`;

        return (
          <div
            key={r.id}
            data-testid="home-water-ripple"
            data-ripple-color={r.color}
          >
            <span
              className="home-water-ripple-outer"
              style={{
                left: `${r.x}px`,
                top: `${r.y}px`,
                border: outerBorder,
                boxShadow: outerGlow,
              }}
            />
            <span
              className="home-water-ripple-inner"
              style={{
                left: `${r.x}px`,
                top: `${r.y}px`,
                border: innerBorder,
              }}
            />
          </div>
        );
      })}
    </div>
  );
}
