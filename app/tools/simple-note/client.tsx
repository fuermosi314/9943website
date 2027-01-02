'use client';
import { useToolHistory } from '@/lib/useToolHistory';

import { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import ToolShell from '@/components/ToolShell';
import { useFileUpload } from '@/lib/useFileUpload';
import {
  type DiaryEntry, type Mood,
  addEntry, updateEntry, deleteEntry,
  getAllDatesWithEntries, getAllEntries,
  addPhoto, getPhoto, deletePhotosByEntryId,
  generateThumbnail,
  exportAllData, importAllData,
} from '@/lib/simple-note-db';

function genId(): string {
  try { return crypto.randomUUID(); } catch { /* fallback below */ }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

function getLocalDateStr(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function parseLocalDateParts(dateStr: string): { year: number; month: number; day: number } | null {
  const trimmed = dateStr.trim();
  const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(trimmed);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return { year, month, day };
    }
  }
  // 无损兼容历史记录中可能含时区/时间的 ISO 日期串，不改写原始 IndexedDB 数据
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return {
      year: parsed.getFullYear(),
      month: parsed.getMonth() + 1,
      day: parsed.getDate(),
    };
  }
  return null;
}

function normalizeDateKey(dateStr: string): string {
  const parts = parseLocalDateParts(dateStr);
  if (!parts) return dateStr;
  return `${parts.year}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`;
}

function formatDate(date: string) {
  const parts = parseLocalDateParts(date);
  if (!parts) return date;
  return `${parts.year}年${parts.month}月${parts.day}日`;
}

function formatTime(ts: number) {
  return new Date(ts).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
}

