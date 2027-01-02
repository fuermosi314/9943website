'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { FurnitureType } from '@/lib/tianjige-db';
import { FURNITURE_DEFAULTS } from './FurnitureRenderer';

interface FurniturePickerProps {
  show: boolean;
  currentSceneName: string;
  onClose: () => void;
  onAdd: (type: FurnitureType) => void;
  onAddCustom: (name: string, shape: 'box' | 'cylinder' | 'l-shape', w: number, h: number, d: number, color: string) => void;
}

// ── Scene → tab key mapping ─────────────────────────────────────────
const SCENE_TO_TAB: Record<string, string> = {
  '客厅': 'living',
  '卧室': 'bedroom',
  '厨房': 'kitchen',
  '卫生间': 'bathroom',
  '大学宿舍': 'dorm',
};

// ── Scene tabs ──────────────────────────────────────────────────────
interface SceneTab {
  key: string;
  label: string;
  emoji: string;
  types: FurnitureType[];
  // Sub-categories within the scene
  subCategories?: { label: string; types: FurnitureType[] }[];
}

const SCENE_TABS: SceneTab[] = [
  {
    key: 'all', label: '全部', emoji: '📋',
    types: Object.keys(FURNITURE_DEFAULTS).filter(t => t !== 'custom') as FurnitureType[],
    subCategories: [
      { label: '床/坐', types: ['bed', 'sofa'] },
      { label: '桌类', types: ['dining-table', 'coffee-table', 'desk'] },
      { label: '柜类', types: ['wardrobe', 'bookshelf', 'shoe-cabinet', 'nightstand', 'drawer-cabinet', 'tv-cabinet'] },
      { label: '电器', types: ['fridge', 'washing-machine'] },
      { label: '清洁', types: ['sink'] },
    ],
  },
  {
    key: 'living', label: '客厅', emoji: '🛋️',
    types: ['sofa', 'coffee-table', 'tv-cabinet'],
    subCategories: [
      { label: '坐类', types: ['sofa'] },
      { label: '桌类', types: ['coffee-table'] },
      { label: '柜类', types: ['tv-cabinet'] },
    ],
  },
  {
    key: 'bedroom', label: '卧室', emoji: '🛏️',
    types: ['bed', 'nightstand', 'wardrobe'],
    subCategories: [
      { label: '床类', types: ['bed'] },
      { label: '柜类', types: ['nightstand', 'wardrobe'] },
    ],
  },
  {
    key: 'kitchen', label: '厨房', emoji: '🍳',
    types: ['dining-table', 'fridge', 'sink'],
    subCategories: [
      { label: '桌类', types: ['dining-table'] },
      { label: '电器', types: ['fridge'] },
      { label: '清洁', types: ['sink'] },
    ],
  },
  {
    key: 'bathroom', label: '卫生间', emoji: '🚿',
    types: ['sink', 'washing-machine'],
    subCategories: [
      { label: '清洁', types: ['sink', 'washing-machine'] },
    ],
  },
  {
    key: 'dorm', label: '宿舍', emoji: '🏫',
    types: ['bed', 'desk', 'bookshelf'],
    subCategories: [
      { label: '床类', types: ['bed'] },
      { label: '桌类', types: ['desk'] },
      { label: '柜类', types: ['bookshelf'] },
    ],
  },
  {
    key: 'storage', label: '收纳', emoji: '📦',
    types: ['shoe-cabinet', 'drawer-cabinet'],
    subCategories: [
      { label: '柜类', types: ['shoe-cabinet', 'drawer-cabinet'] },
    ],
  },
];

