'use client';

import { useState, useMemo, useRef } from 'react';
import { Furniture, Item } from '@/lib/tianjige-db';
import { FURNITURE_DEFAULTS } from './FurnitureRenderer';

interface ItemPanelProps {
  show: boolean;
  selectedFurniture: Furniture | null;
  onClose: () => void;
  onOpenItemEditor: (item: Item | null) => void;
  onDeleteItems: (itemIds: string[]) => void;
  onDeleteConfirm: (count: number) => Promise<boolean>;
  onEditFurniture: (furniture: Furniture) => void;
  onMoveFurniture: (furniture: Furniture) => void;
  onDeleteFurniture: (furniture: Furniture) => void;
}

type SortBy = 'name' | 'price' | 'date' | 'quantity';

const SORT_OPTIONS: { key: SortBy; label: string }[] = [
  { key: 'name', label: '名称' },
  { key: 'price', label: '价格' },
  { key: 'quantity', label: '数量' },
  { key: 'date', label: '日期' },
];

export default function ItemPanel({ show, selectedFurniture, onClose, onOpenItemEditor, onDeleteItems, onDeleteConfirm, onEditFurniture, onMoveFurniture, onDeleteFurniture }: ItemPanelProps) {
  const [sortBy, setSortBy] = useState<SortBy>('name');
  const [selectMode, setSelectMode] = useState(false);
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pointerMoved = useRef(false);

  const sortedItems = useMemo(() => {
    if (!selectedFurniture) return [];
    const items = [...selectedFurniture.items];
    switch (sortBy) {
      case 'name':
        return items.sort((a, b) => a.name.localeCompare(b.name, 'zh'));
      case 'price':
        return items.sort((a, b) => b.price - a.price);
      case 'quantity':
        return items.sort((a, b) => b.quantity - a.quantity);
      case 'date':
        return items.sort((a, b) => b.createdAt - a.createdAt);
      default:
        return items;
    }
  }, [selectedFurniture, sortBy]);

  if (!show || !selectedFurniture) return null;

  const toggleSelect = (id: string) => {
    setSelectedItems(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    if (selectedItems.size === sortedItems.length) {
      setSelectedItems(new Set());
    } else {
      setSelectedItems(new Set(sortedItems.map(i => i.id)));
    }
  };

  const deleteSelected = async () => {
    if (selectedItems.size === 0) return;
    if (!await onDeleteConfirm(selectedItems.size)) return;
    onDeleteItems(Array.from(selectedItems));
    setSelectedItems(new Set());
    setSelectMode(false);
  };

  const handleExportCSV = () => {
    if (!selectedFurniture) return;
    const headers = ['名称', '分类', '数量', '价格', '存放日期', '购买日期', '备注'];
    const rows = selectedFurniture.items.map(item => [
      item.name, item.category, String(item.quantity), String(item.price), item.storageDate, item.purchaseDate || '', item.note,
    ]);
    const csv = [headers, ...rows]
      .map(row => row.map(cell => `"${cell.replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedFurniture.name}-物品清单.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleItemPointerDown = (e: React.PointerEvent, itemId: string) => {
    pointerMoved.current = false;
    longPressTimer.current = setTimeout(() => {
      if (!pointerMoved.current) {
        setSelectMode(true);
        setSelectedItems(new Set([itemId]));
      }
      longPressTimer.current = null;
    }, 500);
  };

  const handleItemPointerMove = () => {
    pointerMoved.current = true;
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  const handleItemPointerUp = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  return (
    <div
      className="fixed z-[60] backdrop-blur-xl flex flex-col animate-slide-in-right bottom-0 left-0 right-0 max-h-[70vh] h-auto border-t rounded-t-2xl sm:top-16 sm:right-0 sm:left-auto sm:bottom-auto sm:w-80 sm:max-w-[85vw] sm:h-[calc(100vh-4rem)] sm:border-l sm:border-t-0 sm:rounded-none shadow-2xl"
      style={{ backgroundColor: 'var(--home-modal-bg)', borderColor: 'var(--home-border-strong)' }}
    >
      <div
        className="p-4 border-b flex items-center justify-between"
        style={{ borderColor: 'var(--home-divider)' }}
      >
        <h2 className="text-[var(--home-text-primary)] font-bold truncate">
          {FURNITURE_DEFAULTS[selectedFurniture.type].emoji} {selectedFurniture.name}
        </h2>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onEditFurniture(selectedFurniture)}
            className="w-9 h-9 flex items-center justify-center rounded-full bg-[var(--home-chip-muted-bg)] hover:border-[var(--home-accent)] border border-[var(--home-border-subtle)] text-[var(--home-text-primary)] text-sm transition-colors cursor-pointer"
            title="编辑家具"
          >
            ✏️
          </button>
          <button
            type="button"
            onClick={() => { onMoveFurniture(selectedFurniture); onClose(); }}
            className="w-9 h-9 flex items-center justify-center rounded-full bg-[var(--home-chip-muted-bg)] hover:border-[var(--home-accent)] border border-[var(--home-border-subtle)] text-[var(--home-text-primary)] text-sm transition-colors cursor-pointer"
            title="移动家具"
          >
            ↕️
          </button>
          <button
            type="button"
            onClick={() => onDeleteFurniture(selectedFurniture)}
            className="w-9 h-9 flex items-center justify-center rounded-full bg-[var(--home-chip-muted-bg)] hover:bg-[var(--home-error-bg)] border border-[var(--home-border-subtle)] text-[var(--home-text-primary)] hover:text-[var(--home-error-ink)] text-sm transition-colors cursor-pointer"
            title="删除家具"
          >
            🗑️
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center rounded-full bg-[var(--home-chip-muted-bg)] border border-[var(--home-border-subtle)] text-[var(--home-text-secondary)] hover:text-[var(--home-text-primary)] text-lg transition-colors cursor-pointer"
            aria-label="关闭物品面板"
          >
            &times;
          </button>
        </div>
      </div>

      {/* Toolbar: sort + batch actions */}
      <div className="px-4 py-2.5 border-b space-y-2" style={{ borderColor: 'var(--home-divider)' }}>
        <div className="flex gap-1">
          {SORT_OPTIONS.map(opt => (
            <button
              type="button"
              key={opt.key}
              onClick={() => setSortBy(opt.key)}
              className={`px-3 py-1.5 text-xs rounded-lg transition-colors cursor-pointer ${
                sortBy === opt.key
                  ? 'bg-[var(--home-btn-primary-bg)] text-[var(--home-btn-primary-fg)] font-medium'
                  : 'text-[var(--home-text-secondary)] hover:text-[var(--home-text-primary)] hover:bg-[var(--home-chip-muted-bg)]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        {sortedItems.length > 0 && (
          <div className="flex gap-2">
            {selectMode ? (
              <>
                <button
                  type="button"
                  onClick={selectAll}
                  className="px-2 py-1 text-xs text-[var(--home-text-primary)] hover:bg-[var(--home-chip-muted-bg)] rounded cursor-pointer"
                >
                  {selectedItems.size === sortedItems.length ? '取消全选' : '全选'}
                </button>
                <button
                  type="button"
                  onClick={deleteSelected}
                  disabled={selectedItems.size === 0}
                  className="px-2 py-1 text-xs text-[var(--home-error-ink)] hover:bg-[var(--home-error-bg)] rounded disabled:opacity-35 cursor-pointer"
                >
                  删除选中 ({selectedItems.size})
                </button>
                <button
                  type="button"
                  onClick={() => { setSelectMode(false); setSelectedItems(new Set()); }}
                  className="px-2 py-1 text-xs text-[var(--home-text-secondary)] hover:text-[var(--home-text-primary)] hover:bg-[var(--home-chip-muted-bg)] rounded ml-auto cursor-pointer"
                >
                  取消
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setSelectMode(true)}
                  className="px-2 py-1 text-xs text-[var(--home-text-secondary)] hover:text-[var(--home-text-primary)] hover:bg-[var(--home-chip-muted-bg)] rounded cursor-pointer"
                >
                  选择
                </button>
                <button
                  type="button"
                  onClick={handleExportCSV}
                  className="px-2 py-1 text-xs text-[var(--home-text-secondary)] hover:text-[var(--home-text-primary)] hover:bg-[var(--home-chip-muted-bg)] rounded cursor-pointer"
                >
                  导出CSV
                </button>
              </>
            )}
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {sortedItems.length === 0 ? (
          <p className="text-[var(--home-text-secondary)] text-sm text-center py-8">还没有物品，点击下方添加</p>
        ) : (
          sortedItems.map(item => (
            <div
              key={item.id}
              className={`glass-card p-3 rounded-xl cursor-pointer transition-all ${
                selectMode && selectedItems.has(item.id)
                  ? 'border-[var(--home-accent)] bg-[var(--home-tag-bg)]'
                  : 'hover:border-[var(--home-accent)]'
              }`}
              onClick={() => selectMode ? toggleSelect(item.id) : onOpenItemEditor(item)}
              onPointerDown={(e) => handleItemPointerDown(e, item.id)}
              onPointerMove={handleItemPointerMove}
              onPointerUp={handleItemPointerUp}
              onPointerLeave={handleItemPointerUp}
            >
              <div className="flex items-center gap-2">
                {selectMode && (
                  <input
                    type="checkbox"
                    checked={selectedItems.has(item.id)}
                    onChange={() => toggleSelect(item.id)}
                    style={{ accentColor: 'var(--home-accent)' }}
                    className="flex-shrink-0"
                  />
                )}
                {item.photos.length > 0 && (
                  <img src={item.photos[0].thumbnail} alt="" className="w-10 h-10 rounded-lg object-cover flex-shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start gap-2">
                    <div className="min-w-0">
                      <span className="text-[var(--home-text-primary)] font-medium">{item.name}</span>
                      <span className="text-[var(--home-text-secondary)] text-sm ml-2">x{item.quantity}</span>
                    </div>
                    {item.price > 0 && <span className="text-[var(--home-accent-ink)] font-medium text-sm shrink-0">¥{item.price}</span>}
                  </div>
                  {item.category && <span className="text-[var(--home-text-secondary)] text-xs">{item.category}</span>}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
      <div className="p-4 border-t" style={{ borderColor: 'var(--home-divider)' }}>
        <button
          type="button"
          onClick={() => onOpenItemEditor(null)}
          className="w-full py-2.5 bg-[var(--home-btn-primary-bg)] text-[var(--home-btn-primary-fg)] hover:opacity-90 rounded-xl font-medium transition-opacity cursor-pointer"
        >
          + 添加物品
        </button>
      </div>
    </div>
  );
}
