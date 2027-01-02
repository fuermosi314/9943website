'use client';

import { ContentType, CONTENT_TYPES } from '@/lib/types';

interface Props {
  value: ContentType;
  onChange: (value: ContentType) => void;
}

export default function ContentTypeSelector({ value, onChange }: Props) {
  return (
    <div>
      <label className="block text-sm font-medium text-[var(--home-text-secondary)] mb-2">
        内容类型
      </label>
      <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
        {CONTENT_TYPES.map((t) => (
          <button
            type="button"
            key={t.value}
            onClick={() => onChange(t.value)}
            className={`flex flex-col items-center gap-1 py-3 px-2 rounded-xl border transition-all cursor-pointer ${
              value === t.value
                ? 'bg-[var(--home-tag-bg)] border-[var(--home-accent)] text-[var(--home-accent-ink)] shadow-sm'
                : 'bg-[var(--home-chip-muted-bg)] border-[var(--home-border-subtle)] text-[var(--home-text-secondary)] hover:text-[var(--home-text-primary)] hover:border-[var(--home-border-strong)]'
            }`}
          >
            <span className="text-2xl">{t.icon}</span>
            <span className="text-xs font-medium">{t.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
