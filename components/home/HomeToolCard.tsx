'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  GripVertical,
  Heart,
  X,
} from 'lucide-react';
import type { Tool } from '@/lib/tools';
import { getHomeToolLucideIcon } from './homeToolIcons';
import type { HomeTheme } from './HomeAtmosphere';
import {
  getHomeToolMeta,
  hasNativeIcon,
  type NativeBrandId,
} from './homeToolMeta';

interface HomeToolCardProps {
  tool: Tool;
  targetUrl: string;
  theme: HomeTheme;
  downgraded: boolean;
  isDesktopViewport: boolean;
  isFavorite: boolean;
  isFavoritesView?: boolean;
  onToggleFavorite: (toolId: string) => void;
  onSelectTool: (
    tool: Tool,
    opts?: {
      openInNewTab?: boolean;
      originRect?: { left: number; top: number; width: number; height: number };
    }
  ) => void;
  /** 动态顶部遮挡安全底线（顶栏 / 中屏顶排分类条最大 bottom + 缓冲），用于进卡一次锁定方向 */
  topSafeBoundary?: number;
  /** 任意弹层打开、收藏编辑态或长按拖拽态时抑制底层卡片悬停展开 */
  disableHoverExpand?: boolean;
  /** 收藏区显式编辑排序态 */
  isEditMode?: boolean;
  /** 当前卡片正在被拖拽 */
  isDragging?: boolean;
  /** 当前卡片作为拖拽放置目标高亮 */
  isDragOver?: boolean;
  /** 收藏区排序边界能力 */
  canMovePrev?: boolean;
  canMoveNext?: boolean;
  onMovePrev?: () => void;
  onMoveNext?: () => void;
  onRemoveFavorite?: () => void;
  onLongPressTouchStart?: (e: React.TouchEvent, toolId: string) => void;
  onLongPressTouchMove?: (e: React.TouchEvent) => void;
  onLongPressTouchEnd?: () => void;
  onLongPressMouseDown?: (e: React.MouseEvent, toolId: string) => void;
  onGripDragStart?: (e: React.PointerEvent, toolId: string) => void;
  suppressClickRef?: React.MutableRefObject<boolean>;
}

/**
 * 强辨识度软件与外站的去外框高清透明底原生图标（矢量渲染，零模糊白底/黑框）
 */
