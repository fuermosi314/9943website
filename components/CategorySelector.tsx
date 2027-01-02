'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import {
  CategoryItem,
  PRESET_ICONS,
  getCategories,
  addCategory,
  updateCategory,
  deleteCategory,
} from '@/lib/category-manager';

interface CategorySelectorProps {
  toolId: string;
  value: string;
  onChange: (value: string) => void;
  showManage?: boolean;
  manageOnly?: boolean;
  onCategoriesChange?: () => void;
}

export default function CategorySelector({
  toolId,
  value,
  onChange,
  showManage = true,
  manageOnly = false,
  onCategoriesChange,
}: CategorySelectorProps) {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [showManager, setShowManager] = useState(false);
  const [editingCat, setEditingCat] = useState<CategoryItem | null>(null);
  const [newName, setNewName] = useState('');
  const [newIcon, setNewIcon] = useState('📦');
  const [showIconPicker, setShowIconPicker] = useState(false);

  useEffect(() => {
    loadCategories();
  }, [toolId]);

  async function loadCategories() {
    const cats = await getCategories(toolId);
    setCategories(cats);
  }

  async function handleAdd() {
    if (!newName.trim()) return;
    const id = `custom-${Date.now()}`;
    await addCategory(toolId, { id, name: newName.trim(), icon: newIcon });
    setNewName('');
    setNewIcon('📦');
    await loadCategories();
    onCategoriesChange?.();
  }

  async function handleUpdate() {
    if (!editingCat || !newName.trim()) return;
    await updateCategory(toolId, {
      ...editingCat,
      name: newName.trim(),
      icon: newIcon,
    });
    setEditingCat(null);
    setNewName('');
    setNewIcon('📦');
    await loadCategories();
    onCategoriesChange?.();
  }

  async function handleDelete(catId: string) {
    if (confirm('确定删除此分类？')) {
      await deleteCategory(toolId, catId);
      await loadCategories();
      onCategoriesChange?.();
    }
  }

  function startEdit(cat: CategoryItem) {
    setEditingCat(cat);
    setNewName(cat.name);
    setNewIcon(cat.icon);
  }

  function closeManager() {
    setShowManager(false);
    setEditingCat(null);
    setNewName('');
    setShowIconPicker(false);
  }

  return (
    <div>
      {/* 分类选择按钮 */}
      <div className="flex flex-wrap gap-2">
        {!manageOnly &&
          categories.map((cat) => {
            const active = value === cat.name;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onChange(cat.name)}
                className="px-3 py-2 rounded-xl text-sm font-medium transition-all duration-150 cursor-pointer"
                style={
                  active
                    ? {
                        backgroundColor: 'var(--home-btn-primary-bg)',
                        color: 'var(--home-btn-primary-fg)',
                        border: '1px solid transparent',
                      }
                    : {
                        backgroundColor: 'var(--home-input-bg)',
                        color: 'var(--home-text-secondary)',
                        border: '1px solid var(--home-border-subtle)',
                      }
                }
              >
                {cat.icon} {cat.name}
              </button>
            );
          })}
        {(showManage || manageOnly) && (
          <button
            type="button"
            onClick={() => setShowManager(true)}
            className="px-3 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer border border-dashed"
            style={{
              backgroundColor: 'var(--home-chip-muted-bg)',
              color: 'var(--home-text-secondary)',
              borderColor: 'var(--home-border-strong)',
            }}
          >
            管理分类
          </button>
        )}
      </div>

      {/* 分类管理弹窗（document.body Portal，双主题玻璃态） */}
      {showManager &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center backdrop-blur-sm p-0 sm:p-4"
            style={{ backgroundColor: 'var(--home-modal-backdrop)' }}
            onClick={(e) => {
              if (e.target === e.currentTarget) closeManager();
            }}
          >
            <div
              className="rounded-t-2xl sm:rounded-2xl w-full sm:max-w-md max-h-[82vh] flex flex-col overflow-hidden backdrop-blur-2xl"
              style={{
                background: 'var(--home-modal-bg)',
                border: '1px solid var(--home-glass-border)',
                boxShadow: 'var(--home-card-shadow-hover)',
                color: 'var(--home-text-primary)',
              }}
            >
              <div
                className="px-4 py-3.5 border-b flex items-center justify-between shrink-0"
                style={{ borderColor: 'var(--home-divider)' }}
              >
                <h3
                  className="font-bold text-base"
                  style={{ color: 'var(--home-text-primary)' }}
                >
                  管理分类
                </h3>
                <button
                  type="button"
                  onClick={closeManager}
                  aria-label="关闭分类管理"
                  className="w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer"
                  style={{
                    backgroundColor: 'var(--home-chip-muted-bg)',
                    color: 'var(--home-text-secondary)',
                  }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* 分类列表 */}
              <div className="p-4 space-y-2 max-h-[40vh] overflow-y-auto">
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between rounded-xl px-3 py-2.5"
                    style={{
                      backgroundColor: 'var(--home-input-bg)',
                      border: '1px solid var(--home-border-subtle)',
                    }}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-lg shrink-0">{cat.icon}</span>
                      <span
                        className="text-sm font-medium truncate"
                        style={{ color: 'var(--home-text-primary)' }}
                      >
                        {cat.name}
                      </span>
                      {cat.isDefault && (
                        <span
                          className="text-xs px-1.5 py-0.5 rounded-md shrink-0"
                          style={{
                            backgroundColor: 'var(--home-chip-muted-bg)',
                            color: 'var(--home-text-secondary)',
                          }}
                        >
                          默认
                        </span>
                      )}
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEdit(cat)}
                        className="px-2.5 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer"
                        style={{
                          backgroundColor: 'var(--home-chip-muted-bg)',
                          color: 'var(--home-text-primary)',
                        }}
                      >
                        编辑
                      </button>
                      {!cat.isDefault && (
                        <button
                          type="button"
                          onClick={() => handleDelete(cat.id)}
                          className="px-2.5 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer"
                          style={{
                            backgroundColor: 'var(--home-error-bg)',
                            color: 'var(--home-error-ink)',
                          }}
                        >
                          删除
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* 添加/编辑分类 */}
              <div
                className="p-4 border-t shrink-0"
                style={{ borderColor: 'var(--home-divider)' }}
              >
                <h4
                  className="text-xs font-semibold mb-2.5"
                  style={{ color: 'var(--home-text-secondary)' }}
                >
                  {editingCat ? '编辑分类' : '添加新分类'}
                </h4>
                <div className="flex gap-2 mb-2">
                  {/* 图标选择 */}
                  <button
                    type="button"
                    onClick={() => setShowIconPicker(!showIconPicker)}
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-xl transition-colors cursor-pointer shrink-0"
                    style={{
                      backgroundColor: 'var(--home-input-bg)',
                      border: '1px solid var(--home-border-subtle)',
                    }}
                  >
                    {newIcon}
                  </button>
                  {/* 名称输入 */}
                  <div
                    className="site-focus-shell flex-1 min-w-0 flex items-center rounded-xl px-3"
                    style={{
                      backgroundColor: 'var(--home-input-bg)',
                      border: '1px solid var(--home-border-subtle)',
                    }}
                  >
                    <input
                      type="text"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="分类名称"
                      className="site-focus-inner w-full bg-transparent py-2 text-sm"
                      style={{ color: 'var(--home-text-primary)' }}
                    />
                  </div>
                  {/* 添加/更新按钮 */}
                  <button
                    type="button"
                    onClick={editingCat ? handleUpdate : handleAdd}
                    disabled={!newName.trim()}
                    className="px-4 py-2 rounded-xl text-sm font-semibold transition-opacity disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer shrink-0"
                    style={{
                      backgroundColor: 'var(--home-btn-primary-bg)',
                      color: 'var(--home-btn-primary-fg)',
                    }}
                  >
                    {editingCat ? '更新' : '添加'}
                  </button>
                </div>

                {/* 图标选择器 */}
                {showIconPicker && (
                  <div
                    className="rounded-xl p-3 mb-2"
                    style={{
                      backgroundColor: 'var(--home-input-bg)',
                      border: '1px solid var(--home-border-subtle)',
                    }}
                  >
                    <div className="flex flex-wrap gap-2">
                      {PRESET_ICONS.map((icon) => {
                        const selected = newIcon === icon;
                        return (
                          <button
                            key={icon}
                            type="button"
                            onClick={() => {
                              setNewIcon(icon);
                              setShowIconPicker(false);
                            }}
                            className="w-10 h-10 rounded-xl flex items-center justify-center text-xl transition-all cursor-pointer"
                            style={{
                              backgroundColor: selected
                                ? 'var(--home-tag-bg)'
                                : 'var(--home-chip-muted-bg)',
                              border: selected
                                ? '1.5px solid var(--home-accent)'
                                : '1px solid transparent',
                            }}
                          >
                            {icon}
                          </button>
                        );
                      })}
                    </div>
                    <div
                      className="mt-2.5 pt-2.5 border-t flex items-center gap-2"
                      style={{ borderColor: 'var(--home-divider)' }}
                    >
                      <label
                        className="text-xs font-medium"
                        style={{ color: 'var(--home-text-secondary)' }}
                      >
                        或输入自定义表情：
                      </label>
                      <div
                        className="site-focus-shell rounded-lg px-2 py-1"
                        style={{
                          backgroundColor: 'var(--home-chip-muted-bg)',
                          border: '1px solid var(--home-border-subtle)',
                        }}
                      >
                        <input
                          type="text"
                          value={newIcon}
                          onChange={(e) => setNewIcon(e.target.value)}
                          maxLength={2}
                          className="site-focus-inner w-10 bg-transparent text-center text-lg"
                          style={{ color: 'var(--home-text-primary)' }}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {editingCat && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCat(null);
                      setNewName('');
                      setNewIcon('📦');
                    }}
                    className="w-full py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer"
                    style={{ color: 'var(--home-text-secondary)' }}
                  >
                    取消编辑
                  </button>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
