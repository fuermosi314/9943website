'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Heart, Moon, Sun } from 'lucide-react';
import BackButton from './BackButton';
import FullscreenButton from './FullscreenButton';
import TechTitle from './TechTitle';
import { useSiteTheme } from './SiteThemeProvider';
import { SITE_SKIN_META } from '@/lib/site-prefs';
import {
  getToolFavorites,
  toggleToolFavorite,
  TOOL_FAVORITES_EVENT,
} from '@/lib/storage';

const MAX_WIDTH_MAP = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl',
  '4xl': 'max-w-4xl',
  '6xl': 'max-w-6xl',
  '7xl': 'max-w-7xl',
  full: 'max-w-full',
} as const;

export interface ToolShellProps {
  title: string;
  /** 可选工具 ID（与 lib/tools.ts 一致）；传入时顶栏右侧渲染收藏按钮，不传（如 /feedback）则不渲染 */
  toolId?: string;
  /** 所属分类 ID，用于 BackButton 回跳 /?category=<category>（/feedback 等非分类页可不传，默认走 fallbackHref="/"） */
  category?: string;
  /** 未传 category 且无 ?from= 参数时的回退路径，默认 '/' */
  fallbackHref?: string;
  /** 可选顶栏标题左侧图标 */
  icon?: ReactNode;
  /** 内容最大宽度，默认 '4xl' */
  maxWidth?: keyof typeof MAX_WIDTH_MAP;
  /** 是否在顶栏右侧展示全屏按钮，默认 true */
  showFullscreen?: boolean;
  /** 全屏按钮首次提示 */
  fullscreenHint?: boolean;
  /** 顶栏右侧附加自定义控件（位于收藏/皮肤/明暗快切左侧） */
  headerExtra?: ReactNode;
  /** 主容器附加类名 */
  mainClassName?: string;
  /** 是否去除默认主容器居中与留白（供全屏画布/3D 场景自控布局） */
  flush?: boolean;
  children: ReactNode;
}

/**
 * 9943 二期统一子页壳层
 * - 纯 CSS 轻光雾静态双主题底（严禁引入 WebGL <canvas>）
 * - 统一固定毛玻璃顶栏：左 BackButton + 中居中科技感标题 TechTitle + 右「收藏（按需）+ 皮肤快切 + 明暗快切 + FullscreenButton」
 * - 严格守住 BackButton 返回上级分类闭环（?from=favorites|history 优先，其余回跳 /?category=<所属分类>）
 */