export function NativeBrandSvg({
  brandId,
  className = 'w-8 h-8',
}: {
  brandId: NativeBrandId;
  className?: string;
}) {
  switch (brandId) {
    case 'steam':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="home-steam-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#122238" />
              <stop offset="100%" stopColor="#1F6D9E" />
            </linearGradient>
          </defs>
          <circle cx="16" cy="16" r="15" fill="url(#home-steam-grad)" />
          <path
            d="M16 3C9.3 3 3.7 8.1 3.1 14.7l6.9 2.9c.6-.4 1.3-.6 2.1-.6h.2l3.1-4.5v-.1c0-2.7 2.2-4.9 4.9-4.9s4.9 2.2 4.9 4.9-2.2 4.9-4.9 4.9h-.1l-4.4 3.2v.2c0 2-1.6 3.7-3.7 3.7-1.8 0-3.3-1.3-3.6-3l-5-2.1C5 24.8 10 29 16 29c7.2 0 13-5.8 13-13S23.2 3 16 3z"
            fill="#FFFFFF"
            fillOpacity="0.95"
          />
          <circle cx="20.3" cy="12.4" r="2.6" fill="#184C72" />
          <circle cx="20.3" cy="12.4" r="1.4" fill="#FFFFFF" />
        </svg>
      );
    case 'everything':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="home-ev-lens" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#EA580C" />
            </linearGradient>
          </defs>
          <circle cx="13.5" cy="13.5" r="8.5" fill="url(#home-ev-lens)" fillOpacity="0.22" stroke="url(#home-ev-lens)" strokeWidth="2.8" />
          <path d="M20.2 20.2L27.2 27.2" stroke="#D97706" strokeWidth="3.6" strokeLinecap="round" />
          <circle cx="10.8" cy="10.8" r="2.2" fill="#FFFBEB" fillOpacity="0.85" />
        </svg>
      );
    case 'treesize':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <polygon points="16,3 6,16 11,16 7,24 25,24 21,16 26,16" fill="#2E8B57" />
          <rect x="14" y="24" width="4" height="5" rx="1" fill="#8B5A2B" />
          <path d="M16 3L21 16H16V3Z" fill="#4ADE80" fillOpacity="0.35" />
        </svg>
      );
    case 'steampp':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="home-watt-g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#2563EB" />
            </linearGradient>
          </defs>
          <path d="M4 9L9.8 25H13.6L16 16.5L18.4 25H22.2L28 9H23.8L20.1 20L17.6 10.5H14.4L11.9 20L8.2 9H4Z" fill="url(#home-watt-g)" />
        </svg>
      );
    case 'uuremote':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M16 4L25 13L18 22L16 4Z" fill="#0066FF" />
          <path d="M4 17L19 14L27 18L13 25L4 17Z" fill="#00D2FF" fillOpacity="0.9" />
          <path d="M16 14L21 21L17 28L14 21L16 14Z" fill="#0052D9" />
        </svg>
      );
    case 'excalidraw':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path
            d="M7 23L22 8L25 11L10 26L5.5 27.5L7 23Z"
            fill="#6965DB"
            stroke="#514BC4"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M19 11L22 14" stroke="#E0DFFF" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M6 12C8 8 13 6 17 8" stroke="#6965DB" strokeWidth="2" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'carbon':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="3" y="5" width="26" height="22" rx="5" fill="#18181B" />
          <circle cx="8" cy="10" r="1.6" fill="#FF5F56" />
          <circle cx="13" cy="10" r="1.6" fill="#FFBD2E" />
          <circle cx="18" cy="10" r="1.6" fill="#27C93F" />
          <path d="M8 16.5H17M8 21H22" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'codesandbox':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path
            d="M16 3L27.5 9.6V22.4L16 29L4.5 22.4V9.6L16 3Z"
            fill="none"
            stroke="#22C55E"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M16 3V16M16 16L27.5 9.6M16 16L4.5 9.6M16 16V29"
            stroke="#16A34A"
            strokeWidth="1.8"
          />
        </svg>
      );
    case 'photopea':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path
            d="M16 4C22.5 4 27 9 27 15.5C27 22.5 21.5 28 14.5 28C9 28 5 24 5 18.5C5 13 9 9.5 14 9.5C18 9.5 21 12.2 21 16C21 19.2 18.6 21.5 15.5 21.5C13 21.5 11.2 19.8 11.2 17.5"
            fill="none"
            stroke="#14B8A6"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <circle cx="15.5" cy="16.5" r="2.2" fill="#0D9488" />
        </svg>
      );
    case 'virustotal':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path
            d="M5 6H27V26H5L14.5 16L5 6ZM9.6 9.2L17.4 16L9.6 22.8H23.8V9.2H9.6Z"
            fill="#394EFF"
          />
        </svg>
      );
    case 'pdf24':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="4" y="4" width="24" height="24" rx="6" fill="#2563EB" />
          <text
            x="16"
            y="19.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="10.5"
            fontWeight="700"
            fontFamily="system-ui, sans-serif"
          >
            24
          </text>
        </svg>
      );
    case 'learngitbranching':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M9 7V25M9 17C9 12 22 14 22 9" stroke="#F05032" strokeWidth="2.6" strokeLinecap="round" fill="none" />
          <circle cx="9" cy="7" r="3" fill="#F05032" />
          <circle cx="9" cy="25" r="3" fill="#F05032" />
          <circle cx="22" cy="9" r="3" fill="#22C55E" />
        </svg>
      );
    case 'runoob':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path
            d="M16 5C10 6.5 6 12 6 18.5C6 23.5 10.5 27 16 27C21.5 27 26 23.5 26 18.5C26 12 22 6.5 16 5Z"
            fill="#65A30D"
          />
          <path d="M16 9V25M16 16L11 12.5M16 19L21 15.5" stroke="#ECFCCB" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
  }
}

