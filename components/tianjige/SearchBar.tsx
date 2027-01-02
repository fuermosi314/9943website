'use client';

import { SearchResult } from './useTianjigeState';

interface SearchBarProps {
  searchQuery: string;
  searchResults: SearchResult[];
  onSearch: (q: string) => void;
  onSelect: (result: SearchResult) => void;
}

export default function SearchBar({ searchQuery, searchResults, onSearch, onSelect }: SearchBarProps) {
  const hasQuery = searchQuery.trim().length > 0;

  return (
    <div className="max-w-xs w-44 sm:w-64">
      <div
        className="relative site-focus-shell rounded-xl border backdrop-blur-md"
        style={{
          background: 'var(--home-glass-bg)',
          borderColor: 'var(--home-glass-border)',
        }}
      >
        <input
          type="text"
          placeholder="🔍 搜索物品..."
          value={searchQuery}
          onChange={e => onSearch(e.target.value)}
          className="site-focus-inner w-full bg-transparent text-[var(--home-text-primary)] px-3 py-2 pr-8 rounded-xl text-sm placeholder:text-[var(--home-text-secondary)]/80"
        />
        {hasQuery && (
          <button
            type="button"
            onClick={() => onSearch('')}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--home-text-secondary)] hover:text-[var(--home-text-primary)] text-sm transition-colors cursor-pointer"
            aria-label="清空搜索"
          >
            &times;
          </button>
        )}
      </div>

      {hasQuery && searchResults.length === 0 && (
        <div
          className="mt-1 border rounded-xl p-4 text-center shadow-xl backdrop-blur-xl"
          style={{ backgroundColor: 'var(--home-modal-bg)', borderColor: 'var(--home-border-strong)' }}
        >
          <p className="text-[var(--home-text-secondary)] text-sm">未找到匹配的物品</p>
        </div>
      )}

      {searchResults.length > 0 && (
        <div
          className="mt-1 border rounded-xl max-h-[min(240px,50vh)] overflow-y-auto shadow-xl backdrop-blur-xl"
          style={{ backgroundColor: 'var(--home-modal-bg)', borderColor: 'var(--home-border-strong)' }}
        >
          {searchResults.map((r, i) => (
            <button
              type="button"
              key={i}
              onClick={() => onSelect(r)}
              className="w-full px-4 py-3 text-left hover:bg-[var(--home-chip-muted-bg)] border-b last:border-0 transition-colors cursor-pointer"
              style={{ borderColor: 'var(--home-divider)' }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--home-text-primary)] text-sm font-medium truncate">{r.item.name}</span>
                <div className="flex items-center gap-2 shrink-0">
                  {r.item.category && <span className="text-[var(--home-text-secondary)] text-xs">{r.item.category}</span>}
                  <span className="text-[var(--home-accent-ink)] text-xs font-medium">×{r.item.quantity}</span>
                  {r.item.price > 0 && <span className="text-[var(--home-text-secondary)] text-xs">¥{r.item.price}</span>}
                </div>
              </div>
              <div className="text-[var(--home-text-secondary)] text-xs mt-0.5">{r.scene.emoji} {r.scene.name} › {r.furniture.name}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
