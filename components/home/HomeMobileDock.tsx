'use client';

import { Check, Clock, Heart, Layers, MessageCircle } from 'lucide-react';

interface HomeMobileDockProps {
  activeCategory: string;
  searchActive: boolean;
  assistantOpen: boolean;
  favoritesCount: number;
  historyCount: number;
  sortingMode: boolean;
  onSelectCategory: (catId: 'all' | 'favorites' | 'history') => void;
  onToggleAssistant: () => void;
  onFinishSorting: () => void;
}

/**
 * 移动端（<1024px）底部固定 4 项悬浮玻璃 Dock
 * - 固定 4 项：[ 全部 | 收藏 | 历史 | AI 客服 ]，每项可点热区 >= 44×44px
 * - 收藏区进入长按拖拽或「编辑排序」态时，切换为醒目清爽的「完成」操作栏
 */
export default function HomeMobileDock({
  activeCategory,
  searchActive,
  assistantOpen,
  favoritesCount,
  historyCount,
  sortingMode,
  onSelectCategory,
  onToggleAssistant,
  onFinishSorting,
}: HomeMobileDockProps) {
  return (
    <div
      className="lg:hidden fixed inset-x-0 bottom-0 z-40 px-3 pt-1 pointer-events-none"
      style={{
        paddingBottom: 'max(0.625rem, env(safe-area-inset-bottom))',
      }}
      data-testid="home-mobile-dock"
    >
      {sortingMode ? (
        <div
          className="home-glass-surface pointer-events-auto mx-auto max-w-md flex items-center justify-between gap-3 px-4 py-2 rounded-[22px]"
          data-testid="home-mobile-dock-sortbar"
        >
          <span
            className="text-xs font-medium"
            style={{ color: 'var(--home-text-secondary)' }}
          >
            正在排序收藏工具
          </span>
          <button
            type="button"
            onClick={onFinishSorting}
            data-testid="home-mobile-dock-done"
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-5 rounded-full text-sm font-semibold cursor-pointer transition-opacity active:opacity-85 focus-visible:outline-none focus-visible:ring-2"
            style={{
              backgroundColor: 'var(--home-btn-primary-bg)',
              color: 'var(--home-btn-primary-fg)',
            }}
          >
            <Check className="w-4 h-4" strokeWidth={2.4} />
            <span>完成</span>
          </button>
        </div>
      ) : (
        <nav
          aria-label="底部快捷导航"
          className="home-glass-surface pointer-events-auto mx-auto max-w-md grid grid-cols-4 gap-1 p-1.5 rounded-[24px]"
        >
          <DockTab
            label="全部"
            active={!searchActive && !assistantOpen && activeCategory === 'all'}
            testId="home-dock-all"
            onClick={() => onSelectCategory('all')}
          >
            <Layers className="w-4 h-4" strokeWidth={1.9} />
          </DockTab>

          <DockTab
            label="收藏"
            badge={favoritesCount > 0 ? favoritesCount : undefined}
            active={!searchActive && !assistantOpen && activeCategory === 'favorites'}
            testId="home-dock-favorites"
            onClick={() => onSelectCategory('favorites')}
          >
            <Heart className="w-4 h-4" strokeWidth={1.9} />
          </DockTab>

          <DockTab
            label="历史"
            badge={historyCount > 0 ? historyCount : undefined}
            active={!searchActive && !assistantOpen && activeCategory === 'history'}
            testId="home-dock-history"
            onClick={() => onSelectCategory('history')}
          >
            <Clock className="w-4 h-4" strokeWidth={1.9} />
          </DockTab>

          <DockTab
            label="AI 客服"
            active={assistantOpen}
            testId="home-dock-assistant"
            onClick={onToggleAssistant}
          >
            <MessageCircle className="w-4 h-4" strokeWidth={1.9} />
          </DockTab>
        </nav>
      )}
    </div>
  );
}

function DockTab({
  label,
  badge,
  active,
  testId,
  onClick,
  children,
}: {
  label: string;
  badge?: number;
  active: boolean;
  testId: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      data-testid={testId}
      className="relative flex flex-col items-center justify-center gap-0.5 min-h-[48px] min-w-[44px] rounded-[18px] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2"
      style={{
        background: active ? 'var(--home-nav-active-bg)' : 'transparent',
        border: active
          ? '1px solid var(--home-nav-active-border)'
          : '1px solid transparent',
        color: active ? 'var(--home-accent-ink)' : 'var(--home-text-secondary)',
      }}
    >
      <span className="relative flex items-center justify-center">
        {children}
        {badge !== undefined && (
          <span
            className="absolute -top-1.5 -right-3 min-w-[16px] h-[16px] px-1 rounded-full text-[10px] font-mono font-semibold flex items-center justify-center leading-none"
            style={{
              backgroundColor: 'var(--home-tag-bg)',
              color: 'var(--home-tag-ink)',
            }}
          >
            {badge > 99 ? '99+' : badge}
          </span>
        )}
      </span>
      <span
        className="text-[11px] font-semibold leading-none"
        style={{
          color: active ? 'var(--home-text-primary)' : 'var(--home-text-secondary)',
        }}
      >
        {label}
      </span>
    </button>
  );
}