const EXPAND_ESTIMATED_HEIGHT = 132;
const DEFAULT_TOP_SAFE_BOUNDARY = 96;

export default function HomeToolCard({
  tool,
  targetUrl,
  theme,
  downgraded,
  isDesktopViewport,
  isFavorite,
  isFavoritesView = false,
  onToggleFavorite,
  onSelectTool,
  topSafeBoundary = DEFAULT_TOP_SAFE_BOUNDARY,
  disableHoverExpand = false,
  isEditMode = false,
  isDragging = false,
  isDragOver = false,
  canMovePrev = false,
  canMoveNext = false,
  onMovePrev,
  onMoveNext,
  onRemoveFavorite,
  onLongPressTouchStart,
  onLongPressTouchMove,
  onLongPressTouchEnd,
  onLongPressMouseDown,
  onGripDragStart,
  suppressClickRef,
}: HomeToolCardProps) {
  const slotRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const directionLockedRef = useRef<boolean>(false);
  const [hovered, setHovered] = useState(false);
  const [expandDirection, setExpandDirection] = useState<'up' | 'down'>('up');
  const [favPulseKey, setFavPulseKey] = useState(0);

  const Icon = getHomeToolLucideIcon(tool);
  const meta = getHomeToolMeta(tool);
  const nativeAvailable = hasNativeIcon(meta);
  const isDirectExternal = targetUrl.startsWith('http');

  useEffect(() => {
    if (disableHoverExpand) {
      directionLockedRef.current = false;
      if (hovered) {
        setHovered(false);
      }
    }
  }, [disableHoverExpand, hovered]);

  const handleSlotEnter = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      if (!isDesktopViewport || disableHoverExpand) return;

      if (cardRef.current) {
        const rect = cardRef.current.getBoundingClientRect();
        cardRef.current.style.setProperty('--home-mx', `${e.clientX - rect.left}px`);
        cardRef.current.style.setProperty('--home-my', `${e.clientY - rect.top}px`);
      }

      if (!directionLockedRef.current && slotRef.current) {
        const slotRect = slotRef.current.getBoundingClientRect();
        const availableAbove = slotRect.top - topSafeBoundary;
        const nextDir: 'up' | 'down' =
          availableAbove < EXPAND_ESTIMATED_HEIGHT ? 'down' : 'up';
        setExpandDirection(nextDir);
        directionLockedRef.current = true;
      }

      setHovered(true);
    },
    [isDesktopViewport, disableHoverExpand, topSafeBoundary]
  );

  const handleSlotLeave = useCallback(() => {
    setHovered(false);
    directionLockedRef.current = false;
  }, []);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (downgraded || !cardRef.current || !isDesktopViewport) return;
      const rect = cardRef.current.getBoundingClientRect();
      cardRef.current.style.setProperty('--home-mx', `${e.clientX - rect.left}px`);
      cardRef.current.style.setProperty('--home-my', `${e.clientY - rect.top}px`);
    },
    [downgraded, isDesktopViewport]
  );

  const handleFavoriteClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isFavorite && !downgraded) {
      setFavPulseKey((k) => k + 1);
    }
    onToggleFavorite(tool.id);
  };

  // Native <Link> / <a> click handler: preserves middle-click / Ctrl+click / Cmd+click / right-click
  // while routing ordinary left-click on internal pages through the interruptible mist-dissolve transition.
  const handlePrimaryLinkClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (isEditMode || isDragging || suppressClickRef?.current) {
      e.preventDefault();
      return;
    }

    const isPlainLeftClick =
      e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

    if (isDirectExternal || !isPlainLeftClick) {
      onSelectTool(tool, { openInNewTab: true });
      return;
    }

    e.preventDefault();
    const rawRect = (cardRef.current || slotRef.current)?.getBoundingClientRect();
    const originRect = rawRect
      ? {
          left: rawRect.left,
          top: rawRect.top,
          width: rawRect.width,
          height: rawRect.height,
        }
      : undefined;
    onSelectTool(tool, { openInNewTab: false, originRect });
  };

  const handlePrimaryLinkAuxClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.button === 1 && !isEditMode && !isDragging) {
      onSelectTool(tool, { openInNewTab: true });
    }
  };

  const showNativeIcon = nativeAvailable && (hovered || !isDesktopViewport);
  const expanded =
    hovered && isDesktopViewport && !disableHoverExpand && !isEditMode && !isDragging;

  const expandPanelNode = (
    <div
      className="home-card-expand-panel relative z-10 pointer-events-none"
      data-testid={`home-expand-panel-${tool.id}`}
      aria-hidden={!expanded}
    >
      <div className="home-card-expand-inner">
        <div
          className={
            expandDirection === 'up'
              ? 'pb-2.5 border-b space-y-2'
              : 'pt-2.5 border-t space-y-2'
          }
          style={{
            borderColor: 'var(--home-divider)',
          }}
        >
          <p
            className="text-[12px] leading-[1.52]"
            style={{ color: 'var(--home-text-primary)' }}
          >
            {meta.detailDesc}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {meta.highlights.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium"
                style={{
                  backgroundColor: 'var(--home-tag-bg)',
                  border: '1px solid var(--home-tag-border)',
                  color: 'var(--home-tag-ink)',
                }}
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  const primaryLinkClass = `home-card-primary-link block text-[15px] font-semibold tracking-tight truncate ${
    isEditMode
      ? 'pointer-events-none'
      : 'after:content-[""] after:absolute after:inset-0 after:z-[1] after:rounded-[20px]'
  }`;

  return (
    /* Fixed equal-height stationary grid slot (0px height variance across all cards) */
    <div
      ref={slotRef}
      data-tool-id={tool.id}
      onPointerEnter={handleSlotEnter}
      onPointerLeave={handleSlotLeave}
      onTouchStart={(e) => onLongPressTouchStart?.(e, tool.id)}
      onTouchMove={(e) => onLongPressTouchMove?.(e)}
      onTouchEnd={() => onLongPressTouchEnd?.()}
      onTouchCancel={() => onLongPressTouchEnd?.()}
      onMouseDown={(e) => onLongPressMouseDown?.(e, tool.id)}
      onContextMenu={(e) => {
        if (isDragging || isEditMode || (isFavoritesView && !isDesktopViewport)) {
          e.preventDefault();
        }
      }}
      className={`relative h-[168px] ${isFavoritesView ? 'home-fav-slot' : ''}`}
      data-testid={`home-tool-slot-${tool.id}`}
    >
      <div
        ref={cardRef}
        onPointerMove={handlePointerMove}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
        }}
        data-testid={`home-tool-card-${tool.id}`}
        data-theme={theme}
        data-hovered={hovered ? 'true' : 'false'}
        data-expanded={expanded ? 'true' : 'false'}
        data-expand-direction={expandDirection}
        data-icon-state={showNativeIcon ? 'native' : 'vector'}
        data-edit-mode={isEditMode ? 'true' : 'false'}
        className={`home-card-shell group absolute inset-x-0 ${
          expandDirection === 'up' ? 'bottom-0' : 'top-0'
        } min-h-full flex flex-col justify-between p-3.5 sm:p-4 select-none ${
          isEditMode ? '' : 'cursor-pointer'
        } ${isDragging ? 'home-card-dragging' : ''} ${
          isDragOver ? 'home-card-drag-over' : ''
        }`}
        style={{
          zIndex: isDragging ? 42 : hovered ? 36 : 1,
          transform: expanded ? 'scale(1.025)' : 'scale(1)',
        }}
      >
        {/* Local pointer-tracked border-glow ONLY */}
        {!downgraded && isDesktopViewport && (
          <div
            className="home-card-border-glow"
            aria-hidden="true"
            data-testid={`home-border-glow-${tool.id}`}
          />
        )}

        {/* Skin-semantic 320ms halo pulse on favorite */}
        {favPulseKey > 0 && (
          <span
            key={favPulseKey}
            className="home-fav-pulse-ring"
            aria-hidden="true"
          />
        )}

        {/* Upward Expansion */}
        {expandDirection === 'up' && expandPanelNode}

        {/* Core Static Card Area (exact 168px base rhythm) */}
        <div className="flex flex-col justify-between flex-1 gap-3">
          {/* Top Row: Two-state Direct Switch Icon + Restrained External Badge & Actions */}
          <div className="flex items-start justify-between gap-1.5">
            <div
              className={`relative z-10 pointer-events-none ${
                isEditMode ? 'w-9 h-9 sm:w-11 sm:h-11' : 'w-11 h-11'
              } rounded-[14px] flex items-center justify-center shrink-0`}
              style={
                showNativeIcon
                  ? {
                      background: 'transparent',
                      border: '1px solid transparent',
                    }
                  : {
                      background: 'var(--home-icon-bg)',
                      border: '1px solid var(--home-icon-border)',
                      boxShadow: 'inset 0 1px 0 var(--home-icon-inset)',
                    }
              }
            >
              {showNativeIcon ? (
                meta.nativeImageSrc ? (
                  <img
                    src={meta.nativeImageSrc}
                    alt=""
                    draggable={false}
                    className="w-8 h-8 object-contain rounded-lg"
                  />
                ) : meta.nativeBrandId ? (
                  <NativeBrandSvg brandId={meta.nativeBrandId} />
                ) : null
              ) : (
                <Icon
                  className={`w-5 h-5 ${
                    hovered && !nativeAvailable
                      ? 'scale-[1.08] transition-transform duration-150'
                      : ''
                  }`}
                  style={{ color: 'var(--home-accent-ink)' }}
                  strokeWidth={1.8}
                />
              )}
            </div>

            {/* Right Corner: Independent Sibling Action Controls (z-20, above stretched link) */}
            <div className="relative z-20 flex items-center justify-end gap-1 min-h-[28px]">
              {isEditMode ? (
                <>
                  {onGripDragStart && (
                    <span
                      data-card-action="true"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        onGripDragStart(e, tool.id);
                      }}
                      title="按住拖拽排序"
                      aria-label={`拖拽排序 ${tool.name}`}
                      data-testid={`home-fav-grip-${tool.id}`}
                      className="hidden sm:flex w-7 h-7 rounded-lg items-center justify-center cursor-grab active:cursor-grabbing"
                      style={{
                        backgroundColor: 'var(--home-chip-muted-bg)',
                        color: 'var(--home-text-secondary)',
                      }}
                    >
                      <GripVertical className="w-3.5 h-3.5" />
                    </span>
                  )}
                  <button
                    type="button"
                    data-card-action="true"
                    disabled={!canMovePrev}
                    onClick={(e) => {
                      e.stopPropagation();
                      onMovePrev?.();
                    }}
                    aria-label={`前移 ${tool.name}`}
                    title="前移"
                    data-testid={`home-fav-move-prev-${tool.id}`}
                    className="w-7 h-7 rounded-lg flex items-center justify-center transition-opacity disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                    style={{
                      backgroundColor: 'var(--home-tag-bg)',
                      color: 'var(--home-tag-ink)',
                    }}
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    data-card-action="true"
                    disabled={!canMoveNext}
                    onClick={(e) => {
                      e.stopPropagation();
                      onMoveNext?.();
                    }}
                    aria-label={`后移 ${tool.name}`}
                    title="后移"
                    data-testid={`home-fav-move-next-${tool.id}`}
                    className="w-7 h-7 rounded-lg flex items-center justify-center transition-opacity disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                    style={{
                      backgroundColor: 'var(--home-tag-bg)',
                      color: 'var(--home-tag-ink)',
                    }}
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    data-card-action="true"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveFavorite?.();
                    }}
                    aria-label={`取消收藏 ${tool.name}`}
                    title="移除收藏"
                    data-testid={`home-fav-remove-${tool.id}`}
                    className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer"
                    style={{
                      backgroundColor: 'var(--home-chip-muted-bg)',
                      color: 'var(--home-text-primary)',
                    }}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </>
              ) : (
                <>
                  {meta.isExternalOrApp && (!hovered || !isDesktopViewport) && (
                    <span
                      className="pointer-events-none inline-flex items-center justify-center w-6 h-6 rounded-lg text-[10px] font-medium"
                      title={tool.externalUrl ? '外部网站' : '软件下载'}
                      data-testid={`home-ext-badge-${tool.id}`}
                      style={{
                        backgroundColor: 'var(--home-chip-muted-bg)',
                        color: 'var(--home-text-secondary)',
                      }}
                    >
                      <ExternalLink className="w-3 h-3" />
                    </span>
                  )}

                  {/* Desktop Hover/Focus-revealed new-tab jump action */}
                  {isDesktopViewport && (
                    <a
                      href={targetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-card-action="true"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectTool(tool, { openInNewTab: true });
                      }}
                      aria-label={`新标签打开 ${tool.name}`}
                      title="新标签打开"
                      data-testid={`home-newtab-${tool.id}`}
                      className={`w-7 h-7 rounded-full flex items-center justify-center transition-opacity duration-150 ${
                        hovered
                          ? 'opacity-100'
                          : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100'
                      }`}
                      style={{
                        color: 'var(--home-tag-ink)',
                        backgroundColor: 'var(--home-tag-bg)',
                      }}
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  )}

                  {/* Favorite button: always visible on mobile/touch (<1024px or coarse pointer) and when favorited; revealed on hover or keyboard focus-within on desktop */}
                  <button
                    type="button"
                    data-card-action="true"
                    onClick={handleFavoriteClick}
                    aria-label={isFavorite ? `取消收藏 ${tool.name}` : `收藏 ${tool.name}`}
                    aria-pressed={isFavorite}
                    data-testid={`home-fav-${tool.id}`}
                    data-favorited={isFavorite ? 'true' : 'false'}
                    className={`${
                      isDesktopViewport ? 'w-7 h-7' : 'w-8 h-8'
                    } rounded-full flex items-center justify-center transition-all duration-150 active:scale-90 cursor-pointer ${
                      !isDesktopViewport || isFavorite || hovered
                        ? 'opacity-100'
                        : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100'
                    }`}
                    style={{
                      backgroundColor: isFavorite
                        ? 'var(--site-fav-heart-bg)'
                        : 'var(--home-chip-muted-bg)',
                      border: isFavorite
                        ? '1px solid var(--site-fav-heart-border)'
                        : '1px solid var(--home-border-subtle)',
                      boxShadow: isFavorite
                        ? '0 0 12px var(--site-fav-heart-glow)'
                        : 'none',
                    }}
                  >
                    <Heart
                      className="w-3.5 h-3.5 transition-transform duration-150"
                      fill={isFavorite ? 'currentColor' : 'none'}
                      style={{
                        color: isFavorite
                          ? 'var(--site-fav-heart)'
                          : 'var(--home-text-secondary)',
                      }}
                      strokeWidth={1.9}
                    />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Bottom Static Typography: Native <Link>/<a> Primary Navigation Carrier + Short Purpose */}
          <div className="min-w-0">
            <h3 className="mb-1 min-w-0" style={{ color: 'var(--home-text-primary)' }}>
              {isDirectExternal ? (
                <a
                  href={targetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  draggable={false}
                  tabIndex={isEditMode ? -1 : 0}
                  onClick={handlePrimaryLinkClick}
                  onAuxClick={handlePrimaryLinkAuxClick}
                  data-testid={`home-tool-link-${tool.id}`}
                  className={primaryLinkClass}
                >
                  {tool.name}
                </a>
              ) : (
                <Link
                  href={targetUrl}
                  draggable={false}
                  tabIndex={isEditMode ? -1 : 0}
                  onClick={handlePrimaryLinkClick}
                  onAuxClick={handlePrimaryLinkAuxClick}
                  data-testid={`home-tool-link-${tool.id}`}
                  className={primaryLinkClass}
                >
                  {tool.name}
                </Link>
              )}
            </h3>
            <p
              className="relative z-10 pointer-events-none text-[12.5px] leading-[1.45] truncate"
              style={{ color: 'var(--home-text-secondary)' }}
            >
              {meta.shortDesc}
            </p>
          </div>
        </div>

        {/* Downward Avoidance Overlay */}
        {expandDirection === 'down' && expandPanelNode}
      </div>
    </div>
  );
}
