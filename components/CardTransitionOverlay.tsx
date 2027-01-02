'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';

export interface CardExpandOriginRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface CardExpandRequest {
  rect: CardExpandOriginRect;
  title: string;
  targetUrl: string;
  toolId?: string;
}

export interface BackFadeRequest {
  targetUrl: string;
}

export const CARD_EXPAND_EVENT = '9943-card-expand-transition';
export const BACK_FADE_EVENT = '9943-back-fade-transition';

export function dispatchCardExpand(req: CardExpandRequest): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<CardExpandRequest>(CARD_EXPAND_EVENT, { detail: req }));
}

export function dispatchBackFade(req: BackFadeRequest): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<BackFadeRequest>(BACK_FADE_EVENT, { detail: req }));
}

function extractPathname(url: string): string {
  try {
    const parsed = new URL(url, 'http://localhost');
    return parsed.pathname;
  } catch {
    return url.split('?')[0].split('#')[0] || '/';
  }
}

interface ActiveExpandState {
  mode: 'expand';
  phase: 'init' | 'expanding' | 'fading';
  rect: CardExpandOriginRect;
  title: string;
  targetPathname: string;
  startedAt: number;
}

interface ActiveBackState {
  mode: 'back-fade';
  phase: 'init' | 'veiling' | 'fading';
  targetPathname: string;
  startedAt: number;
}

type TransitionState = ActiveExpandState | ActiveBackState | null;

const EXPAND_DURATION_MS = 310;
const EXPAND_PUSH_DELAY_MS = 135;
const EXPAND_FADE_OUT_MS = 180;
const EXPAND_FAILSAFE_MS = 1500;

const BACK_VEIL_MS = 160;
const BACK_PUSH_DELAY_MS = 85;
const BACK_FADE_OUT_MS = 160;
const BACK_FAILSAFE_MS = 950;

