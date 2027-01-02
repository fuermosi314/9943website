'use client';

import { useEffect, useRef, useState } from 'react';
import { DEFAULT_CURSOR_COLOR, type SiteTheme } from '@/lib/site-prefs';
import { useSiteTheme } from './SiteThemeProvider';

export { DEFAULT_CURSOR_COLOR };

interface RippleItem {
  id: number;
  x: number;
  y: number;
  color: string;
}

const RIPPLE_SKIP_SELECTOR =
  'input, textarea, select, canvas, .ReactCrop, .native-cursor, .site-native-cursor, [contenteditable="true"], [data-home-native-cursor="true"], [data-native-cursor="true"], [data-site-native-cursor="true"]';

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
 * 9943 全站净室原创 2 态圆润修长几何硬件光标套件（viewBox="0 0 24 24"）
 * - 常规箭头（default，26×26，热点 5, 3）：沿 67.5° 严格轴对称（±22.0°），修长苗条比例 1 : 1.43
 * - 文本竖杠（text，24×24，热点 12, 12）：纤细柔和现代书签感 I 字竖杠
 * - 全站透传一期定版指针与水波纹；input/textarea/select、.ReactCrop、canvas 及 .native-cursor 区域保留原生光标与零干扰交互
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

export interface SiteCursorSuite {
  defaultCursor: string;
  textCursor: string;
}

export function buildSiteCursorSuite(
  fillColor: string,
  theme: SiteTheme
): SiteCursorSuite {
  const rgb = hexToRgb(fillColor);
  const lum = relativeLuminance(rgb);
  const isLight = theme === 'light';
  const stroke = isLight
    ? lum < 0.1
      ? '#F8FAFC'
      : '#2C4356'
    : lum > 0.78
      ? '#162636'
      : '#E6F4FA';
  const shadow = isLight ? 'rgba(26,43,60,0.14)' : 'rgba(2,8,16,0.38)';
  const sw = CURSOR_OUTER_STROKE;

  const defaultSvg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${DEFAULT_CURSOR_SIZE}" height="${DEFAULT_CURSOR_SIZE}" viewBox="0 0 24 24" fill="none">`,
    `<g transform="translate(0.65 0.85)"><path d="${CLEAN_ROOM_CURSOR_SPEC.defaultPath}" fill="${shadow}" stroke="${shadow}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/></g>`,
    `<path d="${CLEAN_ROOM_CURSOR_SPEC.defaultPath}" fill="${stroke}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>`,
    `<path d="${CLEAN_ROOM_CURSOR_SPEC.defaultPath}" fill="${fillColor}"/>`,
    '</svg>',
  ].join('');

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
 * 全站原生 CSS 硬件光标套件 + 独立点击同心清泉水波纹（挂载于 app/layout.tsx）
 */
export default function SiteCursorAndRipple() {
  const { prefs, prefsHydrated } = useSiteTheme();
  const {
    theme,
    customCursorEnabled: enabled,
    cursorColor,
  } = prefs;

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

    if (!prefsHydrated || !finePointer || !enabled) {
      clearAll();
      return undefined;
    }

    const suite = buildSiteCursorSuite(cursorColor, theme);
    root.style.setProperty('--home-cursor-default', suite.defaultCursor);
    root.style.setProperty('--home-cursor-text', suite.textCursor);
    document.body.dataset.homeCustomCursor = 'true';
    document.body.dataset.homeCursorColor = cursorColor;

    return clearAll;
  }, [prefsHydrated, finePointer, enabled, cursorColor, theme]);

  useEffect(() => {
    if (!prefsHydrated || !finePointer || !enabled) return undefined;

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
  }, [prefsHydrated, finePointer, enabled]);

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
