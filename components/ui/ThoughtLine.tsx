'use client';

import { useEffect, useRef } from 'react';
import { Sparkles } from 'lucide-react';

export interface ThoughtLineProps {
  label?: string;
  theme?: 'light' | 'dark';
}

export default function ThoughtLine({
  label = '正在思考…',
  theme = 'dark',
}: ThoughtLineProps) {
  const timerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const start = performance.now();
    const id = window.setInterval(() => {
      if (!timerRef.current) return;
      const ds = Math.floor((performance.now() - start) / 100);
      timerRef.current.textContent = `${(ds / 10).toFixed(1)}s`;
    }, 100);
    return () => window.clearInterval(id);
  }, []);

  const isLight = theme === 'light';

  return (
    <div
      className={`inline-flex items-center gap-2 px-3 py-2 rounded-2xl rounded-tl-sm border text-xs font-medium ${
        isLight
          ? 'bg-sky-50/85 border-sky-200/75 text-[#0f172a]'
          : 'bg-white/[0.07] border-white/10 text-white/85'
      }`}
      role="status"
      aria-live="polite"
    >
      <Sparkles
        className={`w-3.5 h-3.5 shrink-0 animate-pulse ${
          isLight ? 'text-[#0ea5e9]' : 'text-[#fb6400]'
        }`}
      />
      <span
        className={
          isLight
            ? 'sky-thought-shimmer'
            : 'opacity-85'
        }
      >
        {label}
      </span>
      <span
        ref={timerRef}
        className={`font-mono text-[11px] tabular-nums px-1.5 py-0.5 rounded-md ${
          isLight
            ? 'bg-sky-100 text-[#0284c7]'
            : 'bg-white/10 text-white/70'
        }`}
      >
        0.0s
      </span>
    </div>
  );
}