export default function CardTransitionOverlay() {
  const router = useRouter();
  const pathname = usePathname();
  const [state, setState] = useState<TransitionState>(null);

  const stateRef = useRef<TransitionState>(null);
  stateRef.current = state;

  const pushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fadeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const failsafeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const raf1Ref = useRef<number | null>(null);
  const raf2Ref = useRef<number | null>(null);

  const clearAllTimers = () => {
    if (pushTimerRef.current) {
      clearTimeout(pushTimerRef.current);
      pushTimerRef.current = null;
    }
    if (fadeTimerRef.current) {
      clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
    if (clearTimerRef.current) {
      clearTimeout(clearTimerRef.current);
      clearTimerRef.current = null;
    }
    if (failsafeTimerRef.current) {
      clearTimeout(failsafeTimerRef.current);
      failsafeTimerRef.current = null;
    }
    if (raf1Ref.current !== null) {
      cancelAnimationFrame(raf1Ref.current);
      raf1Ref.current = null;
    }
    if (raf2Ref.current !== null) {
      cancelAnimationFrame(raf2Ref.current);
      raf2Ref.current = null;
    }
  };

  const beginFadeOut = (durationMs: number) => {
    if (!stateRef.current || stateRef.current.phase === 'fading') return;
    setState((prev) => (prev ? { ...prev, phase: 'fading' } : null));
    if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
    clearTimerRef.current = setTimeout(() => {
      clearTimerRef.current = null;
      setState(null);
    }, durationMs + 30);
  };

  // Listen for imperative card-expand & back-fade requests
  useEffect(() => {
    const onCardExpand = (e: Event) => {
      const detail = (e as CustomEvent<CardExpandRequest>).detail;
      if (!detail) return;
      clearAllTimers();

      const targetPathname = extractPathname(detail.targetUrl);
      const startedAt = performance.now();

      setState({
        mode: 'expand',
        phase: 'init',
        rect: detail.rect,
        title: detail.title,
        targetPathname,
        startedAt,
      });

      // Double-rAF guarantees browser paints exact initial card rect before transitioning to fullscreen
      raf1Ref.current = requestAnimationFrame(() => {
        raf1Ref.current = null;
        raf2Ref.current = requestAnimationFrame(() => {
          raf2Ref.current = null;
          setState((prev) =>
            prev && prev.mode === 'expand' ? { ...prev, phase: 'expanding' } : prev
          );
        });
      });

      pushTimerRef.current = setTimeout(() => {
        pushTimerRef.current = null;
        router.push(detail.targetUrl);
      }, EXPAND_PUSH_DELAY_MS);

      // Hard failsafe: never leave a stuck overlay on slow network or aborted navigation
      failsafeTimerRef.current = setTimeout(() => {
        failsafeTimerRef.current = null;
        beginFadeOut(EXPAND_FADE_OUT_MS);
      }, EXPAND_FAILSAFE_MS);
    };

    const onBackFade = (e: Event) => {
      const detail = (e as CustomEvent<BackFadeRequest>).detail;
      if (!detail) return;
      clearAllTimers();

      const targetPathname = extractPathname(detail.targetUrl);
      const startedAt = performance.now();

      setState({
        mode: 'back-fade',
        phase: 'init',
        targetPathname,
        startedAt,
      });

      raf1Ref.current = requestAnimationFrame(() => {
        raf1Ref.current = null;
        setState((prev) =>
          prev && prev.mode === 'back-fade' ? { ...prev, phase: 'veiling' } : prev
        );
      });

      pushTimerRef.current = setTimeout(() => {
        pushTimerRef.current = null;
        router.push(detail.targetUrl);
      }, BACK_PUSH_DELAY_MS);

      failsafeTimerRef.current = setTimeout(() => {
        failsafeTimerRef.current = null;
        beginFadeOut(BACK_FADE_OUT_MS);
      }, BACK_FAILSAFE_MS);
    };

    const resetImmediately = () => {
      clearAllTimers();
      setState(null);
    };

    const onVisibility = () => {
      if (document.hidden) resetImmediately();
    };

    window.addEventListener(CARD_EXPAND_EVENT, onCardExpand);
    window.addEventListener(BACK_FADE_EVENT, onBackFade);
    window.addEventListener('pageshow', resetImmediately);
    window.addEventListener('popstate', resetImmediately);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      clearAllTimers();
      window.removeEventListener(CARD_EXPAND_EVENT, onCardExpand);
      window.removeEventListener(BACK_FADE_EVENT, onBackFade);
      window.removeEventListener('pageshow', resetImmediately);
      window.removeEventListener('popstate', resetImmediately);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [router]);

  // Fade out gracefully once target route mounts (respecting minimum animation flight time)
  useEffect(() => {
    const current = stateRef.current;
    if (!current || current.phase === 'fading') return;
    if (pathname !== current.targetPathname) return;

    const elapsed = performance.now() - current.startedAt;
    if (current.mode === 'expand') {
      const remaining = Math.max(0, EXPAND_DURATION_MS - elapsed);
      if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = setTimeout(() => {
        fadeTimerRef.current = null;
        beginFadeOut(EXPAND_FADE_OUT_MS);
      }, remaining);
    } else {
      const remaining = Math.max(0, BACK_VEIL_MS - elapsed);
      if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = setTimeout(() => {
        fadeTimerRef.current = null;
        beginFadeOut(BACK_FADE_OUT_MS);
      }, remaining);
    }
  }, [pathname]);

  if (!state) return null;

  if (state.mode === 'back-fade') {
    const visible = state.phase === 'veiling';
    return (
      <div
        aria-hidden="true"
        data-testid="card-transition-overlay"
        data-transition-mode="back-fade"
        data-transition-phase={state.phase}
        className="fixed inset-0 z-[120] pointer-events-none"
        style={{
          background: 'var(--home-bg)',
          opacity: visible ? 0.72 : 0,
          transition: `opacity ${visible ? BACK_VEIL_MS : BACK_FADE_OUT_MS}ms ease-out`,
        }}
      />
    );
  }

  const isExpanded = state.phase === 'expanding' || state.phase === 'fading';
  const isFading = state.phase === 'fading';

  return (
    <div
      aria-hidden="true"
      data-testid="card-transition-overlay"
      data-transition-mode="expand"
      data-transition-phase={state.phase}
      className="fixed inset-0 z-[120] pointer-events-none overflow-hidden"
    >
      {/* Subtle backdrop scrim while card expands */}
      <div
        className="absolute inset-0"
        style={{
          background: 'var(--home-bg)',
          opacity: isFading ? 0 : isExpanded ? 0.62 : 0,
          transition: isFading
            ? `opacity ${EXPAND_FADE_OUT_MS}ms ease-out`
            : `opacity ${EXPAND_DURATION_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`,
        }}
      />

      {/* FLIP frosted-glass expanding card surface */}
      <div
        data-testid="card-transition-surface"
        className="fixed flex flex-col items-center justify-center overflow-hidden"
        style={{
          left: isExpanded ? 0 : state.rect.left,
          top: isExpanded ? 0 : state.rect.top,
          width: isExpanded ? '100vw' : state.rect.width,
          height: isExpanded ? '100vh' : state.rect.height,
          borderRadius: isExpanded ? 0 : 20,
          background: 'var(--home-bg)',
          border: isExpanded ? '1px solid transparent' : '1px solid var(--home-glass-border)',
          boxShadow: isExpanded ? 'none' : 'var(--home-card-shadow-hover)',
          backdropFilter: 'blur(24px) saturate(155%)',
          WebkitBackdropFilter: 'blur(24px) saturate(155%)',
          opacity: isFading ? 0 : 1,
          transition: isFading
            ? `opacity ${EXPAND_FADE_OUT_MS}ms ease-out`
            : `left ${EXPAND_DURATION_MS}ms cubic-bezier(0.22, 1, 0.36, 1), top ${EXPAND_DURATION_MS}ms cubic-bezier(0.22, 1, 0.36, 1), width ${EXPAND_DURATION_MS}ms cubic-bezier(0.22, 1, 0.36, 1), height ${EXPAND_DURATION_MS}ms cubic-bezier(0.22, 1, 0.36, 1), border-radius ${EXPAND_DURATION_MS}ms cubic-bezier(0.22, 1, 0.36, 1), opacity ${EXPAND_FADE_OUT_MS}ms ease-out`,
        }}
      >
        {/* Soft dual-theme light mist sheen inside expanding surface */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse at 25% 15%, var(--home-tag-bg) 0%, transparent 62%)',
            opacity: isExpanded ? 0.9 : 0.45,
            transition: `opacity ${EXPAND_DURATION_MS}ms ease-out`,
          }}
        />
        <span
          className="relative z-10 px-6 text-center font-semibold tracking-tight truncate max-w-[80vw]"
          style={{
            color: 'var(--home-text-primary)',
            fontSize: isExpanded ? '1.25rem' : '0.95rem',
            opacity: isFading ? 0 : isExpanded ? 0.85 : 0.7,
            transition: `font-size ${EXPAND_DURATION_MS}ms cubic-bezier(0.22, 1, 0.36, 1), opacity ${EXPAND_FADE_OUT_MS}ms ease-out`,
          }}
        >
          {state.title}
        </span>
      </div>
    </div>
  );
}
