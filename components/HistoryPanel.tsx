'use client';

import { useState, useEffect } from 'react';
import { HistoryRecord, PLATFORMS, CONTENT_TYPES } from '@/lib/types';
import { getHistory, getFavorites, toggleFavorite, deleteHistory } from '@/lib/storage';

interface Props {
  onSelect: (record: HistoryRecord) => void;
  refreshKey: number;
}

export default function HistoryPanel({ onSelect, refreshKey }: Props) {
  const [records, setRecords] = useState<HistoryRecord[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    setRecords(getHistory());
    setFavorites(getFavorites());
  }, [refreshKey]);

  const filtered = showFavoritesOnly
    ? records.filter((r) => favorites.includes(r.id))
    : records;

  const handleToggleFavorite = (id: string) => {
    const updated = toggleFavorite(id);
    setFavorites(updated);
  };

  const handleDelete = (id: string) => {
    deleteHistory(id);
    setRecords(getHistory());
    setFavorites(getFavorites());
  };

  const getPlatformLabel = (val: string) =>
    PLATFORMS.find((p) => p.value === val)?.icon || '';

  const getContentTypeLabel = (val: string) =>
    CONTENT_TYPES.find((t) => t.value === val)?.label || '';

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        // 让开右下角的全局客服气泡。必须用 calc(6rem + safe-area) 而不是 bottom-24：
        // 客服气泡带 env(safe-area-inset-bottom)，在 iPhone 上会上移约 34px，
        // 固定 96px 会被它顶到，两个圆按钮重叠约 18px
        className="fixed right-6 w-14 h-14 bg-[var(--home-btn-primary-bg)] text-[var(--home-btn-primary-fg)] rounded-full flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 transition-all z-50 cursor-pointer"
        style={{ bottom: 'calc(6rem + env(safe-area-inset-bottom, 0px))' }}
        aria-label="打开历史记录"
        title="历史记录"
      >
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        {records.length > 0 && (
          <span
            className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full text-xs flex items-center justify-center font-bold shadow-sm"
            style={{ backgroundColor: 'var(--site-fav-heart)', color: '#ffffff' }}
          >
            {records.length > 99 ? '99+' : records.length}
          </span>
        )}
      </button>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0"
        style={{ backgroundColor: 'var(--home-modal-backdrop)' }}
        onClick={() => setIsOpen(false)}
      />
      <div
        className="relative w-full md:w-96 border-l z-10 flex flex-col animate-slide-in shadow-2xl"
        style={{
          backgroundColor: 'var(--home-modal-bg)',
          borderColor: 'var(--home-border-strong)',
          backdropFilter: 'blur(22px)',
          WebkitBackdropFilter: 'blur(22px)',
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between p-4 border-b safe-area-top"
          style={{ borderColor: 'var(--home-divider)' }}
        >
          <h2 className="text-lg font-bold text-[var(--home-text-primary)]">历史记录</h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
              className={`px-3 py-1 rounded-lg text-xs font-medium border transition-all cursor-pointer ${
                showFavoritesOnly
                  ? 'bg-[var(--home-tag-bg)] text-[var(--home-tag-ink)] border-[var(--home-accent)]'
                  : 'bg-[var(--home-chip-muted-bg)] text-[var(--home-text-secondary)] border-[var(--home-border-subtle)] hover:text-[var(--home-text-primary)]'
              }`}
            >
              {showFavoritesOnly ? '★ 收藏' : '☆ 全部'}
            </button>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-2 hover:bg-[var(--home-chip-muted-bg)] rounded-lg text-[var(--home-text-secondary)] hover:text-[var(--home-text-primary)] transition-colors cursor-pointer"
              aria-label="关闭历史记录"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {filtered.length === 0 ? (
            <div className="text-center text-[var(--home-text-secondary)] py-10 text-sm">
              {showFavoritesOnly ? '暂无收藏记录' : '暂无历史记录'}
            </div>
          ) : (
            filtered.map((record) => (
              <div
                key={record.id}
                className="bg-[var(--home-chip-muted-bg)] border border-[var(--home-border-subtle)] rounded-xl p-3 hover:border-[var(--home-accent)] transition-all cursor-pointer"
                onClick={() => {
                  onSelect(record);
                  setIsOpen(false);
                }}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <span>{getPlatformLabel(record.platform)}</span>
                    <span className="text-xs text-[var(--home-text-secondary)]">{getContentTypeLabel(record.contentType)}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleFavorite(record.id);
                      }}
                      className="p-1 hover:bg-[var(--home-input-bg)] rounded transition-colors cursor-pointer"
                      aria-label={favorites.includes(record.id) ? '取消收藏' : '收藏'}
                    >
                      <span
                        style={{
                          color: favorites.includes(record.id)
                            ? 'var(--site-fav-heart)'
                            : 'var(--home-text-secondary)',
                        }}
                      >
                        {favorites.includes(record.id) ? '★' : '☆'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(record.id);
                      }}
                      className="p-1 hover:bg-[var(--home-error-bg)] rounded text-[var(--home-text-secondary)] hover:text-[var(--home-error-ink)] transition-colors cursor-pointer"
                      aria-label="删除记录"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
                <p className="text-[var(--home-text-primary)] text-sm font-medium truncate">{record.topic}</p>
                <p className="text-[var(--home-text-secondary)] text-xs mt-1">
                  {new Date(record.createdAt).toLocaleString('zh-CN')}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
