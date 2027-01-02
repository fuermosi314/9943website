'use client';

import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Leaf,
  MousePointer2,
  Palette,
  RotateCcw,
  X,
} from 'lucide-react';
import { HOME_SKIN_META, type HomeSkin, type HomeTheme } from './HomeAtmosphere';
import { DEFAULT_CURSOR_COLOR } from './HomeCursorAndRipple';

export interface HomePreferences {
  skin: HomeSkin;
  theme: HomeTheme;
  customCursorEnabled: boolean;
  cursorColor: string;
  forceCssDowngrade: boolean;
}

export const HOME_PREFS_STORAGE_KEY = '9943-home-prefs';

export const DEFAULT_HOME_PREFS: HomePreferences = {
  skin: 'sky-blue',
  theme: 'light',
  customCursorEnabled: true,
  cursorColor: DEFAULT_CURSOR_COLOR,
  forceCssDowngrade: false,
};

export const CURSOR_COLOR_PRESETS: ReadonlyArray<{
  name: string;
  hex: string;
}> = [
  { name: '薄荷浅绿', hex: '#5BD49B' },
  { name: '晴空冰蓝', hex: '#38BDF8' },
  { name: '樱雾粉', hex: '#F472B6' },
  { name: '柔杏金', hex: '#F59E0B' },
  { name: '星月紫', hex: '#A78BFA' },
  { name: '极简素白', hex: '#F8FAFC' },
];

interface HomeSettingsPanelProps {
  open: boolean;
  anchor: 'rail' | 'ribbon' | 'mobile';
  prefs: HomePreferences;
  onUpdatePrefs: (patch: Partial<HomePreferences>) => void;
  onClose: () => void;
}

/**
 * 9943 首页外观与省电偏好设置浮层面板
 * - 宽屏从左侧分类栏右侧平滑浮出；中屏/移动端从顶排设置按钮下方浮出
 * - 支持点击外部与 Esc 关闭
 * - 全部状态持久化至 localStorage 键 `9943-home-prefs`
 */
