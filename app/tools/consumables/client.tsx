'use client';
import { useToolHistory } from '@/lib/useToolHistory';
import { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import ToolShell from '@/components/ToolShell';
import CategorySelector from '@/components/CategorySelector';
import DatePicker from '@/components/DatePicker';
import {
  Consumable, Category, CATEGORY_ICONS,
  genId, getAllItems, addItem, updateItem, deleteItem,
  exportAllData, importAllData, replaceAllData, calculateStats
} from '@/lib/consumables-db';
import { getCategories, getCategoryIcons, CategoryItem } from '@/lib/category-manager';
import { useFileUpload, setInputFiles } from '@/lib/useFileUpload';

type SortField = 'name' | 'quantity' | 'price' | 'storageDate';
type SortDir = 'asc' | 'desc';

export default function ConsumablesPage() {
  useToolHistory('consumables');

  const [items, setItems] = useState<Consumable[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState<Category | 'all'>('all');
  const [sortField, setSortField] = useState<SortField>('storageDate');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [showEditor, setShowEditor] = useState(false);
  const [editingItem, setEditingItem] = useState<Consumable | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [customCategories, setCustomCategories] = useState<CategoryItem[]>([]);
  const [categoryIcons, setCategoryIcons] = useState<Record<string, string>>(CATEGORY_ICONS);

  // 加载数据
  useEffect(() => {
    loadItems();
    loadCategories();
  }, []);

  async function loadCategories() {
    const cats = await getCategories('consumables');
    setCustomCategories(cats);
    const icons = await getCategoryIcons('consumables');
    setCategoryIcons(icons);
  }

  async function loadItems() {
    try {
      const data = await getAllItems();
      setItems(data);
    } catch (e) {
      console.error('加载失败:', e);
    } finally {
      setLoading(false);
    }
  }

  // 筛选排序后的列表
  const displayItems = useMemo(() => {
    let result = [...items];

    // 搜索
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(i =>
        i.name.toLowerCase().includes(q) ||
        (i.note && i.note.toLowerCase().includes(q))
      );
    }

    // 分类筛选
    if (filterCat !== 'all') {
      result = result.filter(i => i.category === filterCat);
    }

    // 排序
    result.sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case 'name': cmp = a.name.localeCompare(b.name); break;
        case 'quantity': cmp = a.quantity - b.quantity; break;
        case 'price': cmp = a.price - b.price; break;
        case 'storageDate': cmp = a.storageDate.localeCompare(b.storageDate); break;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return result;
  }, [items, search, filterCat, sortField, sortDir]);

  // 统计
  const stats = useMemo(() => calculateStats(items), [items]);

  // 保存（新增/编辑）
  async function handleSave(data: Omit<Consumable, 'id' | 'createdAt' | 'updatedAt'>) {
    const now = Date.now();
    if (editingItem) {
      await updateItem({ ...editingItem, ...data, updatedAt: now });
      showToast('已更新');
    } else {
      await addItem({ ...data, id: genId(), createdAt: now, updatedAt: now });
      showToast('已添加');
    }
    setShowEditor(false);
    setEditingItem(null);
    await loadItems();
  }

  // 删除
  async function handleDelete(id: string) {
    await deleteItem(id);
    setShowDeleteConfirm(null);
    showToast('已删除');
    await loadItems();
  }

  // 导出
  async function handleExport() {
    const json = await exportAllData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `耗知通-备份-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    localStorage.setItem('consumables-last-backup', Date.now().toString());
    showToast('导出成功');
  }

  // 导入
  async function handleImport(mode: 'merge' | 'replace') {
    const file = fileInputRef.current?.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      let result: string;
      if (mode === 'merge') {
        const res = await importAllData(text);
        result = `导入完成：新增 ${res.added} 条，跳过 ${res.skipped} 条`;
      } else {
        const count = await replaceAllData(text);
        result = `替换完成：共 ${count} 条数据`;
      }
      showToast(result);
      setShowImportModal(false);
      await loadItems();
    } catch {
      showToast('导入失败：文件格式错误');
    }
  }

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2000);
  }

  // 选中 / 拖入 / 粘贴的 JSON 都塞回原来的 file input，导入按钮逻辑保持不变
  const { isDragging, dropProps } = useFileUpload({
    enabled: showImportModal,
    onFiles: (files) => setInputFiles(fileInputRef.current, files),
    accept: '.json',
    textHandler: (text) => {
      try {
        JSON.parse(text);
      } catch {
        return false;
      }
      return setInputFiles(fileInputRef.current, [new File([text], 'pasted.json', { type: 'application/json' })]);
    },
    onReject: showToast,
  });

  function handleEdit(item: Consumable) {
    setEditingItem(item);
    setShowEditor(true);
  }

  // 备份提醒
  useEffect(() => {
    const last = localStorage.getItem('consumables-last-backup');
    if (last && Date.now() - parseInt(last) > 24 * 60 * 60 * 1000) {
      showToast('⚠️ 超过24小时未备份，建议导出数据');
    }
  }, []);

  const helpTrigger = (
    <button
      type="button"
      onClick={() => setShowHelp(true)}
      className="h-9 px-2.5 sm:px-3 rounded-full inline-flex items-center justify-center text-xs font-medium transition-colors cursor-pointer shrink-0"
      style={{
        backgroundColor: 'var(--home-input-bg)',
        border: '1px solid var(--home-border-subtle)',
        color: 'var(--home-text-primary)',
      }}
      title="使用说明"
    >
      <span className="hidden sm:inline">说明</span>
      <span className="sm:hidden">?</span>
    </button>
  );

  return (
    <ToolShell
      title="耗知通"
      toolId="consumables"
      category="life"
      maxWidth="4xl"
      headerExtra={helpTrigger}
    >
      {loading ? (
        <div className="glass-card rounded-2xl p-12 text-center text-[var(--home-text-secondary)]">
          加载中...
        </div>
      ) : (
        <>
          {/* 统计卡片 */}
          <div className="grid grid-cols-3 gap-3 mb-4">
            <div className="glass-card rounded-xl p-3 text-center">
              <div className="text-2xl font-bold text-[var(--home-text-primary)]">{stats.totalQuantity}</div>
              <div className="text-xs text-[var(--home-text-secondary)]">总数量</div>
            </div>
            <div className="glass-card rounded-xl p-3 text-center">
              <div className="text-2xl font-bold text-[var(--home-accent-ink)]">¥{stats.totalValue.toFixed(0)}</div>
              <div className="text-xs text-[var(--home-text-secondary)]">总价值</div>
            </div>
            <div className="glass-card rounded-xl p-3 text-center">
              <div className="text-2xl font-bold text-[var(--home-text-primary)]">{items.length}</div>
              <div className="text-xs text-[var(--home-text-secondary)]">物品种类</div>
            </div>
          </div>

          {/* 操作栏 */}
          <div className="glass-card rounded-xl p-4 mb-4">
            <div className="flex flex-wrap gap-2 mb-3">
              <button
                type="button"
                data-testid="consumables-add-btn"
                onClick={() => { setEditingItem(null); setShowEditor(true); }}
                className="px-4 py-2 rounded-xl bg-[var(--home-btn-primary-bg)] text-[var(--home-btn-primary-fg)] text-sm font-medium hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer shadow-sm"
              >
                + 添加消耗品
              </button>
              <button
                type="button"
                onClick={handleExport}
                className="px-3 py-2 rounded-xl bg-[var(--home-chip-muted-bg)] border border-[var(--home-border-subtle)] text-[var(--home-text-primary)] text-sm hover:border-[var(--home-accent)] transition-colors cursor-pointer"
              >
                导出备份
              </button>
              <button
                type="button"
                onClick={() => setShowImportModal(true)}
                className="px-3 py-2 rounded-xl bg-[var(--home-chip-muted-bg)] border border-[var(--home-border-subtle)] text-[var(--home-text-primary)] text-sm hover:border-[var(--home-accent)] transition-colors cursor-pointer"
              >
                导入数据
              </button>
            </div>

            {/* 搜索 */}
            <div className="site-focus-shell rounded-xl bg-[var(--home-input-bg)] border border-[var(--home-border-subtle)]">
              <input
                type="text"
                placeholder="搜索名称或备注..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="site-focus-inner w-full px-3 py-2.5 rounded-xl bg-transparent text-[var(--home-text-primary)] text-base sm:text-sm placeholder:text-[var(--home-text-secondary)]/70"
              />
            </div>

            {/* 分类筛选 */}
            <div className="flex flex-wrap items-center gap-2 mt-3">
              <button
                type="button"
                onClick={() => setFilterCat('all')}
                className={`px-3 py-1.5 rounded-full text-sm transition-colors cursor-pointer ${
                  filterCat === 'all'
                    ? 'bg-[var(--home-btn-primary-bg)] text-[var(--home-btn-primary-fg)] font-medium'
                    : 'bg-[var(--home-chip-muted-bg)] border border-[var(--home-border-subtle)] text-[var(--home-text-secondary)] hover:text-[var(--home-text-primary)]'
                }`}
              >
                全部
              </button>
              {customCategories.map(cat => (
                <button
                  type="button"
                  key={cat.id}
                  onClick={() => setFilterCat(cat.name as Category)}
                  className={`px-3 py-1.5 rounded-full text-sm transition-colors cursor-pointer ${
                    filterCat === cat.name
                      ? 'bg-[var(--home-btn-primary-bg)] text-[var(--home-btn-primary-fg)] font-medium'
                      : 'bg-[var(--home-chip-muted-bg)] border border-[var(--home-border-subtle)] text-[var(--home-text-secondary)] hover:text-[var(--home-text-primary)]'
                  }`}
                >
                  {cat.icon} {cat.name}
                </button>
              ))}
              <CategorySelector
                toolId="consumables"
                value=""
                onChange={() => {}}
                manageOnly
                onCategoriesChange={loadCategories}
              />
            </div>

            {/* 排序 */}
            <div className="flex flex-wrap items-center gap-2 mt-3 text-sm text-[var(--home-text-secondary)]">
              <span>排序：</span>
              {(['name', 'quantity', 'price', 'storageDate'] as SortField[]).map(f => (
                <button
                  type="button"
                  key={f}
                  onClick={() => { if (sortField === f) setSortDir(d => d === 'asc' ? 'desc' : 'asc'); else { setSortField(f); setSortDir('asc'); } }}
                  className={`px-3 py-1.5 rounded-lg text-sm transition-colors cursor-pointer ${
                    sortField === f
                      ? 'bg-[var(--home-tag-bg)] text-[var(--home-tag-ink)] border border-[var(--home-tag-border)] font-medium'
                      : 'text-[var(--home-text-secondary)] hover:bg-[var(--home-chip-muted-bg)] hover:text-[var(--home-text-primary)]'
                  }`}
                >
                  {{ name: '名称', quantity: '数量', price: '金额', storageDate: '日期' }[f]}
                  {sortField === f && (sortDir === 'asc' ? ' ↑' : ' ↓')}
                </button>
              ))}
            </div>
          </div>

          {/* 列表 */}
          {displayItems.length === 0 ? (
            <div className="glass-card rounded-xl p-8 text-center text-[var(--home-text-secondary)]">
              {items.length === 0 ? '还没有消耗品，点击“添加消耗品”开始记录' : '没有匹配的消耗品'}
            </div>
          ) : (
            <div className="space-y-2.5">
              {displayItems.map(item => (
                <div key={item.id} className="glass-card rounded-xl p-4 hover:border-[var(--home-accent)] transition-colors">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className="text-sm">{categoryIcons[item.category] || '📦'}</span>
                        <span className="text-[var(--home-text-primary)] font-semibold truncate">{item.name}</span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-[var(--home-tag-bg)] border border-[var(--home-tag-border)] text-[var(--home-tag-ink)]">
                          {item.category}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                        <span className="text-[var(--home-text-secondary)]">
                          数量: <span className="text-[var(--home-text-primary)] font-medium">{item.quantity}</span>
                        </span>
                        <span className="text-[var(--home-text-secondary)]">
                          单价: <span className="text-[var(--home-accent-ink)] font-medium">¥{item.price.toFixed(2)}</span>
                        </span>
                        <span className="text-[var(--home-text-secondary)]">
                          总值: <span className="text-[var(--home-text-primary)] font-medium">¥{(item.quantity * item.price).toFixed(2)}</span>
                        </span>
                      </div>
                      <div className="text-xs text-[var(--home-text-secondary)] mt-1">
                        存入: {item.storageDate}
                        {item.expiryDate && ` · 过期: ${item.expiryDate}`}
                        {item.note && ` · ${item.note}`}
                      </div>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleEdit(item)}
                        className="px-2.5 py-1.5 rounded-lg hover:bg-[var(--home-chip-muted-bg)] text-[var(--home-text-secondary)] hover:text-[var(--home-text-primary)] text-sm cursor-pointer transition-colors"
                      >
                        编辑
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowDeleteConfirm(item.id)}
                        className="px-2.5 py-1.5 rounded-lg hover:bg-[var(--home-error-bg)] text-[var(--home-text-secondary)] hover:text-[var(--home-error-ink)] text-sm cursor-pointer transition-colors"
                      >
                        删除
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* 编辑器弹窗 */}
      {showEditor && (
        <ItemEditor
          item={editingItem}
          onSave={handleSave}
          onClose={() => { setShowEditor(false); setEditingItem(null); }}
        />
      )}

      {/* 删除确认（Portal 覆全屏，高于顶栏与 AI 按钮） */}
      {showDeleteConfirm && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 site-modal-backdrop"
          onClick={() => setShowDeleteConfirm(null)}
          data-testid="consumables-delete-modal"
        >
          <div
            className="site-modal-surface rounded-2xl p-6 max-w-sm w-full"
            onClick={e => e.stopPropagation()}
          >
            <h3 className="text-[var(--home-text-primary)] font-bold mb-2">确认删除</h3>
            <p className="text-[var(--home-text-secondary)] text-sm mb-4">删除后无法恢复，确定要删除吗？</p>
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(null)}
                className="px-4 py-2 rounded-xl bg-[var(--home-chip-muted-bg)] border border-[var(--home-border-subtle)] text-[var(--home-text-primary)] text-sm cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => handleDelete(showDeleteConfirm)}
                className="px-4 py-2 rounded-xl bg-[var(--home-error-bg)] border border-[var(--home-error-border)] text-[var(--home-error-ink)] text-sm font-medium cursor-pointer"
              >
                删除
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* 导入弹窗（Portal 覆全屏，高于顶栏与 AI 按钮） */}
      {showImportModal && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 site-modal-backdrop"
          onClick={() => setShowImportModal(false)}
          data-testid="consumables-import-modal"
        >
          <div
            className={`site-modal-surface rounded-2xl p-6 max-w-sm w-full transition-all ${
              isDragging ? 'border-[var(--home-accent)]' : ''
            }`}
            style={{
              borderColor: isDragging ? 'var(--home-accent)' : undefined,
            }}
            onClick={e => e.stopPropagation()}
            {...dropProps}
          >
            <h3 className="text-[var(--home-text-primary)] font-bold mb-2">导入数据</h3>
            <p className="text-[var(--home-text-secondary)] text-sm mb-4">
              {isDragging ? '释放文件到这里' : '选择备份的 JSON 文件 · 拖拽到此处 · 或按 Ctrl+V 粘贴'}
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              className="mb-4 w-full text-sm text-[var(--home-text-secondary)] file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-[var(--home-btn-primary-bg)] file:text-[var(--home-btn-primary-fg)] file:text-sm file:cursor-pointer"
            />
            <div className="flex flex-wrap gap-2 justify-end">
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="px-4 py-2 rounded-xl bg-[var(--home-chip-muted-bg)] border border-[var(--home-border-subtle)] text-[var(--home-text-primary)] text-sm cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => handleImport('merge')}
                className="px-4 py-2 rounded-xl bg-[var(--home-btn-primary-bg)] text-[var(--home-btn-primary-fg)] text-sm font-medium cursor-pointer"
              >
                合并导入
              </button>
              <button
                type="button"
                onClick={() => handleImport('replace')}
                className="px-4 py-2 rounded-xl bg-[var(--home-error-bg)] border border-[var(--home-error-border)] text-[var(--home-error-ink)] text-sm font-medium cursor-pointer"
              >
                替换导入
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* 帮助弹窗（Portal 覆全屏，高于顶栏与 AI 按钮） */}
      {showHelp && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 site-modal-backdrop"
          onClick={() => setShowHelp(false)}
          data-testid="consumables-help-modal"
        >
          <div
            className="site-modal-surface rounded-2xl p-6 max-w-md w-full max-h-[80vh] overflow-y-auto"
            onClick={e => e.stopPropagation()}
          >
            <h3 className="text-[var(--home-text-primary)] font-bold text-lg mb-4">使用说明</h3>
            <div className="text-[var(--home-text-secondary)] text-sm space-y-3">
              <p><strong className="text-[var(--home-text-primary)]">耗知通</strong>帮助你记录和管理消耗品，清楚知道库存情况。</p>
              <div>
                <p className="text-[var(--home-text-primary)] font-medium mb-1">添加消耗品：</p>
                <ul className="list-disc list-inside space-y-1">
                  <li>点击“添加消耗品”按钮</li>
                  <li>填写名称、数量、单价等信息</li>
                  <li>选择分类（日用/食品/电子/办公/清洁/其他）</li>
                  <li>可选填过期日期和备注</li>
                </ul>
              </div>
              <div>
                <p className="text-[var(--home-text-primary)] font-medium mb-1">数据备份：</p>
                <ul className="list-disc list-inside space-y-1">
                  <li>点击“导出备份”下载 JSON 文件</li>
                  <li>点击“导入数据”恢复备份</li>
                  <li>合并导入：只添加新条目，不覆盖已有数据</li>
                  <li>替换导入：清空现有数据，完全使用导入的数据</li>
                </ul>
              </div>
              <div>
                <p className="text-[var(--home-text-primary)] font-medium mb-1">搜索和筛选：</p>
                <ul className="list-disc list-inside space-y-1">
                  <li>在搜索框输入名称或备注关键词</li>
                  <li>点击分类标签筛选特定类型</li>
                  <li>点击排序按钮切换排序方式</li>
                </ul>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowHelp(false)}
              className="mt-4 w-full px-4 py-2.5 rounded-xl bg-[var(--home-btn-primary-bg)] text-[var(--home-btn-primary-fg)] text-sm font-medium hover:opacity-90 cursor-pointer"
            >
              知道了
            </button>
          </div>
        </div>,
        document.body
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-[var(--home-btn-primary-bg)] text-[var(--home-btn-primary-fg)] text-sm font-medium shadow-lg animate-fade-in">
          {toast}
        </div>
      )}
    </ToolShell>
  );
}

// 编辑器组件
function ItemEditor({ item, onSave, onClose }: {
  item: Consumable | null;
  onSave: (data: Omit<Consumable, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(item?.name || '');
  const [quantity, setQuantity] = useState(item?.quantity?.toString() || '1');
  const [price, setPrice] = useState(item?.price?.toString() || '0');
  const [category, setCategory] = useState<Category>(item?.category || '日用');
  const [storageDate, setStorageDate] = useState(() => {
    if (item?.storageDate) return item.storageDate;
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}T${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  });
  const [expiryDate, setExpiryDate] = useState(item?.expiryDate || '');
  const [note, setNote] = useState(item?.note || '');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      name: name.trim(),
      quantity: parseInt(quantity) || 1,
      price: parseFloat(price) || 0,
      category,
      storageDate: storageDate.slice(0, 10), // 只保存日期部分
      expiryDate: expiryDate || undefined,
      note: note.trim() || undefined,
    });
  }

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 site-modal-backdrop"
      onClick={onClose}
      data-testid="consumables-editor-modal"
    >
      <div
        className="site-modal-surface site-modal-enter w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl max-h-[90vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        <div
          className="p-4 border-b flex items-center justify-between"
          style={{ borderColor: 'var(--home-divider)' }}
        >
          <h3 className="text-[var(--home-text-primary)] font-bold">{item ? '编辑消耗品' : '添加消耗品'}</h3>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--home-text-secondary)] hover:text-[var(--home-text-primary)] hover:bg-[var(--home-chip-muted-bg)] text-xl cursor-pointer"
            aria-label="关闭弹窗"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {/* 名称 */}
          <div>
            <label className="block text-sm text-[var(--home-text-secondary)] mb-1 font-medium">名称 *</label>
            <div className="site-focus-shell rounded-xl bg-[var(--home-input-bg)] border border-[var(--home-border-subtle)]">
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="如：洗衣液、A4纸"
                className="site-focus-inner w-full px-3 py-2.5 rounded-xl bg-transparent text-[var(--home-text-primary)] text-base sm:text-sm placeholder:text-[var(--home-text-secondary)]/70"
                required
              />
            </div>
          </div>

          {/* 数量和单价 */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm text-[var(--home-text-secondary)] mb-1 font-medium">数量</label>
              <div className="site-focus-shell rounded-xl bg-[var(--home-input-bg)] border border-[var(--home-border-subtle)]">
                <input
                  type="number"
                  value={quantity}
                  onChange={e => setQuantity(e.target.value)}
                  min="0"
                  className="site-focus-inner w-full px-3 py-2.5 rounded-xl bg-transparent text-[var(--home-text-primary)] text-base sm:text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm text-[var(--home-text-secondary)] mb-1 font-medium">单价（元）</label>
              <div className="site-focus-shell rounded-xl bg-[var(--home-input-bg)] border border-[var(--home-border-subtle)]">
                <input
                  type="number"
                  value={price}
                  onChange={e => setPrice(e.target.value)}
                  min="0"
                  step="0.01"
                  className="site-focus-inner w-full px-3 py-2.5 rounded-xl bg-transparent text-[var(--home-text-primary)] text-base sm:text-sm"
                />
              </div>
            </div>
          </div>

          {/* 分类 */}
          <div>
            <label className="block text-sm text-[var(--home-text-secondary)] mb-1 font-medium">分类</label>
            <CategorySelector
              toolId="consumables"
              value={category}
              onChange={(cat) => setCategory(cat as Category)}
            />
          </div>

          {/* 日期 */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm text-[var(--home-text-secondary)] mb-1 font-medium">存入日期</label>
              <DatePicker value={storageDate} onChange={setStorageDate} showTime />
            </div>
            <div>
              <label className="block text-sm text-[var(--home-text-secondary)] mb-1 font-medium">过期日期（可选）</label>
              <DatePicker value={expiryDate} onChange={setExpiryDate} placeholder="选择过期日期" />
            </div>
          </div>

          {/* 备注 */}
          <div>
            <label className="block text-sm text-[var(--home-text-secondary)] mb-1 font-medium">备注（可选）</label>
            <div className="site-focus-shell rounded-xl bg-[var(--home-input-bg)] border border-[var(--home-border-subtle)]">
              <textarea
                value={note}
                onChange={e => setNote(e.target.value)}
                placeholder="补充信息..."
                rows={2}
                className="site-focus-inner w-full px-3 py-2.5 rounded-xl bg-transparent text-[var(--home-text-primary)] text-base sm:text-sm placeholder:text-[var(--home-text-secondary)]/70 resize-none"
              />
            </div>
          </div>

          {/* 按钮 */}
          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 rounded-xl bg-[var(--home-chip-muted-bg)] border border-[var(--home-border-subtle)] text-[var(--home-text-primary)] text-sm cursor-pointer"
            >
              取消
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2.5 rounded-xl bg-[var(--home-btn-primary-bg)] text-[var(--home-btn-primary-fg)] text-sm font-medium hover:opacity-90 cursor-pointer shadow-sm"
            >
              {item ? '保存修改' : '添加'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
