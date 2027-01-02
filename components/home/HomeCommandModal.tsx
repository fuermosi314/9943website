'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Search, X } from 'lucide-react';
import { categories, type Tool } from '@/lib/tools';
import { getHomeToolLucideIcon } from './homeToolIcons';
import { getHomeToolMeta } from './homeToolMeta';
import { searchHomeTools } from './homeSearch';

interface HomeCommandModalProps {
  open: boolean;
  downgraded?: boolean;
  onClose: () => void;
  onSelectTool: (tool: Tool, opts?: { openInNewTab?: boolean }) => void;
  onApplySearchQuery: (q: string) => void;
}

export default function HomeCommandModal({
  open,
  downgraded = false,
  onClose,
  onSelectTool,
  onApplySearchQuery,
}: HomeCommandModalProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<Array<HTMLDivElement | null>>([]);
  const prefersReducedMotion = useReducedMotion();

  const results = useMemo(() => searchHomeTools(query).slice(0, 12), [query]);

  useEffect(() => {
    if (open) {
      setActiveIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (results.length === 0) return;
      const next = (activeIndex + 1) % results.length;
      setActiveIndex(next);
      itemRefs.current[next]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (results.length === 0) return;
      const next = (activeIndex - 1 + results.length) % results.length;
      setActiveIndex(next);
      itemRefs.current[next]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && results[activeIndex]) {
      e.preventDefault();
      onApplySearchQuery(query);
      onSelectTool(results[activeIndex]);
      onClose();
    }
  };

  const getCategoryName = (catId: string) =>
    categories.find((c) => c.id === catId)?.name ?? catId;

  const useStaticFade = downgraded || !!prefersReducedMotion;
  const pillTransition = useStaticFade
    ? { duration: 0.15, ease: 'easeOut' as const }
    : { type: 'spring' as const, stiffness: 520, damping: 38, mass: 0.6 };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="快捷工具检索"
          data-testid="home-command-modal"
          className="fixed inset-0 z-50 flex items-start justify-center pt-[13vh] px-4 backdrop-blur-md"
          style={{ backgroundColor: 'var(--home-modal-backdrop)' }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={handleKeyDown}
            className="w-full max-w-xl rounded-[24px] overflow-hidden backdrop-blur-2xl"
            style={{
              background: 'var(--home-modal-bg)',
              border: '1px solid var(--home-glass-border)',
              boxShadow: 'var(--home-card-shadow-hover)',
            }}
          >
            {/* Search Input Header */}
            <div
              className="p-3 border-b"
              style={{ borderColor: 'var(--home-divider)' }}
            >
              <div
                className="home-focus-shell flex items-center gap-3 px-3.5 py-2.5 rounded-2xl"
                data-testid="home-command-input-shell"
                style={{
                  backgroundColor: 'var(--home-input-bg)',
                  border: '1px solid var(--home-border-subtle)',
                }}
              >
                <Search
                  className="w-5 h-5 shrink-0"
                  style={{ color: 'var(--home-accent-ink)' }}
                />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="搜索工具名称、用途或关键词（支持拼音/缩写）..."
                  data-testid="home-command-input"
                  className="home-focus-inner flex-1 min-w-0 bg-transparent text-sm sm:text-base"
                  style={{ color: 'var(--home-text-primary)' }}
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="清空"
                    className="p-1.5 rounded-full transition-colors cursor-pointer"
                    style={{ color: 'var(--home-text-secondary)' }}
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="px-2 py-1 rounded-lg text-[11px] font-mono cursor-pointer shrink-0"
                  style={{
                    color: 'var(--home-text-primary)',
                    backgroundColor: 'var(--home-chip-muted-bg)',
                  }}
                >
                  ESC
                </button>
              </div>
            </div>

            {/* Results */}
            <div
              className="max-h-[50vh] overflow-y-auto p-2.5 space-y-1"
              data-testid="home-command-results"
            >
              {results.length === 0 ? (
                <div
                  className="py-10 text-center text-sm"
                  style={{ color: 'var(--home-text-secondary)' }}
                >
                  未找到「{query}」相关工具
                </div>
              ) : (
                results.map((tool, index) => {
                  const Icon = getHomeToolLucideIcon(tool);
                  const meta = getHomeToolMeta(tool);
                  const active = index === activeIndex;
                  return (
                    <div
                      key={tool.id}
                      ref={(el) => {
                        itemRefs.current[index] = el;
                      }}
                      role="option"
                      aria-selected={active}
                      data-testid={`home-command-item-${index}`}
                      data-active={active ? 'true' : 'false'}
                      data-home-cursor="pointer"
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => {
                        onApplySearchQuery(query);
                        onSelectTool(tool);
                        onClose();
                      }}
                      className="relative flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl cursor-pointer"
                    >
                      {active && (
                        <motion.span
                          layoutId={useStaticFade ? undefined : 'home-command-active-pill'}
                          initial={useStaticFade ? { opacity: 0 } : false}
                          animate={{ opacity: 1 }}
                          transition={pillTransition}
                          data-testid="home-command-active-pill"
                          aria-hidden="true"
                          className="absolute inset-0 rounded-2xl pointer-events-none"
                          style={{
                            background: 'var(--home-nav-active-bg)',
                            border: '1px solid var(--home-nav-active-border)',
                            boxShadow: 'var(--home-nav-active-shadow)',
                          }}
                        >
                          <span
                            className="absolute left-[4px] top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-full"
                            style={{
                              backgroundColor: 'var(--home-pillar)',
                              boxShadow: '0 0 8px var(--home-pillar-glow)',
                            }}
                          />
                        </motion.span>
                      )}

                      <div className="relative z-10 flex items-center gap-3 min-w-0 pl-1">
                        <div
                          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-all duration-150 ease-out"
                          style={{
                            background: active ? 'var(--home-tag-bg)' : 'var(--home-icon-bg)',
                            border: active
                              ? '1px solid var(--home-nav-active-border)'
                              : '1px solid var(--home-icon-border)',
                          }}
                        >
                          <Icon
                            className="w-4 h-4 transition-transform duration-150 ease-out"
                            style={{
                              color: 'var(--home-accent-ink)',
                              transform: active ? 'scale(1.06)' : 'scale(1)',
                            }}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className="text-sm font-semibold truncate transition-opacity duration-150 ease-out"
                              style={{
                                color: 'var(--home-text-primary)',
                                opacity: active ? 1 : 0.88,
                              }}
                            >
                              {tool.name}
                            </span>
                            <span
                              className="text-[11px] px-1.5 py-0.5 rounded-md shrink-0 font-medium transition-colors duration-150 ease-out"
                              style={{
                                backgroundColor: 'var(--home-tag-bg)',
                                color: 'var(--home-tag-ink)',
                              }}
                            >
                              {getCategoryName(tool.category)}
                            </span>
                          </div>
                          <p
                            className="text-xs truncate transition-opacity duration-150 ease-out"
                            style={{
                              color: 'var(--home-text-secondary)',
                              opacity: active ? 1 : 0.8,
                            }}
                          >
                            {meta.shortDesc}
                          </p>
                        </div>
                      </div>

                      <a
                        href={tool.path}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectTool(tool, { openInNewTab: true });
                        }}
                        className="relative z-10 p-1.5 rounded-lg shrink-0 transition-all duration-150 ease-out"
                        style={{
                          color: 'var(--home-accent-ink)',
                          opacity: active ? 1 : 0.55,
                          transform: active ? 'translateX(2px)' : 'translateX(0)',
                        }}
                        title="新标签打开"
                      >
                        <ArrowUpRight className="w-4 h-4" />
                      </a>
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
