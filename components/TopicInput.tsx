'use client';

interface Props {
  value: string;
  onChange: (value: string) => void;
}

export default function TopicInput({ value, onChange }: Props) {
  return (
    <div>
      <label className="block text-sm font-medium text-[var(--home-text-secondary)] mb-2">
        输入主题
      </label>
      <div className="site-focus-shell rounded-xl bg-[var(--home-input-bg)] border border-[var(--home-border-subtle)]">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="例：早起、减肥、副业、AI工具推荐…"
          className="site-focus-inner w-full px-4 py-3 bg-transparent rounded-xl text-[var(--home-text-primary)] placeholder:text-[var(--home-text-secondary)]/70 text-base sm:text-lg"
          maxLength={50}
        />
      </div>
      <p className="mt-1 text-xs text-[var(--home-text-secondary)] text-right">{value.length}/50</p>
    </div>
  );
}
