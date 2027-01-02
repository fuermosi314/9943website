'use client';

import { useEffect, useRef } from 'react';
import { Item, PhotoRef } from '@/lib/tianjige-db';
import CategorySelector from '@/components/CategorySelector';
import DatePicker from '@/components/DatePicker';
import { useFileUpload } from '@/lib/useFileUpload';

interface ItemForm {
  name: string;
  category: string;
  quantity: number;
  price: number;
  storageDate: string;
  purchaseDate: string;
  note: string;
  photos: PhotoRef[];
}

interface ItemEditorProps {
  show: boolean;
  editingItem: Item | null;
  itemForm: ItemForm;
  onClose: () => void;
  onSave: () => void;
  onDelete: () => void;
  setItemForm: (fn: (prev: ItemForm) => ItemForm) => void;
  onPhotoUpload: (file: File) => void;
  onRemovePhoto: (photoId: string) => void;
}

export default function ItemEditor({
  show, editingItem, itemForm, onClose, onSave, onDelete,
  setItemForm, onPhotoUpload, onRemovePhoto,
}: ItemEditorProps) {
  // 拖拽复用 useFileUpload；粘贴改由下方弹窗激活态的 window 级监听处理（enabled: false 防止重复触发）
  const { isDragging, dropProps } = useFileUpload({
    enabled: false,
    onFiles: (files) => onPhotoUpload(files[0]),
    accept: 'image/*',
  });

  const onPhotoUploadRef = useRef(onPhotoUpload);
  onPhotoUploadRef.current = onPhotoUpload;

  // 弹窗打开即监听 window 级 paste，无需先点击聚焦弹窗内部即可 Ctrl+V 粘贴图片；
  // 若焦点在文本输入区域且剪贴板不含图片（或含纯文本），严格放行原生文本粘贴。
  useEffect(() => {
    if (!show) return;

    const handleWindowPaste = (e: ClipboardEvent) => {
      const dt = e.clipboardData;
      if (!dt) return;

      const imageFiles: File[] = [];
      if (dt.items && dt.items.length > 0) {
        for (let i = 0; i < dt.items.length; i++) {
          const item = dt.items[i];
          if (item.kind === 'file' && item.type.startsWith('image/')) {
            const file = item.getAsFile();
            if (file) imageFiles.push(file);
          }
        }
      } else if (dt.files && dt.files.length > 0) {
        for (let i = 0; i < dt.files.length; i++) {
          const file = dt.files[i];
          if (file.type.startsWith('image/')) imageFiles.push(file);
        }
      }

      if (imageFiles.length === 0) return;

      const target = e.target as HTMLElement | null;
      const isEditableTarget = Boolean(
        target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.isContentEditable),
      );
      // 焦点在文本输入框且剪贴板同时含纯文本（如富文本复制）时，放行原生文本粘贴
      if (isEditableTarget && dt.getData('text/plain').length > 0) {
        return;
      }

      e.preventDefault();
      for (const file of imageFiles) {
        onPhotoUploadRef.current(file);
      }
    };

    window.addEventListener('paste', handleWindowPaste);
    return () => window.removeEventListener('paste', handleWindowPaste);
  }, [show]);

  if (!show) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center backdrop-blur-sm sm:p-4"
      style={{ backgroundColor: 'var(--home-modal-backdrop)' }}
      onClick={onClose}
    >
      <div
        className="rounded-t-2xl sm:rounded-2xl w-full sm:max-w-md border shadow-2xl max-h-[90vh] overflow-y-auto"
        style={{ backgroundColor: 'var(--home-modal-bg)', borderColor: 'var(--home-border-strong)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="p-5 border-b flex items-center justify-between"
          style={{ borderColor: 'var(--home-divider)' }}
        >
          <h3 className="text-[var(--home-text-primary)] text-lg font-bold">{editingItem ? '编辑物品' : '添加物品'}</h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-[var(--home-chip-muted-bg)] text-[var(--home-text-secondary)] hover:text-[var(--home-text-primary)] text-lg transition-colors cursor-pointer"
            aria-label="关闭物品编辑"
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
                value={itemForm.name}
                onChange={e => setItemForm(f => ({ ...f, name: e.target.value }))}
                className="site-focus-inner w-full bg-transparent rounded-xl px-3 py-2 text-[var(--home-text-primary)] text-base sm:text-sm placeholder:text-[var(--home-text-secondary)]/70"
                placeholder="物品名称"
              />
            </div>
          </div>
          {/* Category */}
          <div>
            <label className="text-[var(--home-text-secondary)] text-sm mb-1 block font-medium">分类</label>
            <CategorySelector
              toolId="tianjige"
              value={itemForm.category}
              onChange={(cat) => setItemForm(f => ({ ...f, category: cat }))}
            />
          </div>
          {/* Quantity + Price */}
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="text-[var(--home-text-secondary)] text-sm mb-1 block font-medium">数量</label>
              <div className="site-focus-shell rounded-xl bg-[var(--home-input-bg)] border border-[var(--home-border-subtle)]">
                <input
                  type="number"
                  min={1}
                  value={itemForm.quantity}
                  onChange={e => setItemForm(f => ({ ...f, quantity: Math.max(1, Number(e.target.value)) }))}
                  className="site-focus-inner w-full bg-transparent rounded-xl px-3 py-2 text-[var(--home-text-primary)] text-base sm:text-sm"
                />
              </div>
            </div>
            <div className="flex-1">
              <label className="text-[var(--home-text-secondary)] text-sm mb-1 block font-medium">价格 (¥)</label>
              <div className="site-focus-shell rounded-xl bg-[var(--home-input-bg)] border border-[var(--home-border-subtle)]">
                <input
                  type="number"
                  min={0}
                  step={0.01}
                  value={itemForm.price}
                  onChange={e => setItemForm(f => ({ ...f, price: Math.max(0, Number(e.target.value)) }))}
                  className="site-focus-inner w-full bg-transparent rounded-xl px-3 py-2 text-[var(--home-text-primary)] text-base sm:text-sm"
                />
              </div>
            </div>
          </div>
          {/* Storage Date */}
          <div>
            <label className="text-[var(--home-text-secondary)] text-sm mb-1 block font-medium">存放日期</label>
            <DatePicker value={itemForm.storageDate} onChange={v => setItemForm(f => ({ ...f, storageDate: v }))} showTime />
          </div>
          {/* Purchase Date (optional) */}
          <div>
            <label className="text-[var(--home-text-secondary)] text-sm mb-1 block font-medium">
              购买日期 <span className="opacity-70 font-normal">(可选)</span>
            </label>
            <DatePicker value={itemForm.purchaseDate} onChange={v => setItemForm(f => ({ ...f, purchaseDate: v }))} showTime placeholder="选择购买日期" />
          </div>
          {/* Note */}
          <div>
            <label className="text-[var(--home-text-secondary)] text-sm mb-1 block font-medium">备注</label>
            <div className="site-focus-shell rounded-xl bg-[var(--home-input-bg)] border border-[var(--home-border-subtle)]">
              <textarea
                value={itemForm.note}
                onChange={e => setItemForm(f => ({ ...f, note: e.target.value }))}
                rows={3}
                className="site-focus-inner w-full bg-transparent rounded-xl px-3 py-2 text-[var(--home-text-primary)] text-base sm:text-sm resize-none placeholder:text-[var(--home-text-secondary)]/70"
                placeholder="备注信息..."
              />
            </div>
          </div>
          {/* Photos */}
          <div>
            <label className="text-[var(--home-text-secondary)] text-sm mb-1 block font-medium">照片</label>
            <p className="text-[var(--home-text-secondary)] text-xs mb-2">可直接 Ctrl+V 粘贴图片，或点击、拖拽到下方方块</p>
            <div className="flex flex-wrap gap-2 mb-2">
              {itemForm.photos.map(photo => (
                <div key={photo.id} className="relative w-16 h-16 rounded-lg overflow-hidden group border border-[var(--home-border-subtle)]">
                  <img src={photo.thumbnail} alt="" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => onRemovePhoto(photo.id)}
                    className="absolute top-0 right-0 w-5 h-5 text-xs rounded-bl-lg flex items-center justify-center opacity-85 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer"
                    style={{ backgroundColor: 'rgba(220, 38, 38, 0.9)', color: '#ffffff' }}
                    aria-label="删除照片"
                  >
                    &times;
                  </button>
                </div>
              ))}
              <label
                {...dropProps}
                className={`w-16 h-16 rounded-lg border-2 border-dashed flex items-center justify-center cursor-pointer transition-colors ${
                  isDragging
                    ? 'border-[var(--home-accent)] bg-[var(--home-tag-bg)]'
                    : 'border-[var(--home-border-strong)] hover:border-[var(--home-accent)]'
                }`}
              >
                <span className="text-xl">📷</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) onPhotoUpload(file);
                    e.target.value = '';
                  }}
                />
              </label>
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
          {editingItem && (
            <button
              type="button"
              onClick={onDelete}
              className="px-4 py-2 bg-[var(--home-error-bg)] hover:opacity-90 text-[var(--home-error-ink)] rounded-xl font-medium transition-opacity border border-[var(--home-error-border)] cursor-pointer"
            >
              删除
            </button>
          )}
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
