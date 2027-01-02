'use client';

import { useState } from 'react';
import { Hook } from '@/lib/types';

interface Props {
  hook: Hook;
  index: number;
}

function getScoreStyle(score: number): string {
  if (score >= 8) {
    return 'bg-[var(--home-tag-bg)] border-[var(--home-accent)] text-[var(--home-accent-ink)]';
  }
  if (score >= 6) {
    return 'bg-[var(--home-chip-muted-bg)] border-[var(--home-border-strong)] text-[var(--home-text-primary)]';
  }
  return 'bg-[var(--home-error-bg)] border-[var(--home-error-border)] text-[var(--home-error-ink)]';
}

export default function HookCard({ hook, index }: Props) {
  const [copied, setCopied] = useState(false);

  const copyText = () => {
    navigator.clipboard.writeText(hook.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div
      className="group relative glass-card rounded-2xl p-5 hover:border-[var(--home-accent)] transition-all duration-300 animate-fade-in"
      style={{ animationDelay: `${index * 80}ms` }}
    >
      {/* 序号 */}
      <div className="absolute -top-2 -left-2 w-7 h-7 bg-[var(--home-btn-primary-bg)] text-[var(--home-btn-primary-fg)] rounded-lg flex items-center justify-center text-xs font-bold shadow-sm">
        {index + 1}
      </div>

      {/* 风格标签和分数 */}
      <div className="flex items-center justify-between mb-3 pr-8">
        <span className="px-2.5 py-0.5 bg-[var(--home-tag-bg)] border border-[var(--home-tag-border)] rounded-full text-xs text-[var(--home-tag-ink)] font-medium">
          {hook.style}
        </span>
        <div className={`flex items-center gap-1 px-2.5 py-0.5 rounded-full border ${getScoreStyle(hook.score)}`}>
          <span className="text-xs opacity-80">点击欲</span>
          <span className="text-sm font-bold">{hook.score}</span>
        </div>
      </div>

      {/* Hook 文案 */}
      <p className="text-[var(--home-text-primary)] text-base leading-relaxed mb-3 font-medium">
        {hook.text}
      </p>

      {/* 推荐理由 */}
      <p className="text-[var(--home-text-secondary)] text-xs leading-relaxed">
        {hook.reason}
      </p>

      {/* 复制按钮 */}
      <button
        type="button"
        onClick={copyText}
        className="absolute top-3 right-3 sm:opacity-0 sm:group-hover:opacity-100 p-1.5 bg-[var(--home-chip-muted-bg)] border border-[var(--home-border-subtle)] hover:border-[var(--home-accent)] text-[var(--home-text-secondary)] hover:text-[var(--home-accent-ink)] rounded-lg transition-all cursor-pointer"
        title={copied ? '已复制' : '复制'}
        aria-label="复制文案"
      >
        {copied ? (
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        ) : (
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
        )}
      </button>
    </div>
  );
}