// ── Custom Furniture Preview Canvas ─────────────────────────────────
function CustomPreview({ shape, w, h, d, color }: {
  shape: 'box' | 'cylinder' | 'l-shape';
  w: number; h: number; d: number;
  color: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    // Scale to fit
    const maxDim = Math.max(0.01, w, h, d);
    const scale = (W * 0.5) / maxDim;
    const sw = w * scale;
    const sh = h * scale;
    const sd = d * scale * 0.5; // depth foreshortening

    // Isometric offset
    const cx = W / 2;
    const cy = H / 2 + 10;

    // Draw isometric box helper
    const drawBox = (bw: number, bh: number, bd: number, ox: number, oy: number) => {
      // Front face
      ctx.fillStyle = color;
      ctx.fillRect(cx - bw / 2 + ox, cy - bh / 2 + oy, bw, bh);

      // Top face (lighter)
      ctx.fillStyle = lightenColor(color, 30);
      ctx.beginPath();
      ctx.moveTo(cx - bw / 2 + ox, cy - bh / 2 + oy);
      ctx.lineTo(cx - bw / 2 + ox + bd, cy - bh / 2 + oy - bd);
      ctx.lineTo(cx + bw / 2 + ox + bd, cy - bh / 2 + oy - bd);
      ctx.lineTo(cx + bw / 2 + ox, cy - bh / 2 + oy);
      ctx.closePath();
      ctx.fill();

      // Right face (darker)
      ctx.fillStyle = darkenColor(color, 20);
      ctx.beginPath();
      ctx.moveTo(cx + bw / 2 + ox, cy - bh / 2 + oy);
      ctx.lineTo(cx + bw / 2 + ox + bd, cy - bh / 2 + oy - bd);
      ctx.lineTo(cx + bw / 2 + ox + bd, cy + bh / 2 + oy - bd);
      ctx.lineTo(cx + bw / 2 + ox, cy + bh / 2 + oy);
      ctx.closePath();
      ctx.fill();

      // Edges
      ctx.strokeStyle = darkenColor(color, 40);
      ctx.lineWidth = 1;
      ctx.strokeRect(cx - bw / 2 + ox, cy - bh / 2 + oy, bw, bh);
    };

    if (shape === 'box') {
      drawBox(sw, sh, sd, 0, 0);
    } else if (shape === 'cylinder') {
      // Draw cylinder
      const radius = Math.min(sw, sh) / 2;
      const ellipseH = sd * 0.6;

      // Body
      ctx.fillStyle = color;
      ctx.fillRect(cx - radius, cy - sh / 2, radius * 2, sh);

      // Top ellipse
      ctx.fillStyle = lightenColor(color, 30);
      ctx.beginPath();
      ctx.ellipse(cx, cy - sh / 2, radius, ellipseH, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = darkenColor(color, 30);
      ctx.lineWidth = 1;
      ctx.stroke();

      // Bottom ellipse
      ctx.fillStyle = darkenColor(color, 20);
      ctx.beginPath();
      ctx.ellipse(cx, cy + sh / 2, radius, ellipseH, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Side lines
      ctx.strokeStyle = darkenColor(color, 30);
      ctx.beginPath();
      ctx.moveTo(cx - radius, cy - sh / 2);
      ctx.lineTo(cx - radius, cy + sh / 2);
      ctx.moveTo(cx + radius, cy - sh / 2);
      ctx.lineTo(cx + radius, cy + sh / 2);
      ctx.stroke();
    } else {
      // L-shape: two boxes
      const halfW = sw * 0.45;
      const halfH = sh * 0.6;
      // Vertical part
      drawBox(halfW, sh, sd, -sw * 0.25, 0);
      // Horizontal part
      drawBox(sw, halfH, sd, 0, sh * 0.2);
    }

    // Dimension labels
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${w}m`, cx, cy + sh / 2 + 20);
    ctx.textAlign = 'right';
    ctx.fillText(`${h}m`, cx - sw / 2 - 5, cy);
    ctx.textAlign = 'left';
    ctx.fillText(`${d}m`, cx + sw / 2 + sd + 5, cy - sh / 2 - sd);
  }, [shape, w, h, d, color]);

  return (
    <canvas
      ref={canvasRef}
      width={160}
      height={120}
      className="native-cursor w-full rounded-lg border border-[var(--home-border-subtle)]"
      style={{ backgroundColor: '#121a29' }}
      data-native-cursor="true"
    />
  );
}

function lightenColor(hex: string, amount: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.min(255, (num >> 16) + amount);
  const g = Math.min(255, ((num >> 8) & 0xff) + amount);
  const b = Math.min(255, (num & 0xff) + amount);
  return `rgb(${r},${g},${b})`;
}

function darkenColor(hex: string, amount: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.max(0, (num >> 16) - amount);
  const g = Math.max(0, ((num >> 8) & 0xff) - amount);
  const b = Math.max(0, (num & 0xff) - amount);
  return `rgb(${r},${g},${b})`;
}

// ── Main Component ──────────────────────────────────────────────────
export default function FurniturePicker({ show, currentSceneName, onClose, onAdd, onAddCustom }: FurniturePickerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showCustom, setShowCustom] = useState(false);
  const [customName, setCustomName] = useState('自定义家具');
  const [customShape, setCustomShape] = useState<'box' | 'cylinder' | 'l-shape'>('box');
  const [customW, setCustomW] = useState(0.8);
  const [customH, setCustomH] = useState(0.8);
  const [customD, setCustomD] = useState(0.4);
  const [customColor, setCustomColor] = useState('#8B7355');

  // Default tab based on current scene
  const defaultTab = useMemo(() => {
    return SCENE_TO_TAB[currentSceneName] ?? 'all';
  }, [currentSceneName]);
  const [activeScene, setActiveScene] = useState(defaultTab);

  // Reset tab when picker opens or scene changes
  useEffect(() => {
    if (show) {
      setActiveScene(SCENE_TO_TAB[currentSceneName] ?? 'all');
      setSearchQuery('');
      setShowCustom(false);
    }
  }, [show, currentSceneName]);

  const activeTab = useMemo(() => {
    return SCENE_TABS.find(s => s.key === activeScene) ?? SCENE_TABS[0];
  }, [activeScene]);

  // Filter by search
  const displayTypes = useMemo(() => {
    if (!searchQuery.trim()) return activeTab.types;
    const q = searchQuery.toLowerCase();
    return activeTab.types.filter(type => {
      const def = FURNITURE_DEFAULTS[type];
      return def.name.toLowerCase().includes(q) || type.toLowerCase().includes(q);
    });
  }, [activeTab, searchQuery]);

  // Group by sub-categories
  const groupedTypes = useMemo(() => {
    if (!activeTab.subCategories || searchQuery.trim()) {
      return null; // flat list when searching or no sub-categories
    }
    // Filter sub-categories to only include types that exist in displayTypes
    return activeTab.subCategories
      .map(sub => ({
        label: sub.label,
        types: sub.types.filter(t => displayTypes.includes(t)),
      }))
      .filter(g => g.types.length > 0);
  }, [activeTab, displayTypes, searchQuery]);

  if (!show) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center backdrop-blur-sm sm:p-4"
      style={{ backgroundColor: 'var(--home-modal-backdrop)' }}
      onClick={onClose}
    >
      <style>{`.furniture-picker-tabs::-webkit-scrollbar{display:none}`}</style>
      <div
        className="rounded-t-2xl sm:rounded-2xl border w-full sm:max-w-lg max-h-[80vh] sm:max-h-[75vh] overflow-y-auto p-4 shadow-2xl"
        style={{ backgroundColor: 'var(--home-modal-bg)', borderColor: 'var(--home-border-strong)' }}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-[var(--home-text-primary)] font-bold">添加家具</h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center bg-[var(--home-chip-muted-bg)] text-[var(--home-text-secondary)] hover:text-[var(--home-text-primary)] text-xl cursor-pointer"
            aria-label="关闭添加家具"
          >
            &times;
          </button>
        </div>

        {/* 搜索框 */}
        <div className="mb-3 site-focus-shell rounded-xl bg-[var(--home-input-bg)] border border-[var(--home-border-subtle)]">
          <input
            type="text"
            placeholder="🔍 搜索家具..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="site-focus-inner w-full bg-transparent text-[var(--home-text-primary)] px-3 py-2 rounded-xl text-base sm:text-sm placeholder:text-[var(--home-text-secondary)]/70"
          />
        </div>

        {/* 场景标签 */}
        <div className="relative scroll-fade-right">
          <div className="furniture-picker-tabs mb-4 overflow-x-auto -mx-4 px-4" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' } as React.CSSProperties}>
            <div className="flex gap-2 w-max">
              {SCENE_TABS.map(s => (
                <button
                  type="button"
                  key={s.key}
                  onClick={() => setActiveScene(s.key)}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs whitespace-nowrap transition-colors border cursor-pointer ${
                    activeScene === s.key
                      ? 'bg-[var(--home-btn-primary-bg)] border-transparent text-[var(--home-btn-primary-fg)] font-medium'
                      : 'bg-[var(--home-chip-muted-bg)] border-[var(--home-border-subtle)] text-[var(--home-text-secondary)] hover:text-[var(--home-text-primary)] hover:border-[var(--home-accent)]'
                  }`}
                >
                  <span>{s.emoji}</span>
                  <span>{s.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Furniture list - grouped or flat */}
        {displayTypes.length === 0 ? (
          <p className="text-[var(--home-text-secondary)] text-sm text-center py-8">未找到匹配的家具</p>
        ) : groupedTypes ? (
          <div className="space-y-4">
            {groupedTypes.map(group => (
              <div key={group.label}>
                <h4 className="text-[var(--home-text-secondary)] text-xs mb-2 px-1 font-medium">{group.label}</h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {group.types.map(type => {
                    const def = FURNITURE_DEFAULTS[type];
                    return (
                      <button
                        type="button"
                        key={type}
                        onClick={() => onAdd(type)}
                        className="glass-card p-3 rounded-xl text-center hover:border-[var(--home-accent)] transition-colors cursor-pointer"
                      >
                        <div className="text-2xl mb-1">{def.emoji}</div>
                        <div className="text-[var(--home-text-primary)] text-xs font-medium">{def.name}</div>
                        <div className="text-[var(--home-text-secondary)] text-[10px] mt-0.5">{def.w}×{def.d}m</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {displayTypes.map(type => {
              const def = FURNITURE_DEFAULTS[type];
              return (
                <button
                  type="button"
                  key={type}
                  onClick={() => onAdd(type)}
                  className="glass-card p-3 rounded-xl text-center hover:border-[var(--home-accent)] transition-colors cursor-pointer"
                >
                  <div className="text-2xl mb-1">{def.emoji}</div>
                  <div className="text-[var(--home-text-primary)] text-xs font-medium">{def.name}</div>
                  <div className="text-[var(--home-text-secondary)] text-[10px] mt-0.5">{def.w}×{def.d}m</div>
                </button>
              );
            })}
          </div>
        )}

        {/* Custom furniture section */}
        <div className="border-t mt-4 pt-4" style={{ borderColor: 'var(--home-divider)' }}>
          <button
            type="button"
            onClick={() => setShowCustom(!showCustom)}
            className="w-full glass-card p-3 rounded-xl text-center hover:border-[var(--home-accent)] transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <span className="text-xl">🔧</span>
            <span className="text-[var(--home-text-primary)] text-sm font-medium">自定义家具</span>
            <span className="text-[var(--home-text-secondary)] text-xs">{showCustom ? '▲' : '▼'}</span>
          </button>

          {showCustom && (
            <div className="mt-3 space-y-3">
              {/* Preview */}
              <CustomPreview shape={customShape} w={customW} h={customH} d={customD} color={customColor} />

              {/* Name */}
              <div>
                <label className="text-[var(--home-text-secondary)] text-xs block mb-1 font-medium">名称</label>
                <div className="site-focus-shell rounded-xl bg-[var(--home-input-bg)] border border-[var(--home-border-subtle)]">
                  <input
                    type="text"
                    value={customName}
                    onChange={e => setCustomName(e.target.value)}
                    className="site-focus-inner w-full bg-transparent text-[var(--home-text-primary)] px-3 py-1.5 rounded-xl text-base sm:text-sm"
                  />
                </div>
              </div>

              {/* Shape */}
              <div>
                <label className="text-[var(--home-text-secondary)] text-xs block mb-1 font-medium">形状</label>
                <div className="flex gap-2">
                  {([
                    { shape: 'box' as const, emoji: '🟦', label: '方块' },
                    { shape: 'cylinder' as const, emoji: '🟢', label: '圆柱' },
                    { shape: 'l-shape' as const, emoji: '🟨', label: 'L形' },
                  ]).map(s => (
                    <button
                      type="button"
                      key={s.shape}
                      onClick={() => setCustomShape(s.shape)}
                      className={`flex-1 py-2 rounded-xl text-xs text-center transition-colors border cursor-pointer ${
                        customShape === s.shape
                          ? 'bg-[var(--home-tag-bg)] border-[var(--home-accent)] text-[var(--home-accent-ink)] font-medium'
                          : 'bg-[var(--home-chip-muted-bg)] border-[var(--home-border-subtle)] text-[var(--home-text-secondary)] hover:text-[var(--home-text-primary)]'
                      }`}
                    >
                      <div className="text-lg">{s.emoji}</div>
                      <div>{s.label}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Size */}
              <div>
                <label className="text-[var(--home-text-secondary)] text-xs block mb-1 font-medium">尺寸 (米)</label>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <span className="text-[var(--home-text-secondary)] text-xs">宽</span>
                    <div className="site-focus-shell rounded-lg bg-[var(--home-input-bg)] border border-[var(--home-border-subtle)] mt-0.5">
                      <input
                        type="number"
                        value={customW}
                        min={0.2}
                        max={3.0}
                        step={0.1}
                        onChange={e => setCustomW(Math.max(0.2, Math.min(3.0, Number(e.target.value))))}
                        className="site-focus-inner w-full bg-transparent text-[var(--home-text-primary)] px-2 py-1 rounded-lg text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <span className="text-[var(--home-text-secondary)] text-xs">高</span>
                    <div className="site-focus-shell rounded-lg bg-[var(--home-input-bg)] border border-[var(--home-border-subtle)] mt-0.5">
                      <input
                        type="number"
                        value={customH}
                        min={0.2}
                        max={3.0}
                        step={0.1}
                        onChange={e => setCustomH(Math.max(0.2, Math.min(3.0, Number(e.target.value))))}
                        className="site-focus-inner w-full bg-transparent text-[var(--home-text-primary)] px-2 py-1 rounded-lg text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <span className="text-[var(--home-text-secondary)] text-xs">深</span>
                    <div className="site-focus-shell rounded-lg bg-[var(--home-input-bg)] border border-[var(--home-border-subtle)] mt-0.5">
                      <input
                        type="number"
                        value={customD}
                        min={0.2}
                        max={3.0}
                        step={0.1}
                        onChange={e => setCustomD(Math.max(0.2, Math.min(3.0, Number(e.target.value))))}
                        className="site-focus-inner w-full bg-transparent text-[var(--home-text-primary)] px-2 py-1 rounded-lg text-sm"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Color */}
              <div>
                <label className="text-[var(--home-text-secondary)] text-xs block mb-1 font-medium">颜色</label>
                <input
                  type="color"
                  value={customColor}
                  onChange={e => setCustomColor(e.target.value)}
                  className="w-full h-9 rounded-lg border border-[var(--home-border-subtle)] cursor-pointer bg-transparent"
                />
              </div>

              {/* Add button */}
              <button
                type="button"
                onClick={() => onAddCustom(customName, customShape, customW, customH, customD, customColor)}
                className="w-full py-2.5 bg-[var(--home-btn-primary-bg)] text-[var(--home-btn-primary-fg)] hover:opacity-90 rounded-xl text-sm font-medium transition-opacity cursor-pointer"
              >
                添加到场景
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
