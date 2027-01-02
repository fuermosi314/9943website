'use client';

import { Furniture } from '@/lib/tianjige-db';
import { FURNITURE_DEFAULTS } from './FurnitureRenderer';

interface EditForm {
  name: string;
  color: string;
  x: number;
  z: number;
  rotation: number;
  scale: number;
}

interface FurnitureEditorProps {
  show: boolean;
  editingFurniture: Furniture | null;
  editForm: EditForm;
  onClose: () => void;
  onSave: () => void;
  onDelete: () => void;
  onMove: () => void;
  setEditForm: (fn: (prev: EditForm) => EditForm) => void;
}

export default function FurnitureEditor({
  show, editingFurniture, editForm, onClose, onSave, onDelete, onMove, setEditForm,
}: FurnitureEditorProps) {
  if (!show || !editingFurniture) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center backdrop-blur-sm sm:p-4"
      style={{ backgroundColor: 'var(--home-modal-backdrop)' }}
    >
      <div
        className="rounded-t-2xl sm:rounded-2xl w-full sm:max-w-md border shadow-2xl max-h-[90vh] overflow-y-auto"
        style={{ backgroundColor: 'var(--home-modal-bg)', borderColor: 'var(--home-border-strong)' }}
      >
        <div
          className="p-5 border-b flex items-center justify-between"
          style={{ borderColor: 'var(--home-divider)' }}
        >
          <h3 className="text-[var(--home-text-primary)] text-lg font-bold">编辑家具</h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center bg-[var(--home-chip-muted-bg)] text-[var(--home-text-secondary)] hover:text-[var(--home-text-primary)] text-xl cursor-pointer"
            aria-label="关闭编辑家具"
          >
            &times;
          </button>
        </div>
        <div className="p-5 space-y-4">
          {/* Name */}
          <div>
            <label className="text-[var(--home-text-secondary)] text-sm mb-1 block font-medium">名称</label>
            <div className="site-focus-shell rounded-xl bg-[var(--home-input-bg)] border border-[var(--home-border-subtle)]">
              <input
                type="text"
                value={editForm.name}
                onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))}
                className="site-focus-inner w-full bg-transparent rounded-xl px-3 py-2 text-[var(--home-text-primary)] text-base sm:text-sm"
              />
            </div>
          </div>
          {/* Color */}
          <div>
            <label className="text-[var(--home-text-secondary)] text-sm mb-1 block font-medium">颜色</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={editForm.color || FURNITURE_DEFAULTS[editingFurniture.type].color}
                onChange={e => setEditForm(f => ({ ...f, color: e.target.value }))}
                className="w-10 h-10 rounded-lg cursor-pointer bg-transparent border border-[var(--home-border-subtle)]"
              />
              <span className="text-[var(--home-text-secondary)] text-sm">{editForm.color || '默认'}</span>
              <button
                type="button"
                onClick={() => setEditForm(f => ({ ...f, color: '' }))}
                className="ml-auto px-3 py-1.5 text-xs text-[var(--home-text-primary)] bg-[var(--home-chip-muted-bg)] hover:border-[var(--home-accent)] rounded-lg border border-[var(--home-border-subtle)] transition-colors cursor-pointer"
              >
                恢复默认
              </button>
            </div>
          </div>
          {/* Position */}
          <div>
            <label className="text-[var(--home-text-secondary)] text-sm mb-1 block font-medium">位置</label>
            <p className="text-[var(--home-text-secondary)] text-xs mb-2">在物品面板点击移动按钮，或点击下方按钮</p>
            <button
              type="button"
              onClick={onMove}
              className="w-full py-2 bg-[var(--home-chip-muted-bg)] hover:border-[var(--home-accent)] text-[var(--home-text-primary)] rounded-xl text-sm border border-[var(--home-border-subtle)] transition-colors cursor-pointer"
            >
              📍 移动位置
            </button>
          </div>
          {/* Rotation */}
          <div>
            <label className="text-[var(--home-text-secondary)] text-sm mb-1 block font-medium">旋转 ({editForm.rotation}°)</label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditForm(f => ({ ...f, rotation: (f.rotation - 90 + 360) % 360 }))}
                className="flex-1 py-2 bg-[var(--home-chip-muted-bg)] hover:border-[var(--home-accent)] text-[var(--home-text-primary)] rounded-xl text-sm border border-[var(--home-border-subtle)] transition-colors cursor-pointer"
              >
                ↺ 左旋
              </button>
              <button
                type="button"
                onClick={() => setEditForm(f => ({ ...f, rotation: (f.rotation + 90) % 360 }))}
                className="flex-1 py-2 bg-[var(--home-chip-muted-bg)] hover:border-[var(--home-accent)] text-[var(--home-text-primary)] rounded-xl text-sm border border-[var(--home-border-subtle)] transition-colors cursor-pointer"
              >
                ↻ 右旋
              </button>
            </div>
          </div>
          {/* Scale */}
          <div>
            <label className="text-[var(--home-text-secondary)] text-sm mb-1 block font-medium">缩放 ({editForm.scale.toFixed(1)}x)</label>
            <input
              type="range"
              min={0.5}
              max={2}
              step={0.1}
              value={editForm.scale}
              onChange={e => setEditForm(f => ({ ...f, scale: Number(e.target.value) }))}
              className="w-full"
              style={{ accentColor: 'var(--home-accent)' }}
            />
            <div className="flex justify-between text-[var(--home-text-secondary)] text-xs mt-1">
              <span>0.5x</span>
              <span>2.0x</span>
            </div>
          </div>
        </div>
        <div
          className="p-5 border-t flex gap-3"
          style={{ borderColor: 'var(--home-divider)' }}
        >
          <button
            type="button"
            onClick={onSave}
            className="flex-1 py-2 bg-[var(--home-btn-primary-bg)] text-[var(--home-btn-primary-fg)] hover:opacity-90 rounded-xl font-medium transition-opacity cursor-pointer"
          >
            保存
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="px-4 py-2 bg-[var(--home-error-bg)] hover:opacity-90 text-[var(--home-error-ink)] rounded-xl font-medium transition-opacity border border-[var(--home-error-border)] cursor-pointer"
          >
            删除
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-[var(--home-chip-muted-bg)] hover:border-[var(--home-accent)] text-[var(--home-text-primary)] rounded-xl font-medium transition-colors border border-[var(--home-border-subtle)] cursor-pointer"
          >
            取消
          </button>
        </div>
      </div>
    </div>
  );
}