export default function ToolShell({
  title,
  toolId,
  category,
  fallbackHref = '/',
  icon,
  maxWidth = '4xl',
  showFullscreen = true,
  fullscreenHint = false,
  headerExtra,
  mainClassName = '',
  flush = false,
  children,
}: ToolShellProps) {
  const { prefs, toggleTheme, toggleSkin } = useSiteTheme();
  const isLight = prefs.theme === 'light';
  const skinMeta = SITE_SKIN_META[prefs.skin];
  const nextSkinMeta =
    prefs.skin === 'sky-blue'
      ? SITE_SKIN_META['forest-sage']
      : SITE_SKIN_META['sky-blue'];

  const [isFavorite, setIsFavorite] = useState(false);
  const [favPop, setFavPop] = useState(false);

  useEffect(() => {
    if (!toolId) {
      setIsFavorite(false);
      return undefined;
    }
    const sync = () => {
      setIsFavorite(getToolFavorites().includes(toolId));
    };
    sync();

    const onStorage = (e: StorageEvent) => {
      if (e.key === '9943-tool-favorites') sync();
    };
    window.addEventListener(TOOL_FAVORITES_EVENT, sync);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(TOOL_FAVORITES_EVENT, sync);
      window.removeEventListener('storage', onStorage);
    };
  }, [toolId]);

  const handleToggleFavorite = useCallback(() => {
    if (!toolId) return;
    const nextList = toggleToolFavorite(toolId);
    const nowFav = nextList.includes(toolId);
    setIsFavorite(nowFav);
    if (nowFav) {
      setFavPop(true);
      window.setTimeout(() => setFavPop(false), 220);
    }
  }, [toolId]);

  const widthClass = MAX_WIDTH_MAP[maxWidth];
  // 顶栏最小保证 max-w-4xl 宽裕空间，防止窄内容页（如 maxWidth="2xl"）长标题与左右按钮碰撞
  const headerWidthClass =
    maxWidth === 'sm' ||
    maxWidth === 'md' ||
    maxWidth === 'lg' ||
    maxWidth === 'xl' ||
    maxWidth === '2xl'
      ? 'max-w-4xl'
      : widthClass;

  return (
    <div
      className="relative min-h-screen w-full overflow-x-clip"
      style={{ color: 'var(--home-text-primary)' }}
      data-testid="tool-shell-root"
      data-tool-skin={prefs.skin}
      data-tool-theme={prefs.theme}
    >
      {/* Pure CSS static light-mist dual-theme backdrop (0 WebGL canvas) */}
      <div
        className="site-stage fixed inset-0 pointer-events-none overflow-hidden transition-colors duration-300"
        style={{ zIndex: 0 }}
        aria-hidden="true"
        data-testid="tool-shell-backdrop"
      >
        <div
          className="absolute -top-28 -left-20 w-[72vw] max-w-[760px] h-[360px] rounded-full blur-[96px] pointer-events-none opacity-80"
          style={{
            background:
              prefs.skin === 'sky-blue'
                ? isLight
                  ? 'radial-gradient(ellipse at center, rgba(154, 212, 245, 0.45) 0%, transparent 74%)'
                  : 'radial-gradient(ellipse at center, rgba(94, 180, 250, 0.16) 0%, transparent 74%)'
                : isLight
                  ? 'radial-gradient(ellipse at center, rgba(168, 200, 196, 0.42) 0%, transparent 74%)'
                  : 'radial-gradient(ellipse at center, rgba(143, 184, 168, 0.15) 0%, transparent 74%)',
          }}
        />
        <div
          className="absolute bottom-[-18%] right-[-10%] w-[64vw] max-w-[680px] h-[320px] rounded-full blur-[100px] pointer-events-none opacity-75"
          style={{
            background:
              prefs.skin === 'sky-blue'
                ? isLight
                  ? 'radial-gradient(ellipse at center, rgba(59, 150, 234, 0.16) 0%, transparent 74%)'
                  : 'radial-gradient(ellipse at center, rgba(56, 134, 206, 0.14) 0%, transparent 74%)'
                : isLight
                  ? 'radial-gradient(ellipse at center, rgba(110, 147, 124, 0.18) 0%, transparent 74%)'
                  : 'radial-gradient(ellipse at center, rgba(92, 138, 122, 0.14) 0%, transparent 74%)',
          }}
        />
      </div>

      {/* Unified Fixed Frosted-Glass Top Header */}
      <header
        className="fixed top-0 left-0 right-0 z-50 safe-area-top border-b transition-colors duration-200"
        style={{
          background: 'var(--home-glass-bg)',
          backdropFilter: 'blur(22px) saturate(155%)',
          WebkitBackdropFilter: 'blur(22px) saturate(155%)',
          borderColor: 'var(--home-divider)',
        }}
        data-testid="tool-shell-header"
      >
        <div
          className={`${headerWidthClass} mx-auto px-3 sm:px-6 h-14 sm:h-16 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 sm:gap-4`}
        >
          {/* Left: BackButton */}
          <div className="flex items-center justify-start shrink-0" data-testid="tool-shell-left">
            <BackButton category={category} fallbackHref={fallbackHref} />
          </div>

          {/* Center: Shared TechTitle (horizontally bounded, vertically airy for hover anchors) */}
          <div className="min-w-0 w-full flex items-center justify-center gap-1.5 sm:gap-2 px-1 overflow-x-clip">
            {icon && <span className="shrink-0 flex items-center">{icon}</span>}
            <div className="min-w-0 max-w-full flex items-center justify-center py-2 px-1">
              <TechTitle
                text={title}
                variant="header"
                as="h1"
                testId="tool-shell-title"
              />
            </div>
          </div>

          {/* Right: Optional Extra + Favorite (when toolId provided) + Skin Quick Switch + Theme Quick Switch + Fullscreen */}
          <div className="flex items-center justify-end gap-1 sm:gap-1.5 shrink-0" data-testid="tool-shell-right">
            {headerExtra}

            {toolId && (
              <button
                type="button"
                onClick={handleToggleFavorite}
                aria-pressed={isFavorite}
                aria-label={isFavorite ? `取消收藏 ${title}` : `收藏 ${title}`}
                title={isFavorite ? '已收藏（点击取消）' : '收藏此工具'}
                data-testid="tool-shell-favorite-button"
                data-favorited={isFavorite ? 'true' : 'false'}
                className={`w-9 h-9 rounded-full inline-flex items-center justify-center transition-all duration-150 active:scale-90 cursor-pointer shrink-0 ${
                  favPop ? 'scale-110' : 'scale-100'
                }`}
                style={{
                  backgroundColor: isFavorite
                    ? 'var(--site-fav-heart-bg)'
                    : 'var(--home-input-bg)',
                  border: isFavorite
                    ? '1px solid var(--site-fav-heart-border)'
                    : '1px solid var(--home-border-subtle)',
                  boxShadow: isFavorite
                    ? '0 0 12px var(--site-fav-heart-glow)'
                    : 'none',
                }}
              >
                <Heart
                  className="w-4 h-4 transition-transform duration-150"
                  fill={isFavorite ? 'currentColor' : 'none'}
                  style={{
                    color: isFavorite
                      ? 'var(--site-fav-heart)'
                      : 'var(--home-text-secondary)',
                  }}
                  strokeWidth={2}
                />
              </button>
            )}

            {/* Skin Quick Switch (晴空天蓝 ↔ 森氧雾青) */}
            <button
              type="button"
              onClick={toggleSkin}
              title={`切换皮肤（当前：${skinMeta.name} → ${nextSkinMeta.name}）`}
              aria-label={`切换皮肤至${nextSkinMeta.name}`}
              data-testid="tool-shell-skin-toggle"
              className="h-9 px-2 sm:px-2.5 rounded-full inline-flex items-center gap-1.5 text-xs font-medium transition-all duration-150 cursor-pointer shrink-0"
              style={{
                backgroundColor: 'var(--home-input-bg)',
                border: '1px solid var(--home-border-subtle)',
                color: 'var(--home-text-primary)',
              }}
            >
              <span
                className="w-4 h-4 rounded-full shrink-0 border border-white/60 shadow-sm"
                style={{
                  background: isLight
                    ? skinMeta.swatchLight
                    : skinMeta.swatchDark,
                }}
                aria-hidden="true"
              />
              <span className="hidden md:inline whitespace-nowrap">
                {skinMeta.name}
              </span>
            </button>

            {/* Light / Dark Quick Switch */}
            <button
              type="button"
              onClick={toggleTheme}
              role="switch"
              aria-checked={!isLight}
              title={
                isLight
                  ? `切换至${skinMeta.darkFullName}（深色）`
                  : `切换至${skinMeta.lightFullName}（浅色）`
              }
              aria-label={
                isLight
                  ? `切换至${skinMeta.darkFullName}主题`
                  : `切换至${skinMeta.lightFullName}主题`
              }
              data-testid="tool-shell-theme-toggle"
              className="h-9 px-2.5 rounded-full inline-flex items-center justify-center gap-1.5 text-xs font-medium transition-all duration-150 cursor-pointer shrink-0"
              style={{
                backgroundColor: 'var(--home-input-bg)',
                border: '1px solid var(--home-border-subtle)',
                color: 'var(--home-text-primary)',
              }}
            >
              {isLight ? (
                <Sun
                  className="w-4 h-4 shrink-0"
                  style={{ color: 'var(--home-accent-ink)' }}
                  strokeWidth={2.1}
                />
              ) : (
                <Moon
                  className="w-4 h-4 shrink-0"
                  style={{ color: 'var(--home-accent-ink)' }}
                  strokeWidth={2.1}
                />
              )}
              <span className="hidden sm:inline whitespace-nowrap">
                {isLight ? skinMeta.lightLabel : skinMeta.darkLabel}
              </span>
            </button>

            {showFullscreen && (
              <FullscreenButton showHint={fullscreenHint} />
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      {flush ? (
        <main className={`relative z-10 ${mainClassName}`}>{children}</main>
      ) : (
        <main
          className={`relative z-10 ${widthClass} mx-auto px-4 sm:px-6 pt-20 sm:pt-24 pb-[calc(6rem+env(safe-area-inset-bottom,0px))] ${mainClassName}`}
        >
          {children}
        </main>
      )}
    </div>
  );
}
