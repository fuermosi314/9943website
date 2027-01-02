'use client';

import { useEffect, useMemo } from 'react';
import { useTianjigeState } from './useTianjigeState';
import SearchBar from './SearchBar';
import SceneManager from './SceneManager';
import FurniturePicker from './FurniturePicker';
import FurnitureEditor from './FurnitureEditor';
import ItemPanel from './ItemPanel';
import ItemEditor from './ItemEditor';
import StatsPanel from './StatsPanel';
import RotationButtons from './RotationButtons';
import ConfirmDialog from './ConfirmDialog';
import Toast from './Toast';
import FirstGuide from './FirstGuide';

export default function Scene3D() {
  const state = useTianjigeState();
  const isTouchDevice = useMemo(() => typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0), []);

  // ── 键盘快捷键 ─────────────────────────────────────────────
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Esc: 按优先级关闭弹窗
      if (e.key === 'Escape') {
        if (state.showFurnitureEditor) {
          state.setShowFurnitureEditor(false);
          state.setEditingFurniture(null);
        } else if (state.showItemEditor) {
          state.setShowItemEditor(false);
          state.setEditingItem(null);
        } else if (state.showItemPanel) {
          state.setShowItemPanel(false);
        } else if (state.showFurniturePicker) {
          state.setShowFurniturePicker(false);
        } else if (state.showSceneManager) {
          state.setShowSceneManager(false);
        } else if (state.showStats) {
          state.setShowStats(false);
        }
        return;
      }

      // Delete: 删除选中的家具
      if (e.key === 'Delete' && state.selectedFurniture && !state.showFurnitureEditor && !state.showItemEditor) {
        state.handleDeleteFurnitureConfirm(state.selectedFurniture);
        state.setShowItemPanel(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [state]);

  return (
    <div className="relative w-full h-[calc(100vh-3.5rem)] sm:h-[calc(100vh-4rem)]">
      {/* Loading overlay */}
      {state.loading && (
        <div
          className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3"
          style={{ backgroundColor: 'var(--home-bg)' }}
        >
          <div className="w-8 h-8 border-2 border-[var(--home-border-strong)] border-t-[var(--home-accent)] rounded-full animate-spin" />
          <p className="text-[var(--home-text-secondary)] text-sm">加载中...</p>
        </div>
      )}

      {/* Backup reminder */}
      {state.showBackupReminder && (
        <div className="absolute top-14 left-0 right-0 z-30 bg-[var(--home-tag-bg)] border-b border-[var(--home-tag-border)] px-4 py-2 flex items-center justify-between backdrop-blur-md">
          <span className="text-[var(--home-tag-ink)] text-sm font-medium">建议导出备份数据，防止数据丢失</span>
          <div className="flex gap-3">
            <button type="button" onClick={state.handleExport} className="text-[var(--home-accent-ink)] text-sm font-medium underline cursor-pointer">立即备份</button>
            <button type="button" onClick={() => state.setShowBackupReminder(false)} className="text-[var(--home-text-secondary)] text-sm cursor-pointer">忽略</button>
          </div>
        </div>
      )}

      {/* Three.js canvas container (immersive dark 3D space + native cursor yield) */}
      <div
        ref={state.containerRef}
        className="native-cursor w-full h-full"
        data-native-cursor="true"
        data-testid="tianjige-canvas-container"
        style={{ touchAction: 'none', backgroundColor: '#0e1320' }}
        onPointerDown={state.handlePointerDown}
        onPointerMove={state.handlePointerMove}
        onContextMenu={(e) => e.preventDefault()}
        onPointerUp={state.handlePointerUp}
        onPointerLeave={state.handlePointerLeave}
        onPointerCancel={state.handlePointerLeave}
      />

      {/* Top bar: search + camera toggle + scene switcher */}
      <div className="absolute top-2.5 left-2.5 right-2.5 z-10 flex items-center gap-1.5">
        {/* Search bar - 限制宽度 */}
        <div className="flex-1 min-w-0 max-w-[60%]">
          <SearchBar
            searchQuery={state.searchQuery}
            searchResults={state.searchResults}
            onSearch={state.handleSearch}
            onSelect={state.handleSearchSelect}
          />
        </div>
        {/* Camera toggle */}
        <button
          type="button"
          onClick={state.toggleCameraMode}
          className="w-9 h-9 flex items-center justify-center rounded-xl border hover:border-[var(--home-accent)] transition-colors shrink-0 text-sm cursor-pointer shadow-sm"
          style={{
            background: 'var(--home-glass-bg)',
            borderColor: 'var(--home-glass-border)',
            color: 'var(--home-text-primary)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
          }}
          title={state.cameraMode === 'orbit' ? '切换到上帝视角' : '切换到自由视角'}
          aria-label={state.cameraMode === 'orbit' ? '切换到上帝视角' : '切换到自由视角'}
        >
          {state.cameraMode === 'orbit' ? '🔭' : '⬇️'}
        </button>
        {/* Scene switcher */}
        <select
          value={state.activeSceneId}
          onChange={state.handleSceneChange}
          className="rounded-xl border px-2.5 py-2 text-xs shadow-sm focus:outline-none shrink-0 max-w-[100px]"
          style={{
            background: 'var(--home-glass-bg)',
            borderColor: 'var(--home-glass-border)',
            color: 'var(--home-text-primary)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
          }}
          aria-label="切换房间场景"
        >
          {state.scenes.map((s) => (
            <option key={s.id} value={s.id}>
              {s.emoji} {s.name}
            </option>
          ))}
        </select>
      </div>

      {/* Save status - below top bar */}
      <div className="absolute top-14 left-1/2 -translate-x-1/2 z-10">
        {state.saveStatus === 'saving' && (
          <span
            className="text-xs px-2.5 py-1 rounded-full border backdrop-blur-md"
            style={{ background: 'var(--home-glass-bg)', borderColor: 'var(--home-glass-border)', color: 'var(--home-text-secondary)' }}
          >
            保存中...
          </span>
        )}
        {state.saveStatus === 'saved' && (
          <span
            className="text-xs px-2.5 py-1 rounded-full border backdrop-blur-md font-medium"
            style={{ background: 'var(--home-glass-bg)', borderColor: 'var(--home-glass-border)', color: 'var(--home-accent-ink)' }}
          >
            已保存
          </span>
        )}
        {state.saveStatus === 'unsaved' && (
          <span
            className="text-xs px-2.5 py-1 rounded-full border backdrop-blur-md font-medium"
            style={{ background: 'var(--home-error-bg)', borderColor: 'var(--home-error-border)', color: 'var(--home-error-ink)' }}
          >
            未保存
          </span>
        )}
      </div>

      {/* Move mode indicator */}
      {state.isMovingFurniture && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 z-20 bg-[var(--home-btn-primary-bg)] text-[var(--home-btn-primary-fg)] px-3 py-1.5 rounded-xl text-xs font-medium shadow-lg flex items-center gap-2 whitespace-nowrap">
          <span>拖拽移动家具中</span>
          <RotationButtons onRotate={state.rotateMovingFurniture} size="sm" />
          <button
            type="button"
            onClick={state.resetMovingFurnitureRotation}
            className="px-2 py-1 rounded-lg text-xs transition-opacity hover:opacity-85 cursor-pointer"
            style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}
            title="重置角度"
          >
            ↩
          </button>
          <button
            type="button"
            onClick={state.stopMoveMode}
            className="px-2 py-1 rounded-lg text-xs transition-opacity hover:opacity-85 cursor-pointer"
            style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}
          >
            完成
          </button>
        </div>
      )}

      {/* Top-down rotation buttons */}
      {state.cameraMode === 'topdown' && !state.isMovingFurniture && (
        <div className="absolute bottom-24 right-4 z-10">
          <RotationButtons onRotate={state.rotateCamera} />
        </div>
      )}

      {/* Mobile hint - above bottom toolbar */}
      {isTouchDevice && !state.isMovingFurniture && (
        <div
          className="absolute bottom-20 left-1/2 -translate-x-1/2 z-10 text-xs text-center pointer-events-none px-3 py-1 rounded-full border backdrop-blur-md"
          style={{
            background: 'var(--home-glass-bg)',
            borderColor: 'var(--home-glass-border)',
            color: 'var(--home-text-secondary)',
          }}
        >
          {state.cameraMode === 'topdown' ? '拖动屏幕平移视角 · 双指缩放' : '点击家具看物品 · 长按家具可编辑'}
        </div>
      )}

      {/* Bottom toolbar */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex flex-wrap gap-2 justify-center max-w-[90vw]" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
        <button
          type="button"
          onClick={() => state.setShowFurniturePicker(true)}
          className="px-3.5 sm:px-4 py-2 bg-[var(--home-btn-primary-bg)] text-[var(--home-btn-primary-fg)] hover:opacity-90 rounded-xl text-xs sm:text-sm font-medium transition-opacity shadow-lg cursor-pointer"
        >
          <span className="sm:hidden">🛋️+</span>
          <span className="hidden sm:inline">+ 添加家具</span>
        </button>
        <button
          type="button"
          onClick={() => state.setShowSceneManager(true)}
          className="px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors border hover:border-[var(--home-accent)] shadow-md cursor-pointer"
          style={{
            background: 'var(--home-glass-bg)',
            borderColor: 'var(--home-glass-border)',
            color: 'var(--home-text-primary)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
          }}
        >
          <span className="sm:hidden">📁<br /><span className="text-[10px] text-[var(--home-text-secondary)]">场景</span></span>
          <span className="hidden sm:inline">管理场景</span>
        </button>
        <button
          type="button"
          onClick={() => state.setShowStats(true)}
          className="px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors border hover:border-[var(--home-accent)] shadow-md cursor-pointer"
          style={{
            background: 'var(--home-glass-bg)',
            borderColor: 'var(--home-glass-border)',
            color: 'var(--home-text-primary)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
          }}
          aria-label="资产统计"
        >
          <span className="sm:hidden">📊<br /><span className="text-[10px] text-[var(--home-text-secondary)]">统计</span></span>
          <span className="hidden sm:inline">📊</span>
        </button>
      </div>

      {/* Furniture Picker Modal */}
      <FurniturePicker
        show={state.showFurniturePicker}
        currentSceneName={state.scenes.find(s => s.id === state.activeSceneId)?.name ?? ''}
        onClose={() => state.setShowFurniturePicker(false)}
        onAdd={state.handleAddFurniture}
        onAddCustom={state.handleAddCustomFurniture}
      />

      {/* Scene Manager Modal */}
      <SceneManager
        show={state.showSceneManager}
        scenes={state.scenes}
        newSceneName={state.newSceneName}
        newSceneEmoji={state.newSceneEmoji}
        newSceneRoomSize={state.newSceneRoomSize}
        newSceneRoomWidth={state.newSceneRoomWidth}
        newSceneRoomDepth={state.newSceneRoomDepth}
        editSceneName={state.editSceneName}
        editSceneEmoji={state.editSceneEmoji}
        editSceneRoomSize={state.editSceneRoomSize}
        editSceneRoomWidth={state.editSceneRoomWidth}
        editSceneRoomDepth={state.editSceneRoomDepth}
        editingSceneId={state.editingSceneId}
        showSceneEditor={state.showSceneEditor}
        onClose={() => state.setShowSceneManager(false)}
        onAddScene={state.handleAddScene}
        onDeleteScene={state.handleDeleteScene}
        onCopyScene={state.handleCopyScene}
        onSaveSceneEdit={state.handleSaveSceneEdit}
        onOpenSceneEditor={state.openSceneEditor}
        onCloseSceneEditor={() => state.setShowSceneEditor(false)}
        onExport={state.handleExport}
        onImport={state.handleImport}
        setNewSceneName={state.setNewSceneName}
        setNewSceneEmoji={state.setNewSceneEmoji}
        setNewSceneRoomSize={state.setNewSceneRoomSize}
        setNewSceneRoomWidth={state.setNewSceneRoomWidth}
        setNewSceneRoomDepth={state.setNewSceneRoomDepth}
        setEditSceneName={state.setEditSceneName}
        setEditSceneEmoji={state.setEditSceneEmoji}
        setEditSceneRoomSize={state.setEditSceneRoomSize}
        setEditSceneRoomWidth={state.setEditSceneRoomWidth}
        setEditSceneRoomDepth={state.setEditSceneRoomDepth}
      />

      {/* Furniture Editor Modal */}
      <FurnitureEditor
        show={state.showFurnitureEditor}
        editingFurniture={state.editingFurniture}
        editForm={state.editForm}
        onClose={() => { state.setShowFurnitureEditor(false); state.setEditingFurniture(null); }}
        onSave={state.handleSaveFurniture}
        onDelete={state.handleDeleteFromEditor}
        onMove={() => { state.setShowFurnitureEditor(false); state.setEditingFurniture(null); if (state.editingFurniture) state.startMoveMode(state.editingFurniture); }}
        setEditForm={state.setEditForm}
      />

      {/* Item Panel */}
      <ItemPanel
        show={state.showItemPanel}
        selectedFurniture={state.selectedFurniture}
        onClose={() => state.setShowItemPanel(false)}
        onOpenItemEditor={state.openItemEditor}
        onDeleteItems={state.handleDeleteItems}
        onDeleteConfirm={async (count) => state.customConfirm(`确定删除选中的 ${count} 个物品？`)}
        onEditFurniture={state.openFurnitureEditor}
        onMoveFurniture={state.startMoveMode}
        onDeleteFurniture={state.handleDeleteFurnitureConfirm}
      />

      {/* Item Editor Modal */}
      <ItemEditor
        show={state.showItemEditor}
        editingItem={state.editingItem}
        itemForm={state.itemForm}
        onClose={() => { state.setShowItemEditor(false); state.setEditingItem(null); }}
        onSave={state.handleSaveItem}
        onDelete={state.handleDeleteItem}
        setItemForm={state.setItemForm}
        onPhotoUpload={state.handlePhotoUpload}
        onRemovePhoto={state.removePhoto}
      />

      {/* Stats Panel */}
      <StatsPanel
        show={state.showStats}
        scenes={state.scenes}
        onClose={() => state.setShowStats(false)}
      />

      {/* Confirm Dialog */}
      {state.confirmState && (
        <ConfirmDialog
          message={state.confirmState.message}
          onConfirm={() => { const s = state.confirmState!; state.setConfirmState(null); s.resolve(true); }}
          onCancel={() => { const s = state.confirmState!; state.setConfirmState(null); s.resolve(false); }}
        />
      )}

      {/* Toast */}
      {state.toast && <Toast message={state.toast.message} type={state.toast.type} />}

      {/* First-time Guide */}
      <FirstGuide />
    </div>
  );
}