function CalendarPanel({
  selectedDate,
  todayDate,
  onSelectDate,
  calendarMonth,
  onChangeMonth,
  datesWithEntries,
  className = '',
}: {
  selectedDate: string;
  todayDate: string;
  onSelectDate: (date: string) => void;
  calendarMonth: { year: number; month: number };
  onChangeMonth: (ym: { year: number; month: number }) => void;
  datesWithEntries: Set<string>;
  className?: string;
}) {
  const { year, month } = calendarMonth;
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const weekDays = ['日', '一', '二', '三', '四', '五', '六'];

  const days: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) days.push(null);
  for (let i = 1; i <= daysInMonth; i++) days.push(i);

  const toStr = (d: number) =>
    `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

  return (
    <div className={`glass-card rounded-2xl p-4 ${className}`}>
      <div className="flex items-center justify-between mb-3">
        <button
          type="button"
          onClick={() => onChangeMonth({ year: month === 0 ? year - 1 : year, month: month === 0 ? 11 : month - 1 })}
          className="text-[var(--home-text-secondary)] hover:text-[var(--home-text-primary)] p-1 transition-colors cursor-pointer"
          aria-label="上个月"
        >
          ◀
        </button>
        <span className="text-[var(--home-text-primary)] font-semibold text-sm">{year}年{month + 1}月</span>
        <button
          type="button"
          onClick={() => onChangeMonth({ year: month === 11 ? year + 1 : year, month: month === 11 ? 0 : month + 1 })}
          className="text-[var(--home-text-secondary)] hover:text-[var(--home-text-primary)] p-1 transition-colors cursor-pointer"
          aria-label="下个月"
        >
          ▶
        </button>
      </div>
      <div className="grid grid-cols-7 gap-0.5 text-center">
        {weekDays.map(d => (
          <div key={d} className="text-[var(--home-text-secondary)] text-xs py-1 font-medium">{d}</div>
        ))}
        {days.map((d, i) => {
          if (d === null) return <div key={`e${i}`} />;
          const dateStr = toStr(d);
          const isSelected = dateStr === selectedDate;
          const hasEntry = datesWithEntries.has(dateStr);
          const isToday = dateStr === todayDate;
          return (
            <button
              type="button"
              key={d}
              onClick={() => onSelectDate(dateStr)}
              className={`relative py-1.5 rounded-lg text-sm transition-all cursor-pointer ${
                isSelected
                  ? 'bg-[var(--home-btn-primary-bg)] text-[var(--home-btn-primary-fg)] font-bold shadow-sm'
                  : isToday
                    ? 'text-[var(--home-accent-ink)] font-bold bg-[var(--home-tag-bg)]'
                    : 'text-[var(--home-text-primary)] hover:bg-[var(--home-chip-muted-bg)]'
              }`}
            >
              {d}
              {hasEntry && (
                <span
                  data-testid={`calendar-dot-${dateStr}`}
                  className={`absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full ${
                    isSelected
                      ? 'bg-[var(--home-btn-primary-fg)]'
                      : 'bg-[var(--home-accent)]'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function EntryCard({
  entry,
  onEdit,
  onPhotoClick,
}: {
  entry: DiaryEntry;
  onEdit: (entry: DiaryEntry) => void;
  onPhotoClick: (photoId: string) => void;
}) {
  const summary = entry.content.length > 60
    ? entry.content.slice(0, 60) + '...'
    : entry.content || '(无内容)';
  const displayPhotos = entry.photos.slice(0, 3);
  const extraCount = entry.photos.length - 3;

  return (
    <button
      type="button"
      onClick={() => onEdit(entry)}
      className="w-full text-left glass-card p-4 hover:border-[var(--home-accent)] transition-all cursor-pointer"
    >
      <div className="flex items-start gap-3">
        {entry.mood && <span className="text-2xl shrink-0">{entry.mood}</span>}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[var(--home-text-secondary)] text-xs">{formatTime(entry.updatedAt)}</span>
          </div>
          <p className="text-[var(--home-text-primary)] text-sm leading-relaxed break-words">{summary}</p>
          {entry.photos.length > 0 && (
            <div className="flex gap-1.5 mt-2">
              {displayPhotos.map(p => (
                <div key={p.id} className="w-14 h-14 rounded-lg overflow-hidden bg-[var(--home-chip-muted-bg)] border border-[var(--home-border-subtle)]">
                  <img
                    src={p.thumbnail}
                    alt=""
                    className="w-full h-full object-cover"
                    onClick={(e) => { e.stopPropagation(); onPhotoClick(p.id); }}
                  />
                </div>
              ))}
              {extraCount > 0 && (
                <div className="w-14 h-14 rounded-lg bg-[var(--home-chip-muted-bg)] border border-[var(--home-border-subtle)] flex items-center justify-center text-[var(--home-text-secondary)] text-xs font-medium">
                  +{extraCount}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </button>
  );
}

function EntryList({
  entries,
  onEdit,
  onNew,
  onPhotoClick,
  filterDate,
}: {
  entries: DiaryEntry[];
  onEdit: (entry: DiaryEntry) => void;
  onNew: () => void;
  selectedDate: string;
  onPhotoClick: (photoId: string) => void;
  filterDate?: string | null;
}) {
  // 按本地标准化日期分组（兼容历史数据格式，不修改原库记录）
  const grouped = entries.reduce<Record<string, DiaryEntry[]>>((acc, entry) => {
    const key = normalizeDateKey(entry.date);
    (acc[key] ??= []).push(entry);
    return acc;
  }, {});

  // 排序日期：最新在上
  const sortedDates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));

  // 如果有筛选日期，只显示该日期
  const normalizedFilter = filterDate ? normalizeDateKey(filterDate) : null;
  const datesToShow = normalizedFilter ? [normalizedFilter] : sortedDates;

  if (entries.length === 0) {
    return (
      <div className="glass-card text-center py-16 px-6">
        <div className="text-4xl mb-3">📝</div>
        <p className="text-[var(--home-text-secondary)] text-sm mb-4">{filterDate ? '这天还没有记录' : '还没有任何记录'}</p>
        <button
          type="button"
          onClick={onNew}
          className="px-5 py-2.5 rounded-full bg-[var(--home-btn-primary-bg)] text-[var(--home-btn-primary-fg)] text-sm font-medium hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer shadow-sm"
        >
          + 新建日记
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 新建按钮 */}
      <div className="flex items-center justify-between">
        <h2 className="text-[var(--home-text-secondary)] text-sm font-medium">
          {filterDate ? formatDate(filterDate) : '全部日记'}
        </h2>
        <button
          type="button"
          onClick={onNew}
          className="px-4 py-1.5 rounded-full bg-[var(--home-btn-primary-bg)] text-[var(--home-btn-primary-fg)] text-xs font-medium hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer shadow-sm"
        >
          + 新建
        </button>
      </div>

      {/* 按日期分组显示 */}
      {datesToShow.map(date => {
        const dateEntries = grouped[date] || [];
        if (dateEntries.length === 0) return null;
        return (
          <div key={date} className="space-y-3">
            <h3 className="text-[var(--home-text-secondary)] text-xs font-medium flex items-center gap-2">
              <span className="w-8 h-px bg-[var(--home-divider)]" />
              {formatDate(date)}
              <span>({dateEntries.length})</span>
            </h3>
            {dateEntries.map(entry => (
              <EntryCard key={entry.id} entry={entry} onEdit={onEdit} onPhotoClick={onPhotoClick} />
            ))}
          </div>
        );
      })}
    </div>
  );
}

function PhotoGrid({
  photos,
  onAdd,
  onRemove,
}: {
  photos: { id: string; thumbnail: string; file?: File }[];
  onAdd: (files: FileList) => void;
  onRemove: (id: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  // 粘贴由外层编辑弹窗的 onPaste 处理，这里只补拖拽；enabled: false 避免重复接管
  const { isDragging, dropProps } = useFileUpload({
    enabled: false,
    onFiles: (files) => {
      const dt = new DataTransfer();
      files.forEach(f => dt.items.add(f));
      onAdd(dt.files);
    },
    accept: 'image/*',
  });

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {photos.map(p => (
          <div key={p.id} className="relative w-20 h-20 rounded-lg overflow-hidden group border border-[var(--home-border-subtle)]">
            <img src={p.thumbnail} alt="" className="w-full h-full object-cover" />
            <button
              type="button"
              onClick={() => onRemove(p.id)}
              className="absolute top-1 right-1 w-7 h-7 rounded-full text-xs flex items-center justify-center sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer"
              style={{ backgroundColor: 'rgba(15, 23, 42, 0.78)', color: '#ffffff' }}
              aria-label="删除照片"
            >
              ×
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          {...dropProps}
          className={`w-20 h-20 rounded-lg border-2 border-dashed flex items-center justify-center transition-all text-2xl cursor-pointer ${
            isDragging
              ? 'border-[var(--home-accent)] bg-[var(--home-tag-bg)] text-[var(--home-accent-ink)]'
              : 'border-[var(--home-border-strong)] text-[var(--home-text-secondary)] hover:border-[var(--home-accent)] hover:text-[var(--home-accent-ink)]'
          }`}
        >
          +
        </button>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => { if (e.target.files) onAdd(e.target.files); e.target.value = ''; }}
      />
    </div>
  );
}

function EntryEditor({
  entry,
  selectedDate,
  onSave,
  onDelete,
  onClose,
}: {
  entry: DiaryEntry | null;
  selectedDate: string;
  onSave: (entry: DiaryEntry, photos: { id: string; thumbnail: string; blob: Blob; width: number; height: number }[]) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}) {
  const draftKey = `simple-note-draft-${entry?.id || 'new'}`;

  // 初始值不读草稿（渲染期读 localStorage 会导致 hydration 首帧不一致），草稿在下方 effect 中恢复
  const [date, setDate] = useState(() => normalizeDateKey(entry ? entry.date : selectedDate));
  const [mood, setMood] = useState<Mood>(entry ? entry.mood || '😊' : '😊');
  const [content, setContent] = useState(entry ? entry.content || '' : '');
  const [photos, setPhotos] = useState<{ id: string; thumbnail: string; blob?: Blob; width: number; height: number }[]>(
    entry?.photos.map(p => ({ ...p })) || []
  );
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [hasDraft, setHasDraft] = useState(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 检查是否有草稿并恢复（仅新建且草稿包含真实内容/非默认心情时；避免空草稿的旧日期覆盖今天）
  useEffect(() => {
    if (!entry) {
      try {
        const draft = JSON.parse(localStorage.getItem(draftKey) || 'null');
        const hasRealDraft = Boolean(
          (typeof draft?.content === 'string' && draft.content.trim().length > 0) ||
          (typeof draft?.mood === 'string' && draft.mood.trim().length > 0 && draft.mood !== '😊')
        );
        if (hasRealDraft) {
          setHasDraft(true);
          if (draft?.date) setDate(normalizeDateKey(draft.date));
          if (draft?.mood) setMood(draft.mood);
          if (typeof draft?.content === 'string') setContent(draft.content);
        } else if (draft) {
          localStorage.removeItem(draftKey);
        }
      } catch {}
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // 自动保存草稿（防抖 1 秒）
  useEffect(() => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      if (content.trim() || mood !== '😊') {
        localStorage.setItem(draftKey, JSON.stringify({ date: normalizeDateKey(date), mood, content }));
      } else {
        localStorage.removeItem(draftKey);
      }
    }, 1000);
    return () => { if (saveTimerRef.current) clearTimeout(saveTimerRef.current); };
  }, [date, mood, content, draftKey]);

  // 清除草稿
  const clearDraft = useCallback(() => {
    localStorage.removeItem(draftKey);
  }, [draftKey]);

  const handleAddPhotos = useCallback(async (files: FileList) => {
    const newPhotos = await Promise.all(
      Array.from(files).map(async (file) => {
        const result = await generateThumbnail(file);
        return { id: genId(), thumbnail: result.thumbnail, blob: result.blob, width: result.width, height: result.height };
      })
    );
    setPhotos(prev => [...prev, ...newPhotos]);
  }, []);

  const handleRemovePhoto = useCallback((id: string) => {
    setPhotos(prev => prev.filter(p => p.id !== id));
  }, []);

  // 粘贴图片上传
  const editorRef = useRef<HTMLDivElement>(null);

  const handlePaste = useCallback((e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const imageFiles: File[] = [];
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith('image/')) {
        const file = items[i].getAsFile();
        if (file) imageFiles.push(file);
      }
    }
    if (imageFiles.length === 0) return;
    e.preventDefault();
    const fileList = new DataTransfer();
    imageFiles.forEach(f => fileList.items.add(f));
    handleAddPhotos(fileList.files);
  }, [handleAddPhotos]);

  const handleSave = useCallback(async () => {
    if (saving) return;
    setSaving(true);
    const now = Date.now();
    const safeDate = normalizeDateKey(date) || getLocalDateStr();
    const diaryEntry: DiaryEntry = {
      id: entry?.id || genId(),
      date: safeDate,
      content,
      mood,
      photos: photos.map(p => ({ id: p.id, thumbnail: p.thumbnail, width: p.width, height: p.height })),
      createdAt: entry?.createdAt || now,
      updatedAt: now,
    };
    clearDraft();
    onSave(diaryEntry, photos.filter(p => p.blob).map(p => ({
      id: p.id, thumbnail: p.thumbnail, blob: p.blob!, width: p.width, height: p.height,
    })));
  }, [date, content, mood, photos, entry, saving, onSave, clearDraft]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      ref={editorRef}
      onPaste={handlePaste}
      data-testid="simple-note-editor"
      className="fixed inset-0 z-[100] flex flex-col"
      style={{ backgroundColor: 'var(--home-bg)', color: 'var(--home-text-primary)' }}
    >
      <div
        className="border-b safe-area-top shrink-0"
        style={{
          background: 'var(--home-glass-bg)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          borderColor: 'var(--home-divider)',
        }}
      >
        <div className="flex items-center justify-between px-4 sm:px-6 h-14 sm:h-16">
          <button
            type="button"
            onClick={onClose}
            data-testid="simple-note-top-cancel"
            className="min-h-[38px] px-3.5 py-1.5 rounded-full text-sm font-medium transition-colors cursor-pointer"
            style={{
              backgroundColor: 'var(--home-input-bg)',
              border: '1px solid var(--home-border-subtle)',
              color: 'var(--home-text-secondary)',
            }}
          >
            取消
          </button>
          <span className="text-[var(--home-text-primary)] text-sm sm:text-base font-semibold">{entry ? '编辑日记' : '新建日记'}</span>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            data-testid="simple-note-top-save"
            className="min-h-[38px] px-4 py-1.5 rounded-full text-sm font-bold transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
            style={{
              backgroundColor: 'var(--home-btn-primary-bg)',
              color: 'var(--home-btn-primary-fg)',
            }}
          >
            {saving ? '保存中...' : '保存'}
          </button>
        </div>
      </div>

      {hasDraft && (
        <div className="px-4 py-1.5 bg-[var(--home-tag-bg)] border-b border-[var(--home-tag-border)] text-[var(--home-tag-ink)] text-xs text-center shrink-0">
          已自动恢复上次未保存的草稿
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-2xl w-full mx-auto space-y-4">
        <div>
          <label className="text-[var(--home-text-secondary)] text-xs mb-1.5 block font-medium">日期</label>
          <div className="site-focus-shell rounded-xl bg-[var(--home-input-bg)] border border-[var(--home-border-subtle)]">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="site-focus-inner w-full bg-transparent rounded-xl px-3 py-2.5 text-[var(--home-text-primary)] text-base sm:text-sm"
            />
          </div>
        </div>

        <div>
          <label className="text-[var(--home-text-secondary)] text-xs mb-1.5 block font-medium">心情</label>
          <div className="site-focus-shell rounded-xl bg-[var(--home-input-bg)] border border-[var(--home-border-subtle)]">
            <input
              type="text"
              value={mood}
              onChange={(e) => setMood(e.target.value)}
              placeholder="输入表情或颜文字，如 😊 (◕‿◕)"
              maxLength={20}
              className="site-focus-inner w-full bg-transparent rounded-xl px-3 py-2.5 text-[var(--home-text-primary)] text-base sm:text-sm placeholder:text-[var(--home-text-secondary)]/70"
            />
          </div>
        </div>

        <div>
          <label className="text-[var(--home-text-secondary)] text-xs mb-1.5 block font-medium">内容</label>
          <div className="site-focus-shell rounded-xl bg-[var(--home-input-bg)] border border-[var(--home-border-subtle)]">
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="今天发生了什么..."
              className="site-focus-inner w-full h-44 bg-transparent rounded-xl px-3 py-2.5 text-[var(--home-text-primary)] text-base sm:text-sm resize-none placeholder:text-[var(--home-text-secondary)]/70"
            />
          </div>
        </div>

        <div>
          <label className="text-[var(--home-text-secondary)] text-xs mb-1.5 block font-medium">照片</label>
          <PhotoGrid photos={photos} onAdd={handleAddPhotos} onRemove={handleRemovePhoto} />
          <p className="text-[var(--home-text-secondary)] text-xs mt-1.5">💡 在输入框中可直接 Ctrl+V 粘贴图片，也可把图片拖到「+」上</p>
        </div>
      </div>

      {/* 底部统一操作栏（新建与编辑态均常驻，双主题清晰可见） */}
      <div
        className="border-t safe-area-bottom shrink-0"
        style={{
          background: 'var(--home-glass-bg)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          borderColor: 'var(--home-divider)',
        }}
      >
        <div className="max-w-2xl w-full mx-auto px-4 sm:px-6 py-3 flex items-center gap-3">
          {entry && (
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              data-testid="simple-note-editor-delete"
              className="px-4 py-2.5 rounded-xl border border-[var(--home-error-border)] bg-[var(--home-error-bg)] text-[var(--home-error-ink)] text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer shrink-0"
            >
              删除
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            data-testid="simple-note-editor-cancel"
            className="flex-1 sm:flex-none sm:px-6 py-2.5 rounded-xl bg-[var(--home-input-bg)] border border-[var(--home-border-subtle)] text-[var(--home-text-primary)] text-sm font-medium hover:border-[var(--home-accent)] transition-colors cursor-pointer sm:ml-auto"
          >
            取消
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            data-testid="simple-note-editor-save"
            className="flex-1 sm:flex-none sm:px-8 py-2.5 rounded-xl bg-[var(--home-btn-primary-bg)] text-[var(--home-btn-primary-fg)] text-sm font-bold hover:opacity-90 active:scale-[0.99] transition-all disabled:opacity-50 cursor-pointer shadow-sm"
          >
            {saving ? '保存中...' : '保存日记'}
          </button>
        </div>
      </div>

      {showDeleteConfirm && (
        <div
          className="site-modal-backdrop fixed inset-0 z-[110] flex items-center justify-center p-4"
        >
          <div
            className="site-modal-surface rounded-2xl p-6 max-w-sm w-full"
          >
            <p className="text-[var(--home-text-primary)] text-sm font-medium mb-4">确定要删除这条日记吗？</p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 py-2 rounded-xl bg-[var(--home-chip-muted-bg)] border border-[var(--home-border-subtle)] text-[var(--home-text-primary)] text-sm hover:opacity-90 cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => { onDelete(entry!.id); setShowDeleteConfirm(false); }}
                className="flex-1 py-2 rounded-xl bg-[var(--home-error-bg)] border border-[var(--home-error-border)] text-[var(--home-error-ink)] text-sm font-medium hover:opacity-90 cursor-pointer"
              >
                删除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
}

function PhotoViewer({
  photoId,
  onClose,
}: {
  photoId: string;
  onClose: () => void;
}) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let revoke: string | null = null;
    (async () => {
      const blob = await getPhoto(photoId);
      if (blob) {
        const u = URL.createObjectURL(blob);
        revoke = u;
        setUrl(u);
      }
    })();
    return () => { if (revoke) URL.revokeObjectURL(revoke); };
  }, [photoId]);

  if (!url || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[105] flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(10, 15, 28, 0.86)' }}
      onClick={onClose}
    >
      <img src={url} alt="" className="max-w-full max-h-full object-contain rounded-xl" onClick={(e) => e.stopPropagation()} />
      <button
        type="button"
        onClick={onClose}
        className="absolute top-4 right-4 w-10 h-10 rounded-full flex items-center justify-center text-lg cursor-pointer transition-opacity hover:opacity-90"
        style={{ backgroundColor: 'rgba(255, 255, 255, 0.18)', color: '#ffffff' }}
        aria-label="关闭预览"
      >
        ×
      </button>
    </div>,
    document.body
  );
}

export default function SimpleNotePage() {
  useToolHistory('simple-note');
  const [todayDate, setTodayDate] = useState(() => getLocalDateStr());
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [datesWithEntries, setDatesWithEntries] = useState<Set<string>>(new Set());
  const [showMobileCalendar, setShowMobileCalendar] = useState(false);
  const [entries, setEntries] = useState<DiaryEntry[]>([]);
  const [editingEntry, setEditingEntry] = useState<DiaryEntry | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [viewingPhoto, setViewingPhoto] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [filterDate, setFilterDate] = useState<string | null>(null);

  // 客户端挂起及跨午夜切回标签页时，同步真实本地日期，避免 SSR 时区差或隔夜停留在昨天
  useEffect(() => {
    const syncLocalToday = () => {
      const now = new Date();
      const localToday = getLocalDateStr(now);
      setTodayDate((prev) => {
        if (prev !== localToday) {
          setCalendarMonth({ year: now.getFullYear(), month: now.getMonth() });
          return localToday;
        }
        return prev;
      });
    };
    syncLocalToday();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') syncLocalToday();
    };
    window.addEventListener('focus', syncLocalToday);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('focus', syncLocalToday);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const loadDatesWithEntries = useCallback(async () => {
    const dates = await getAllDatesWithEntries();
    setDatesWithEntries(new Set(dates.map(normalizeDateKey)));
  }, []);

  const loadEntries = useCallback(async () => {
    const all = await getAllEntries();
    if (filterDate) {
      const targetKey = normalizeDateKey(filterDate);
      setEntries(all.filter((e) => normalizeDateKey(e.date) === targetKey));
    } else {
      setEntries(all);
    }
  }, [filterDate]);

  useEffect(() => { loadDatesWithEntries(); }, [loadDatesWithEntries]);
  useEffect(() => { loadEntries(); }, [loadEntries]);

  // 浏览器返回键：编辑器打开时先关闭编辑器，不退出工具
  useEffect(() => {
    if (showEditor) {
      window.history.pushState({ editor: true }, '');
      const handlePopState = () => {
        setShowEditor(false);
        setEditingEntry(null);
      };
      window.addEventListener('popstate', handlePopState);
      return () => window.removeEventListener('popstate', handlePopState);
    }
  }, [showEditor]);

  const handleSaveEntry = useCallback(async (
    entry: DiaryEntry,
    photosToAdd: { id: string; thumbnail: string; blob: Blob; width: number; height: number }[],
  ) => {
    if (editingEntry) {
      await deletePhotosByEntryId(editingEntry.id);
    }
    for (const p of photosToAdd) {
      await addPhoto({ id: p.id, entryId: entry.id, blob: p.blob });
    }
    if (editingEntry) {
      await updateEntry(entry);
    } else {
      await addEntry(entry);
    }
    setShowEditor(false);
    setEditingEntry(null);
    await loadEntries();
    await loadDatesWithEntries();
  }, [editingEntry, loadEntries, loadDatesWithEntries]);

  const handleDeleteEntry = useCallback(async (id: string) => {
    localStorage.removeItem(`simple-note-draft-${id}`);
    await deletePhotosByEntryId(id);
    await deleteEntry(id);
    setShowEditor(false);
    setEditingEntry(null);
    await loadEntries();
    await loadDatesWithEntries();
  }, [loadEntries, loadDatesWithEntries]);

  const handleExport = useCallback(async () => {
    try {
      const data = await exportAllData();
      const blob = new Blob([data], { type: 'application/json' });
      const fileName = `简单记备份-${getLocalDateStr()}.json`;

      // 检测是否为移动设备
      const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

      // 移动端优先使用分享功能
      if (isMobile && navigator.share) {
        const file = new File([blob], fileName, { type: 'application/json' });
        try {
          await navigator.share({
            title: '简单记数据备份',
            text: '我的简单记数据备份文件',
            files: [file],
          });
          return;
        } catch {
          // 用户取消分享，降级为下载
        }
      }

      // 降级：直接下载
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.click();
      URL.revokeObjectURL(url);

      if (isMobile) {
        alert('备份文件已保存到"下载"文件夹。\n\n建议：备份后将文件发送到微信或邮箱保存，避免丢失。');
      }
    } catch (err) {
      alert('导出失败：' + (err as Error).message);
    }
  }, []);

  const importFromFile = useCallback(async (file: File) => {
    setImporting(true);
    try {
      const text = await file.text();
      const result = await importAllData(text);

      let message = '导入完成！\n';
      if (result.addedEntries > 0) {
        message += `✓ 新增 ${result.addedEntries} 条日记`;
        if (result.addedPhotos > 0) {
          message += `，${result.addedPhotos} 张照片`;
        }
        message += '\n';
      }
      if (result.skippedEntries > 0) {
        message += `⊘ 跳过 ${result.skippedEntries} 条重复记录\n`;
      }
      if (result.addedEntries === 0 && result.skippedEntries > 0) {
        message += '\n所有数据都已存在，无需导入。';
      }

      alert(message);
      await loadEntries();
      await loadDatesWithEntries();
    } catch (err) {
      alert('导入失败：' + (err as Error).message);
    } finally {
      setImporting(false);
    }
  }, [loadEntries, loadDatesWithEntries]);

  const handleImport = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await importFromFile(file);
    e.target.value = '';
  }, [importFromFile]);

  // 备份文件可直接拖入 / 粘贴；日记编辑弹窗自带图片粘贴，所以弹窗打开时不接管
  const { isDragging, dropProps } = useFileUpload({
    enabled: !showEditor,
    onFiles: (files) => importFromFile(files[0]),
    accept: '.json',
    textHandler: (text) => {
      try {
        JSON.parse(text);
      } catch {
        return false;
      }
      importFromFile(new File([text], 'pasted.json', { type: 'application/json' }));
      return true;
    },
    onReject: (msg) => alert(msg),
  });

  const mobileCalendarTrigger = (
    <button
      type="button"
      onClick={() => setShowMobileCalendar(true)}
      className="md:hidden w-9 h-9 rounded-full inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
      style={{
        backgroundColor: 'var(--home-input-bg)',
        border: '1px solid var(--home-border-subtle)',
        color: 'var(--home-text-primary)',
      }}
      aria-label="打开日历与备份"
      title="日历与备份"
    >
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <rect x="3" y="4" width="18" height="18" rx="2" strokeWidth="2" />
        <path strokeWidth="2" d="M16 2v4M8 2v4M3 10h18" />
      </svg>
    </button>
  );

  return (
    <ToolShell
      title="简单记"
      toolId="simple-note"
      category="life"
      maxWidth="7xl"
      headerExtra={mobileCalendarTrigger}
    >
      <div className="flex gap-6">
        {/* Desktop calendar */}
        <div className="hidden md:block w-[280px] shrink-0 sticky top-24 self-start">
          <CalendarPanel
            selectedDate={filterDate || todayDate}
            todayDate={todayDate}
            onSelectDate={(date) => setFilterDate(date === filterDate ? null : date)}
            calendarMonth={calendarMonth}
            onChangeMonth={setCalendarMonth}
            datesWithEntries={datesWithEntries}
          />
          {/* 备份/恢复按钮 */}
          <div className="mt-4 space-y-2">
            <button
              type="button"
              onClick={handleExport}
              className="w-full py-2.5 rounded-xl bg-[var(--home-input-bg)] border border-[var(--home-border-subtle)] text-[var(--home-text-primary)] text-sm hover:border-[var(--home-accent)] transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              备份数据
            </button>
            <label
              {...dropProps}
              className={`w-full py-2.5 rounded-xl border text-[var(--home-text-primary)] text-sm transition-all flex items-center justify-center gap-2 cursor-pointer ${
                isDragging
                  ? 'border-[var(--home-accent)] bg-[var(--home-tag-bg)] text-[var(--home-accent-ink)]'
                  : 'bg-[var(--home-input-bg)] border-[var(--home-border-subtle)] hover:border-[var(--home-accent)]'
              } ${importing ? 'opacity-50 pointer-events-none' : ''}`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
              {importing ? '导入中...' : isDragging ? '释放以导入' : '恢复数据'}
              <input
                type="file"
                accept=".json"
                className="hidden"
                onChange={handleImport}
                disabled={importing}
              />
            </label>
            <p className="text-[var(--home-text-secondary)] text-xs text-center">可拖拽备份文件到此，或按 Ctrl+V 粘贴</p>
            <button
              type="button"
              onClick={() => setShowHelp(true)}
              className="w-full py-2 rounded-xl text-[var(--home-text-secondary)] text-xs hover:text-[var(--home-accent-ink)] transition-colors flex items-center justify-center gap-1 cursor-pointer"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              使用帮助
            </button>
          </div>
        </div>

        {/* Entry list area */}
        <div className="flex-1 min-w-0">
          {filterDate && (
            <div className="mb-4 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFilterDate(null)}
                className="px-3 py-1.5 rounded-lg bg-[var(--home-chip-muted-bg)] border border-[var(--home-border-subtle)] text-[var(--home-text-primary)] text-xs hover:border-[var(--home-accent)] transition-all cursor-pointer"
              >
                ← 返回全部
              </button>
              <span className="text-[var(--home-text-secondary)] text-xs">正在查看：{formatDate(filterDate)}</span>
            </div>
          )}
          <EntryList
            entries={entries}
            selectedDate={todayDate}
            onEdit={(e) => { setEditingEntry(e); setShowEditor(true); }}
            onNew={() => { setEditingEntry(null); setShowEditor(true); }}
            onPhotoClick={(id) => setViewingPhoto(id)}
            filterDate={filterDate}
          />
        </div>
      </div>

      {/* Mobile calendar overlay */}
      {showMobileCalendar && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[100] md:hidden" data-testid="simple-note-mobile-calendar">
          <div
            className="site-modal-backdrop absolute inset-0"
            onClick={() => setShowMobileCalendar(false)}
          />
          <div
            className="site-modal-surface site-modal-enter absolute bottom-0 left-0 right-0 p-4 rounded-t-3xl max-h-[86vh] overflow-y-auto"
            style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom, 0px))' }}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-[var(--home-text-primary)] font-semibold text-sm">日历与备份</span>
              <button
                type="button"
                onClick={() => setShowMobileCalendar(false)}
                data-testid="simple-note-mobile-calendar-close"
                className="w-9 h-9 rounded-full inline-flex items-center justify-center bg-[var(--home-chip-muted-bg)] border border-[var(--home-border-subtle)] text-[var(--home-text-primary)] text-lg cursor-pointer"
                aria-label="关闭日历抽屉"
              >
                ×
              </button>
            </div>
            <CalendarPanel
              selectedDate={filterDate || todayDate}
              todayDate={todayDate}
              onSelectDate={(d) => { setFilterDate(d === filterDate ? null : d); setShowMobileCalendar(false); }}
              calendarMonth={calendarMonth}
              onChangeMonth={setCalendarMonth}
              datesWithEntries={datesWithEntries}
            />
            {/* 移动端备份/恢复按钮 */}
            <div className="flex gap-2 mt-3">
              <button
                type="button"
                onClick={() => { handleExport(); setShowMobileCalendar(false); }}
                className="flex-1 py-2.5 rounded-xl bg-[var(--home-input-bg)] border border-[var(--home-border-subtle)] text-[var(--home-text-primary)] text-sm hover:border-[var(--home-accent)] transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                备份
              </button>
              <label
                {...dropProps}
                className={`flex-1 py-2.5 rounded-xl border text-[var(--home-text-primary)] text-sm transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  isDragging
                    ? 'border-[var(--home-accent)] bg-[var(--home-tag-bg)] text-[var(--home-accent-ink)]'
                    : 'bg-[var(--home-input-bg)] border-[var(--home-border-subtle)]'
                } ${importing ? 'opacity-50 pointer-events-none' : ''}`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                </svg>
                {importing ? '导入中...' : isDragging ? '释放以导入' : '恢复'}
                <input
                  type="file"
                  accept=".json"
                  className="hidden"
                  onChange={(e) => { handleImport(e); setShowMobileCalendar(false); }}
                  disabled={importing}
                />
              </label>
              <button
                type="button"
                onClick={() => { setShowMobileCalendar(false); setShowHelp(true); }}
                className="py-2.5 px-3 rounded-xl bg-[var(--home-input-bg)] border border-[var(--home-border-subtle)] text-[var(--home-text-primary)] text-sm hover:border-[var(--home-accent)] transition-all cursor-pointer"
                aria-label="使用帮助"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Mobile FAB */}
      <button
        type="button"
        onClick={() => { setEditingEntry(null); setShowEditor(true); }}
        className="md:hidden fixed z-30 w-14 h-14 rounded-full bg-[var(--home-btn-primary-bg)] text-[var(--home-btn-primary-fg)] text-2xl flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 transition-all cursor-pointer"
        // bottom 用 6rem 而非 1.5rem：让开右下角的全局客服气泡（bottom-6 right-6，z-40）。
        // 本按钮是 z-30，若仍放在 1.5rem 会被气泡整个盖住，手机上无法新建条目。
        style={{ bottom: 'calc(6rem + env(safe-area-inset-bottom, 0px))', right: 'calc(1.5rem + env(safe-area-inset-right, 0px))' }}
        aria-label="新建日记"
      >
        +
      </button>

      {showEditor && (
        <EntryEditor
          entry={editingEntry}
          selectedDate={filterDate || getLocalDateStr()}
          onSave={handleSaveEntry}
          onDelete={handleDeleteEntry}
          onClose={() => { setShowEditor(false); setEditingEntry(null); }}
        />
      )}
      {viewingPhoto && (
        <PhotoViewer photoId={viewingPhoto} onClose={() => setViewingPhoto(null)} />
      )}

      {/* 帮助弹窗 */}
      {showHelp && typeof document !== 'undefined' && createPortal(
        <div
          className="site-modal-backdrop fixed inset-0 z-[105] flex items-center justify-center p-4"
          data-testid="simple-note-help-modal"
          onClick={() => setShowHelp(false)}
        >
          <div
            className="site-modal-surface rounded-2xl max-w-md w-full max-h-[82vh] overflow-y-auto p-5 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-[var(--home-text-primary)] font-semibold text-lg">数据备份与恢复</h2>
              <button
                type="button"
                onClick={() => setShowHelp(false)}
                data-testid="simple-note-help-close"
                className="w-9 h-9 rounded-full inline-flex items-center justify-center bg-[var(--home-chip-muted-bg)] border border-[var(--home-border-subtle)] text-[var(--home-text-primary)] hover:opacity-85 cursor-pointer"
                aria-label="关闭帮助"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-4 text-sm">
              <div>
                <h3 className="text-[var(--home-accent-ink)] font-semibold mb-1.5">为什么要备份？</h3>
                <p className="text-[var(--home-text-secondary)]">数据保存在浏览器中，清除浏览器数据、换设备或换浏览器都会导致数据丢失。定期备份可以保护你的日记。</p>
              </div>

              <div>
                <h3 className="text-[var(--home-accent-ink)] font-semibold mb-1.5">如何备份？</h3>
                <ol className="text-[var(--home-text-secondary)] space-y-2 list-decimal pl-4">
                  <li>点击「备份数据」按钮</li>
                  <li>
                    <strong className="text-[var(--home-text-primary)]">手机端：</strong>会弹出分享选项，可以选择发送到「微信」「邮件」或「保存到文件」
                  </li>
                  <li>
                    <strong className="text-[var(--home-text-primary)]">电脑端：</strong>会自动下载一个 JSON 文件
                  </li>
                  <li>建议将备份文件保存到微信收藏、邮箱或云盘</li>
                </ol>
              </div>

              <div>
                <h3 className="text-[var(--home-accent-ink)] font-semibold mb-1.5">如何恢复？</h3>
                <ol className="text-[var(--home-text-secondary)] space-y-2 list-decimal pl-4">
                  <li>点击「恢复数据」按钮</li>
                  <li>选择之前备份的 JSON 文件</li>
                  <li>
                    系统会自动合并数据：
                    <br />
                    <span>- 新记录会添加进来</span>
                    <br />
                    <span>- 已存在的记录会跳过，不会重复</span>
                  </li>
                </ol>
              </div>

              <div>
                <h3 className="text-[var(--home-accent-ink)] font-semibold mb-1.5">手机端找不到备份文件？</h3>
                <ul className="text-[var(--home-text-secondary)] space-y-1 list-disc pl-4">
                  <li>备份时优先使用「分享」功能，直接发送到微信或邮箱</li>
                  <li>如果选择下载，文件保存在「文件管理 → 下载」文件夹</li>
                  <li>
                    文件名格式：
                    <code className="bg-[var(--home-tag-bg)] text-[var(--home-tag-ink)] border border-[var(--home-tag-border)] px-1.5 py-0.5 rounded text-xs">
                      简单记备份-日期.json
                    </code>
                  </li>
                </ul>
              </div>

              <div className="pt-2 border-t" style={{ borderColor: 'var(--home-divider)' }}>
                <p className="text-[var(--home-text-secondary)] text-xs">建议每周备份一次，或在重要记录后立即备份。</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowHelp(false)}
              className="w-full mt-4 py-2.5 rounded-xl bg-[var(--home-btn-primary-bg)] text-[var(--home-btn-primary-fg)] text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
            >
              我知道了
            </button>
          </div>
        </div>,
        document.body
      )}
    </ToolShell>
  );
}
