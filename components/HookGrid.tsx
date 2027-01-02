'use client';

import { Hook } from '@/lib/types';
import HookCard from './HookCard';

interface Props {
  hooks: Hook[];
  loading: boolean;
}

export default function HookGrid({ hooks, loading }: Props) {
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="relative w-16 h-16">
          <div className="absolute inset-0 rounded-full border-2 border-[var(--home-border-subtle)]" />
          <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-[var(--home-accent)] animate-spin" />
          <div
            className="absolute inset-2 rounded-full border-2 border-transparent border-t-[var(--home-accent-ink)] animate-spin"
            style={{ animationDirection: 'reverse', animationDuration: '0.8s' }}
          />
        </div>
        <p className="mt-4 text-[var(--home-text-secondary)] text-sm">AI 正在生成爆款 hook…</p>
      </div>
    );
  }

  if (hooks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-[var(--home-text-secondary)]">
        <svg className="w-16 h-16 mb-4 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.2} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
        <p className="text-sm">输入主题，立即生成 10 个爆款开头</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {hooks.map((hook, i) => (
        <HookCard key={i} hook={hook} index={i} />
      ))}
    </div>
  );
}
