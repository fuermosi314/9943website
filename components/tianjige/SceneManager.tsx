'use client';

import { useState, useRef } from 'react';
import { Scene } from '@/lib/tianjige-db';
import { useFileUpload } from '@/lib/useFileUpload';

interface SceneManagerProps {
  show: boolean;
  scenes: Scene[];
  newSceneName: string;
  newSceneEmoji: string;
  newSceneRoomSize: number;
  newSceneRoomWidth: number;
  newSceneRoomDepth: number;
  editSceneName: string;
  editSceneEmoji: string;
  editSceneRoomSize: number;
  editSceneRoomWidth: number;
  editSceneRoomDepth: number;
  editingSceneId: string | null;
  showSceneEditor: boolean;
  onClose: () => void;
  onAddScene: () => Promise<void>;
  onDeleteScene: (sceneId: string) => Promise<void>;
  onCopyScene: (scene: Scene) => void;
  onSaveSceneEdit: () => Promise<void>;
  onOpenSceneEditor: (scene: Scene) => void;
  onCloseSceneEditor: () => void;
  onExport: () => Promise<void>;
  onImport: (file: File, mode: 'merge' | 'replace') => Promise<void>;
  setNewSceneName: (name: string) => void;
  setNewSceneEmoji: (emoji: string) => void;
  setNewSceneRoomSize: (size: number) => void;
  setNewSceneRoomWidth: (width: number) => void;
  setNewSceneRoomDepth: (depth: number) => void;
  setEditSceneName: (name: string) => void;
  setEditSceneEmoji: (emoji: string) => void;
  setEditSceneRoomSize: (size: number) => void;
  setEditSceneRoomWidth: (width: number) => void;
  setEditSceneRoomDepth: (depth: number) => void;
}