export default function HomeSettingsPanel({
  open,
  anchor,
  prefs,
  onUpdatePrefs,
  onClose,
}: HomeSettingsPanelProps) {
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return undefined;

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      if (panelRef.current?.contains(target)) return;
      if (target.closest('[data-home-settings-trigger="true"]')) return;
      onClose();
    };

    window.addEventListener('pointerdown', onPointerDown, true);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
    };
  }, [open, onClose]);

  const normalizedColor = prefs.cursorColor.toUpperCase();
  const isDefaultColor = normalizedColor === DEFAULT_CURSOR_COLOR.toUpperCase();
  const isMobileAnchor = anchor === 'mobile';

  const positionClass =
    anchor === 'rail'
      ? 'fixed left-[216px] bottom-8 z-50 w-[320px]'
      : anchor === 'mobile'
        ? 'fixed top-[66px] right-3 left-3 sm:left-auto sm:right-6 z-50 sm:w-[324px]'
        : 'fixed top-[148px] right-4 sm:right-6 z-50 w-[min(324px,calc(100vw-2rem))]';

  return (
    <AnimatePresence>
      {open && (
        <motion.section
          ref={panelRef}
          key="home-settings-panel"
          role="dialog"
          aria-label="偏好设置"
          data-testid="home-settings-panel"
          data-anchor={anchor}
          initial={{ opacity: 0, x: anchor === 'rail' ? -10 : 0, y: anchor === 'ribbon' ? -8 : 6, scale: 0.97 }}
          animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
          exit={{ opacity: 0, x: anchor === 'rail' ? -8 : 0, y: anchor === 'ribbon' ? -6 : 4, scale: 0.97 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className={`${positionClass} rounded-[22px] overflow-hidden backdrop-blur-2xl`}
          style={{
            background: 'var(--home-panel-bg)',
            border: '1px solid var(--home-glass-border)',
            boxShadow: 'var(--home-card-shadow-hover)',
          }}
        >
          {/* Header */}
          <div
            className="flex items-center justify-between px-4 py-3 border-b"
            style={{ borderColor: 'var(--home-divider)' }}
          >
            <div className="flex items-center gap-2">
              <Palette
                className="w-4 h-4 shrink-0"
                style={{ color: 'var(--home-accent-ink)' }}
              />
              <span
                className="text-[13px] font-bold"
                style={{ color: 'var(--home-text-primary)' }}
              >
                偏好设置
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭偏好设置"
              data-testid="home-settings-close"
              className="w-7 h-7 rounded-full flex items-center justify-center transition-colors cursor-pointer"
              style={{
                color: 'var(--home-text-secondary)',
                backgroundColor: 'var(--home-chip-muted-bg)',
              }}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Body */}
          <div className="p-4 space-y-4">
            {/* Desktop-only pointer customization */}
            {!isMobileAnchor && (
              <>
                {/* 1. Pointer Color Customization */}
                <div className="space-y-2.5" data-testid="home-settings-cursor-section">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-xs font-semibold flex items-center gap-1.5"
                      style={{ color: 'var(--home-text-primary)' }}
                    >
                      <MousePointer2
                        className="w-3.5 h-3.5"
                        style={{ color: 'var(--home-accent-ink)' }}
                      />
                      指针与水波纹颜色
                    </span>
                    <button
                      type="button"
                      disabled={isDefaultColor}
                      onClick={() => onUpdatePrefs({ cursorColor: DEFAULT_CURSOR_COLOR })}
                      data-testid="home-cursor-color-reset"
                      className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md transition-opacity disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                      style={{
                        backgroundColor: 'var(--home-chip-muted-bg)',
                        color: 'var(--home-text-secondary)',
                      }}
                    >
                      <RotateCcw className="w-3 h-3" />
                      恢复默认
                    </button>
                  </div>

                  {/* 6 Presets */}
                  <div className="flex items-center justify-between gap-2">
                    {CURSOR_COLOR_PRESETS.map((preset) => {
                      const active = normalizedColor === preset.hex.toUpperCase();
                      const isLightDot = preset.hex.toUpperCase() === '#F8FAFC';
                      return (
                        <button
                          key={preset.hex}
                          type="button"
                          onClick={() => onUpdatePrefs({ cursorColor: preset.hex })}
                          title={`${preset.name} (${preset.hex})`}
                          aria-label={`选择指针颜色 ${preset.name}`}
                          aria-pressed={active}
                          data-testid={`home-cursor-preset-${preset.hex.slice(1).toLowerCase()}`}
                          className="relative w-8 h-8 rounded-full flex items-center justify-center transition-transform duration-150 hover:scale-105 cursor-pointer focus-visible:outline-none focus-visible:ring-2"
                          style={{
                            backgroundColor: preset.hex,
                            border: active
                              ? '2px solid var(--home-text-primary)'
                              : isLightDot
                                ? '1.5px solid rgba(26, 43, 60, 0.25)'
                                : '1.5px solid rgba(255, 255, 255, 0.65)',
                            boxShadow: active
                              ? '0 0 0 2px var(--home-bg), 0 3px 10px -2px rgba(0,0,0,0.22)'
                              : '0 2px 6px rgba(0,0,0,0.12)',
                          }}
                        >
                          {active && (
                            <Check
                              className="w-3.5 h-3.5"
                              style={{ color: isLightDot ? '#1A2B3C' : '#FFFFFF' }}
                              strokeWidth={2.6}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Native Color Picker + Live Hex Readout */}
                  <div
                    className="flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl"
                    style={{
                      backgroundColor: 'var(--home-input-bg)',
                      border: '1px solid var(--home-border-subtle)',
                    }}
                  >
                    <label
                      className="flex items-center gap-2 text-xs font-medium cursor-pointer"
                      style={{ color: 'var(--home-text-secondary)' }}
                      data-home-native-cursor="true"
                    >
                      <input
                        type="color"
                        value={prefs.cursorColor}
                        onChange={(e) =>
                          onUpdatePrefs({ cursorColor: e.target.value.toUpperCase() })
                        }
                        aria-label="自由取色器"
                        data-testid="home-cursor-color-picker"
                        className="w-6 h-6 rounded-md border-0 bg-transparent p-0 cursor-pointer"
                      />
                      <span>自由取色</span>
                    </label>
                    <span
                      className="text-xs font-mono font-semibold tabular-nums"
                      style={{ color: 'var(--home-text-primary)' }}
                      data-testid="home-cursor-color-hex"
                    >
                      {normalizedColor}
                    </span>
                  </div>
                </div>

                <hr style={{ borderColor: 'var(--home-divider)' }} />

                {/* 2. Pointer Mode Switch */}
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div
                      className="text-xs font-semibold"
                      style={{ color: 'var(--home-text-primary)' }}
                    >
                      自定义矢量指针
                    </div>
                    <div
                      className="text-[11px]"
                      style={{ color: 'var(--home-text-secondary)' }}
                    >
                      关闭后恢复系统原生指针
                    </div>
                  </div>
                  <SettingToggle
                    checked={prefs.customCursorEnabled}
                    label="切换自定义指针"
                    testId="home-toggle-custom-cursor"
                    onChange={(next) =>
                      onUpdatePrefs({ customCursorEnabled: next })
                    }
                  />
                </div>

                <hr style={{ borderColor: 'var(--home-divider)' }} />
              </>
            )}

            {/* 3. Theme Skin Switch */}
            <div className="space-y-2">
              <div
                className="text-xs font-semibold"
                style={{ color: 'var(--home-text-primary)' }}
              >
                主题皮肤
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(['sky-blue', 'forest-sage'] as HomeSkin[]).map((skinId) => {
                  const meta = HOME_SKIN_META[skinId];
                  const active = prefs.skin === skinId;
                  return (
                    <button
                      key={skinId}
                      type="button"
                      onClick={() => onUpdatePrefs({ skin: skinId })}
                      aria-pressed={active}
                      data-testid={`home-skin-${skinId}`}
                      className="flex items-center gap-2 px-2.5 py-2 rounded-xl text-left transition-all duration-150 cursor-pointer"
                      style={{
                        backgroundColor: active
                          ? 'var(--home-tag-bg)'
                          : 'var(--home-input-bg)',
                        border: active
                          ? '1.5px solid var(--home-accent)'
                          : '1px solid var(--home-border-subtle)',
                      }}
                    >
                      <span
                        className="w-5 h-5 rounded-full shrink-0 border border-white/60"
                        style={{
                          background:
                            prefs.theme === 'light'
                              ? meta.swatchLight
                              : meta.swatchDark,
                        }}
                      />
                      <span
                        className="text-xs font-semibold truncate"
                        style={{ color: 'var(--home-text-primary)' }}
                      >
                        {meta.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <hr style={{ borderColor: 'var(--home-divider)' }} />

            {/* 4. Power-Save / Clean Static Background Mode */}
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div
                  className="text-xs font-semibold flex items-center gap-1.5"
                  style={{ color: 'var(--home-text-primary)' }}
                >
                  <Leaf
                    className="w-3.5 h-3.5"
                    style={{ color: 'var(--home-accent-ink)' }}
                  />
                  省电 / 简洁背景模式
                </div>
                <div
                  className="text-[11px]"
                  style={{ color: 'var(--home-text-secondary)' }}
                >
                  关闭动态极光，切换纯静态雾面背景
                </div>
              </div>
              <SettingToggle
                checked={prefs.forceCssDowngrade}
                label="切换省电简洁背景模式"
                testId="home-toggle-power-save"
                onChange={(next) =>
                  onUpdatePrefs({ forceCssDowngrade: next })
                }
              />
            </div>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}

function SettingToggle({
  checked,
  label,
  testId,
  onChange,
}: {
  checked: boolean;
  label: string;
  testId: string;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      data-testid={testId}
      onClick={() => onChange(!checked)}
      className="w-10 h-[22px] rounded-full p-0.5 transition-colors duration-200 flex items-center shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2"
      style={{
        backgroundColor: checked
          ? 'var(--home-accent)'
          : 'var(--home-chip-muted-bg)',
        justifyContent: checked ? 'flex-end' : 'flex-start',
        border: '1px solid var(--home-border-subtle)',
      }}
    >
      <span className="w-4 h-4 rounded-full bg-white shadow-sm block" />
    </button>
  );
}
