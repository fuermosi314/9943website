'use client';

import { Platform, PLATFORMS } from '@/lib/types';

interface Props {
  value: Platform;
  onChange: (value: Platform) => void;
}

export default function PlatformSelector({ value, onChange }: Props) {
  return (
    <div>
      <label className="block text-sm font-medium text-[var(--home-text-secondary)] mb-2">
        选择平台
      </label>
      <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
        {PLATFORMS.map((p) => (
          <button
            type="button"
            key={p.value}
            onClick={() => onChange(p.value)}
            className={`flex flex-col items-center gap-1 py-3 px-2 rounded-xl border transition-all cursor-pointer ${
              value === p.value
                ? 'bg-[var(--home-tag-bg)] border-[var(--home-accent)] text-[var(--home-accent-ink)] shadow-sm'
                : 'bg-[var(--home-chip-muted-bg)] border-[var(--home-border-subtle)] text-[var(--home-text-secondary)] hover:text-[var(--home-text-primary)] hover:border-[var(--home-border-strong)]'
            }`}
          >
            <span className="text-2xl">{p.icon}</span>
            <span className="text-xs font-medium">{p.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