export default function SceneManager({
  show, scenes, newSceneName, newSceneEmoji, newSceneRoomSize, newSceneRoomWidth, newSceneRoomDepth,
  editSceneName, editSceneEmoji, editSceneRoomSize, editSceneRoomWidth, editSceneRoomDepth, editingSceneId, showSceneEditor,
  onClose, onAddScene, onDeleteScene, onCopyScene, onSaveSceneEdit,
  onOpenSceneEditor, onCloseSceneEditor, onExport, onImport,
  setNewSceneName, setNewSceneEmoji, setNewSceneRoomSize, setNewSceneRoomWidth, setNewSceneRoomDepth,
  setEditSceneName, setEditSceneEmoji, setEditSceneRoomSize, setEditSceneRoomWidth, setEditSceneRoomDepth,
}: SceneManagerProps) {
  const [showExportConfirm, setShowExportConfirm] = useState(false);
  const [showImportMode, setShowImportMode] = useState(false);
  const [pendingImportFile, setPendingImportFile] = useState<File | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 拖入或粘贴的 .json 直接进导入模式选择，复用原有流程
  const { isDragging, dropProps } = useFileUpload({
    enabled: show,
    onFiles: (files) => {
      setPendingImportFile(files[0]);
      setShowImportMode(true);
    },
    accept: '.json',
    textHandler: (text) => {
      try {
        JSON.parse(text);
      } catch {
        return false;
      }
      setPendingImportFile(new File([text], 'pasted.json', { type: 'application/json' }));
      setShowImportMode(true);
      return true;
    },
    onReject: (msg) => showFeedback('error', msg),
  });

  if (!show) return null;

  const showFeedback = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 2000);
  };

  const handleExportConfirm = async () => {
    setShowExportConfirm(false);
    await onExport();
    showFeedback('success', '已下载到本地');
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPendingImportFile(file);
      setShowImportMode(true);
    }
    // 重置 input 以便重复选择同一文件
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleImportConfirm = async (mode: 'merge' | 'replace') => {
    if (!pendingImportFile) return;
    setShowImportMode(false);
    try {
      await onImport(pendingImportFile, mode);
      showFeedback('success', '导入成功');
    } catch {
      showFeedback('error', '导入失败');
    }
    setPendingImportFile(null);
  };

  return (
    <>
      {/* Scene Manager Modal */}
      <div
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center backdrop-blur-sm sm:p-4"
        style={{ backgroundColor: 'var(--home-modal-backdrop)' }}
        onClick={onClose}
      >
        <div
          className="rounded-t-2xl sm:rounded-2xl border w-full max-w-lg max-h-[78vh] overflow-y-auto p-4 shadow-2xl"
          style={{ backgroundColor: 'var(--home-modal-bg)', borderColor: 'var(--home-border-strong)' }}
          onClick={e => e.stopPropagation()}
        >
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-[var(--home-text-primary)] font-bold">场景管理</h3>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center bg-[var(--home-chip-muted-bg)] text-[var(--home-text-secondary)] hover:text-[var(--home-text-primary)] text-xl cursor-pointer"
              aria-label="关闭场景管理"
            >
              &times;
            </button>
          </div>

          {/* Scene list */}
          <div className="space-y-2 mb-4">
            {[...scenes].sort((a, b) => a.sortOrder - b.sortOrder).map(scene => (
              <div key={scene.id} className="glass-card p-3 rounded-xl flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xl shrink-0">{scene.emoji}</span>
                  <span className="text-[var(--home-text-primary)] font-medium truncate">{scene.name}</span>
                  {!scene.isCustom && <span className="text-[var(--home-text-secondary)] text-xs shrink-0">(预设)</span>}
                </div>
                <div className="flex gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenSceneEditor(scene)}
                    className="px-2 py-1 text-[var(--home-text-secondary)] hover:text-[var(--home-text-primary)] hover:bg-[var(--home-chip-muted-bg)] rounded text-xs cursor-pointer"
                  >
                    编辑
                  </button>
                  <button
                    type="button"
                    onClick={() => onCopyScene(scene)}
                    className="px-2 py-1 text-[var(--home-text-secondary)] hover:text-[var(--home-text-primary)] hover:bg-[var(--home-chip-muted-bg)] rounded text-xs cursor-pointer"
                  >
                    复制
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteScene(scene.id)}
                    className="px-2 py-1 text-[var(--home-error-ink)] hover:bg-[var(--home-error-bg)] rounded text-xs cursor-pointer"
                  >
                    删除
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Add new scene */}
          <div className="border-t pt-4" style={{ borderColor: 'var(--home-divider)' }}>
            <h4 className="text-[var(--home-text-secondary)] text-xs mb-2 font-medium">添加新场景</h4>
            <div className="flex gap-2 mb-2">
              <div className="flex-1 site-focus-shell rounded-xl bg-[var(--home-input-bg)] border border-[var(--home-border-subtle)]">
                <input
                  type="text"
                  placeholder="场景名称"
                  value={newSceneName}
                  onChange={e => setNewSceneName(e.target.value)}
                  className="site-focus-inner w-full bg-transparent rounded-xl px-3 py-2 text-[var(--home-text-primary)] text-base sm:text-sm placeholder:text-[var(--home-text-secondary)]/70"
                />
              </div>
              <div className="w-14 site-focus-shell rounded-xl bg-[var(--home-input-bg)] border border-[var(--home-border-subtle)]">
                <input
                  type="text"
                  placeholder="🏠"
                  value={newSceneEmoji}
                  maxLength={2}
                  onChange={e => setNewSceneEmoji(e.target.value)}
                  className="site-focus-inner w-full bg-transparent rounded-xl px-2 py-2 text-[var(--home-text-primary)] text-base sm:text-sm text-center"
                />
              </div>
              <button
                type="button"
                onClick={onAddScene}
                className="px-4 py-2 bg-[var(--home-btn-primary-bg)] text-[var(--home-btn-primary-fg)] hover:opacity-90 rounded-xl text-sm font-medium transition-opacity whitespace-nowrap cursor-pointer"
              >
                添加
              </button>
            </div>
            <div className="flex gap-2 items-center flex-wrap">
              <span className="text-[var(--home-text-secondary)] text-xs">房间:</span>
              {[
                { value: 3, label: '小 (3x3)' },
                { value: 5, label: '中 (5x5)' },
                { value: 7, label: '大 (7x7)' },
              ].map(opt => (
                <button
                  type="button"
                  key={opt.value}
                  onClick={() => { setNewSceneRoomSize(opt.value); setNewSceneRoomWidth(opt.value); setNewSceneRoomDepth(opt.value); }}
                  className={`px-2 py-1 rounded-lg text-xs transition-colors cursor-pointer ${
                    newSceneRoomWidth === opt.value && newSceneRoomDepth === opt.value
                      ? 'bg-[var(--home-btn-primary-bg)] text-[var(--home-btn-primary-fg)] font-medium'
                      : 'bg-[var(--home-chip-muted-bg)] border border-[var(--home-border-subtle)] text-[var(--home-text-secondary)] hover:text-[var(--home-text-primary)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
              <div className="flex items-center gap-1">
                <div className="w-14 site-focus-shell rounded-lg bg-[var(--home-input-bg)] border border-[var(--home-border-subtle)]">
                  <input
                    type="number"
                    min={2}
                    max={20}
                    step={1}
                    value={newSceneRoomWidth}
                    onChange={e => {
                      const v = Math.max(2, Math.min(20, Number(e.target.value) || 2));
                      setNewSceneRoomWidth(v);
                      setNewSceneRoomSize(v);
                    }}
                    className="site-focus-inner w-full bg-transparent rounded-lg px-2 py-1 text-[var(--home-text-primary)] text-xs text-center"
                  />
                </div>
                <span className="text-[var(--home-text-secondary)] text-xs">×</span>
                <div className="w-14 site-focus-shell rounded-lg bg-[var(--home-input-bg)] border border-[var(--home-border-subtle)]">
                  <input
                    type="number"
                    min={2}
                    max={20}
                    step={1}
                    value={newSceneRoomDepth}
                    onChange={e => {
                      const v = Math.max(2, Math.min(20, Number(e.target.value) || 2));
                      setNewSceneRoomDepth(v);
                    }}
                    className="site-focus-inner w-full bg-transparent rounded-lg px-2 py-1 text-[var(--home-text-primary)] text-xs text-center"
                  />
                </div>
                <span className="text-[var(--home-text-secondary)] text-xs">米</span>
              </div>
            </div>
          </div>

          {/* Import/Export */}
          <div className="border-t pt-4 mt-4 space-y-2" style={{ borderColor: 'var(--home-divider)' }}>
            <button
              type="button"
              onClick={() => setShowExportConfirm(true)}
              className="w-full py-3 bg-[var(--home-tag-bg)] hover:opacity-90 border border-[var(--home-tag-border)] text-[var(--home-tag-ink)] rounded-xl font-medium transition-opacity flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>📤</span> 导出全部数据
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              {...dropProps}
              className={`w-full py-3 border rounded-xl font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer ${
                isDragging
                  ? 'bg-[var(--home-tag-bg)] border-[var(--home-accent)] text-[var(--home-accent-ink)]'
                  : 'bg-[var(--home-chip-muted-bg)] hover:border-[var(--home-accent)] border-[var(--home-border-subtle)] text-[var(--home-text-primary)]'
              }`}
            >
              <span>📥</span> {isDragging ? '释放以导入' : '导入数据'}
            </button>
            <p className="text-[var(--home-text-secondary)] text-xs text-center">可拖拽文件到此，或按 Ctrl+V 粘贴</p>
            <input ref={fileInputRef} type="file" accept=".json" className="hidden" onChange={handleFileSelect} />
          </div>

          {/* Help section */}
          <div className="border-t pt-4 mt-4" style={{ borderColor: 'var(--home-divider)' }}>
            <button
              type="button"
              onClick={() => setShowHelp(!showHelp)}
              className="w-full flex items-center justify-between text-[var(--home-text-secondary)] hover:text-[var(--home-text-primary)] text-sm transition-colors cursor-pointer"
            >
              <span>📖 使用帮助</span>
              <span className="text-xs">{showHelp ? '收起' : '展开'}</span>
            </button>
            {showHelp && (
              <div className="mt-3 space-y-4 text-[var(--home-text-secondary)] text-xs leading-relaxed">
                <div>
                  <h5 className="text-[var(--home-text-primary)] font-medium mb-1">快速上手</h5>
                  <ol className="list-decimal list-inside space-y-1 pl-1">
                    <li>点击底部"+ 添加家具"按钮，选择家具类型</li>
                    <li>点击家具查看物品，点头部按钮编辑/移动/删除；也可长按家具（手机）或右键点家具（电脑）直接打开编辑</li>
                    <li>使用搜索栏查找跨场景物品</li>
                    <li>右上角切换上帝视角（2.5D模式）</li>
                  </ol>
                </div>
                <div>
                  <h5 className="text-[var(--home-text-primary)] font-medium mb-1">视角操作</h5>
                  <ul className="space-y-1 pl-1">
                    <li>自由视角：鼠标拖拽旋转，滚轮缩放</li>
                    <li>上帝视角：拖拽/方向键平移，滚轮/双指缩放</li>
                    <li>上帝视角：右下角按钮旋转视角方向</li>
                  </ul>
                </div>
                <div>
                  <h5 className="text-[var(--home-text-primary)] font-medium mb-1">数据管理</h5>
                  <ul className="space-y-1 pl-1">
                    <li>导出：下载 JSON 备份文件到手机/电脑</li>
                    <li>导入：选择之前导出的 JSON 文件恢复数据</li>
                    <li>建议定期导出备份，防止数据丢失</li>
                  </ul>
                </div>
                <div>
                  <h5 className="text-[var(--home-text-primary)] font-medium mb-1">手机端操作</h5>
                  <ul className="space-y-1 pl-1">
                    <li>自由视角：单指拖拽旋转，双指缩放</li>
                    <li>上帝视角：拖拽平移，双指缩放</li>
                    <li>点击家具查看物品和操作按钮，长按家具可直接编辑</li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Export confirmation */}
      {showExportConfirm && (
        <div
          className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center backdrop-blur-sm sm:p-4"
          style={{ backgroundColor: 'var(--home-modal-backdrop)' }}
        >
          <div
            className="rounded-t-2xl sm:rounded-2xl w-full sm:max-w-sm border shadow-2xl"
            style={{ backgroundColor: 'var(--home-modal-bg)', borderColor: 'var(--home-border-strong)' }}
          >
            <div className="p-5">
              <h3 className="text-[var(--home-text-primary)] text-lg font-bold mb-2">导出全部数据</h3>
              <p className="text-[var(--home-text-secondary)] text-sm mb-1">将导出一个 JSON 文件，包含所有场景和物品数据。</p>
              <p className="text-[var(--home-text-secondary)] text-sm mb-4">
                文件名格式：<span className="text-[var(--home-text-primary)] font-medium">天机阁-备份-YYYY-MM-DD.json</span>
              </p>
            </div>
            <div className="p-5 border-t flex gap-3" style={{ borderColor: 'var(--home-divider)' }}>
              <button
                type="button"
                onClick={handleExportConfirm}
                className="flex-1 py-2 bg-[var(--home-btn-primary-bg)] text-[var(--home-btn-primary-fg)] hover:opacity-90 rounded-xl text-sm font-medium transition-opacity cursor-pointer"
              >
                确认导出
              </button>
              <button
                type="button"
                onClick={() => setShowExportConfirm(false)}
                className="px-6 py-2 bg-[var(--home-chip-muted-bg)] border border-[var(--home-border-subtle)] text-[var(--home-text-primary)] rounded-xl text-sm transition-colors cursor-pointer"
              >
                取消
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Import mode selection */}
      {showImportMode && (
        <div
          className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center backdrop-blur-sm sm:p-4"
          style={{ backgroundColor: 'var(--home-modal-backdrop)' }}
        >
          <div
            className="rounded-t-2xl sm:rounded-2xl w-full sm:max-w-sm border shadow-2xl"
            style={{ backgroundColor: 'var(--home-modal-bg)', borderColor: 'var(--home-border-strong)' }}
          >
            <div className="p-5">
              <h3 className="text-[var(--home-text-primary)] text-lg font-bold mb-2">选择导入模式</h3>
              <p className="text-[var(--home-text-secondary)] text-sm mb-4">请选择如何导入数据：</p>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => handleImportConfirm('merge')}
                  className="w-full p-3 bg-[var(--home-chip-muted-bg)] hover:border-[var(--home-accent)] border border-[var(--home-border-subtle)] rounded-xl text-left transition-colors cursor-pointer"
                >
                  <div className="text-[var(--home-text-primary)] font-medium text-sm">合并模式</div>
                  <div className="text-[var(--home-text-secondary)] text-xs mt-1">保留现有数据，同名场景会被覆盖</div>
                </button>
                <button
                  type="button"
                  onClick={() => handleImportConfirm('replace')}
                  className="w-full p-3 bg-[var(--home-error-bg)] hover:opacity-90 border border-[var(--home-error-border)] rounded-xl text-left transition-opacity cursor-pointer"
                >
                  <div className="text-[var(--home-error-ink)] font-medium text-sm">⚠️ 替换模式</div>
                  <div className="text-[var(--home-error-ink)] opacity-85 text-xs mt-1">清空所有现有数据，只保留导入的数据</div>
                </button>
              </div>
            </div>
            <div className="p-5 border-t" style={{ borderColor: 'var(--home-divider)' }}>
              <button
                type="button"
                onClick={() => { setShowImportMode(false); setPendingImportFile(null); }}
                className="w-full py-2 bg-[var(--home-chip-muted-bg)] border border-[var(--home-border-subtle)] text-[var(--home-text-primary)] rounded-xl text-sm transition-colors cursor-pointer"
              >
                取消
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Feedback toast */}
      {feedback && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[70]">
          <div
            className={`px-4 py-2 rounded-xl text-sm font-medium shadow-lg border ${
              feedback.type === 'success'
                ? 'bg-[var(--home-btn-primary-bg)] text-[var(--home-btn-primary-fg)] border-transparent'
                : 'bg-[var(--home-error-bg)] text-[var(--home-error-ink)] border-[var(--home-error-border)]'
            }`}
          >
            {feedback.text}
          </div>
        </div>
      )}

      {/* Scene Editor Modal */}
      {showSceneEditor && editingSceneId && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center backdrop-blur-sm sm:p-4"
          style={{ backgroundColor: 'var(--home-modal-backdrop)' }}
        >
          <div
            className="rounded-t-2xl sm:rounded-2xl w-full sm:max-w-sm border shadow-2xl"
            style={{ backgroundColor: 'var(--home-modal-bg)', borderColor: 'var(--home-border-strong)' }}
          >
            <div
              className="p-5 border-b flex items-center justify-between"
              style={{ borderColor: 'var(--home-divider)' }}
            >
              <h3 className="text-[var(--home-text-primary)] text-lg font-bold">编辑场景</h3>
              <button
                type="button"
                onClick={onCloseSceneEditor}
                className="w-8 h-8 rounded-full flex items-center justify-center bg-[var(--home-chip-muted-bg)] text-[var(--home-text-secondary)] hover:text-[var(--home-text-primary)] text-xl cursor-pointer"
                aria-label="关闭编辑场景"
              >
                &times;
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="text-[var(--home-text-secondary)] text-sm mb-1 block font-medium">场景名称</label>
                <div className="site-focus-shell rounded-xl bg-[var(--home-input-bg)] border border-[var(--home-border-subtle)]">
                  <input
                    type="text"
                    value={editSceneName}
                    onChange={e => setEditSceneName(e.target.value)}
                    className="site-focus-inner w-full bg-transparent rounded-xl px-3 py-2 text-[var(--home-text-primary)] text-base sm:text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="text-[var(--home-text-secondary)] text-sm mb-1 block font-medium">图标</label>
                <div className="w-20 site-focus-shell rounded-xl bg-[var(--home-input-bg)] border border-[var(--home-border-subtle)]">
                  <input
                    type="text"
                    value={editSceneEmoji}
                    maxLength={2}
                    onChange={e => setEditSceneEmoji(e.target.value)}
                    className="site-focus-inner w-full bg-transparent rounded-xl px-3 py-2 text-[var(--home-text-primary)] text-base sm:text-sm text-center"
                  />
                </div>
              </div>
              <div>
                <label className="text-[var(--home-text-secondary)] text-sm mb-2 block font-medium">房间大小</label>
                <div className="flex gap-2 items-center flex-wrap">
                  {[
                    { value: 3, label: '小 (3x3)' },
                    { value: 5, label: '中 (5x5)' },
                    { value: 7, label: '大 (7x7)' },
                  ].map(opt => (
                    <button
                      type="button"
                      key={opt.value}
                      onClick={() => { setEditSceneRoomSize(opt.value); setEditSceneRoomWidth(opt.value); setEditSceneRoomDepth(opt.value); }}
                      className={`px-3 py-1.5 rounded-lg text-sm transition-colors cursor-pointer ${
                        editSceneRoomWidth === opt.value && editSceneRoomDepth === opt.value
                          ? 'bg-[var(--home-btn-primary-bg)] text-[var(--home-btn-primary-fg)] font-medium'
                          : 'bg-[var(--home-chip-muted-bg)] border border-[var(--home-border-subtle)] text-[var(--home-text-secondary)] hover:text-[var(--home-text-primary)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                  <div className="flex items-center gap-1">
                    <div className="w-16 site-focus-shell rounded-lg bg-[var(--home-input-bg)] border border-[var(--home-border-subtle)]">
                      <input
                        type="number"
                        min={2}
                        max={20}
                        step={1}
                        value={editSceneRoomWidth}
                        onChange={e => {
                          const v = Math.max(2, Math.min(20, Number(e.target.value) || 2));
                          setEditSceneRoomWidth(v);
                          setEditSceneRoomSize(v);
                        }}
                        className="site-focus-inner w-full bg-transparent rounded-lg px-2 py-1.5 text-[var(--home-text-primary)] text-sm text-center"
                      />
                    </div>
                    <span className="text-[var(--home-text-secondary)] text-sm">×</span>
                    <div className="w-16 site-focus-shell rounded-lg bg-[var(--home-input-bg)] border border-[var(--home-border-subtle)]">
                      <input
                        type="number"
                        min={2}
                        max={20}
                        step={1}
                        value={editSceneRoomDepth}
                        onChange={e => {
                          const v = Math.max(2, Math.min(20, Number(e.target.value) || 2));
                          setEditSceneRoomDepth(v);
                        }}
                        className="site-focus-inner w-full bg-transparent rounded-lg px-2 py-1.5 text-[var(--home-text-primary)] text-sm text-center"
                      />
                    </div>
                    <span className="text-[var(--home-text-secondary)] text-sm">米</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="p-5 border-t flex gap-3" style={{ borderColor: 'var(--home-divider)' }}>
              <button
                type="button"
                onClick={onSaveSceneEdit}
                className="flex-1 py-2 bg-[var(--home-btn-primary-bg)] text-[var(--home-btn-primary-fg)] hover:opacity-90 rounded-xl text-sm font-medium transition-opacity cursor-pointer"
              >
                保存
              </button>
              <button
                type="button"
                onClick={onCloseSceneEditor}
                className="px-6 py-2 bg-[var(--home-chip-muted-bg)] border border-[var(--home-border-subtle)] text-[var(--home-text-primary)] rounded-xl text-sm transition-colors cursor-pointer"
              >
                取消
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
