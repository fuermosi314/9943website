'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import {
  ArrowUpDown,
  Check,
  Clock,
  Command,
  Compass,
  Cpu,
  FileText,
  Gamepad2,
  Globe,
  Heart,
  Image as ImageIcon,
  Layers,
  Search,
  SlidersHorizontal,
  Sparkles,
  Terminal,
  X,
} from 'lucide-react';
import {
  categories,
  getToolsByCategory,
  tools,
  type Tool,
} from '@/lib/tools';
import {
  addToolHistory,
  getToolFavorites,
  getToolHistory,
  setToolFavorites,
} from '@/lib/storage';
import HomeAtmosphere, {
  HOME_SKIN_META,
  type HomeSkin,
  type HomeTheme,
} from './HomeAtmosphere';
import HomeBrandBadge from './HomeBrandBadge';
import HomeCommandModal from './HomeCommandModal';
import HomeCursorAndRipple, { DEFAULT_CURSOR_COLOR } from './HomeCursorAndRipple';
import HomeGlassAssistant from './HomeGlassAssistant';
import HomeMobileDock from './HomeMobileDock';
import HomeSettingsPanel, {
  DEFAULT_HOME_PREFS,
  HOME_PREFS_STORAGE_KEY,
  type HomePreferences,
} from './HomeSettingsPanel';
import HomeThemeToggle from './HomeThemeToggle';
import HomeTechTitle from './HomeTechTitle';
import HomeToolCard from './HomeToolCard';
import { searchHomeTools } from './homeSearch';
import {
  computeSolarAtmosphere,
  type SolarAtmosphereSnapshot,
} from './homeSolarAtmosphere';
import './home.css';

interface HomeToast {
  id: number;
  title: string;
}

interface HomeReturnState {
  category: string;
  toolCategory?: string;
  searchQuery?: string;
  scrollY?: number;
  savedAt: number;
}

const FAV_SORT_HINT_KEY = '9943-fav-sort-hint-seen';
const RETURN_STATE_KEY = '9943-home-return-state';
const RETURN_STATE_TTL_MS = 30 * 60 * 1000;

const VALID_TOOL_ID_SET = new Set(tools.map((t) => t.id));

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  all: Layers,
  favorites: Heart,
  history: Clock,
  image: ImageIcon,
  document: FileText,
  dev: Terminal,
  life: Compass,
  entertainment: Gamepad2,
  website: Globe,
  software: Cpu,
};

const SHORT_CATEGORY_LABEL: Record<string, string> = {
  all: '全部',
  favorites: '收藏',
  history: '最近',
  image: '图片',
  document: '文档',
  dev: '开发',
  life: '生活',
  entertainment: '娱乐',
  website: '网站',
  software: '软件',
};

const FULL_CATEGORY_LABEL: Record<string, string> = {
  all: '全部工具',
  favorites: '我的收藏',
  history: '最近使用',
  image: '图片工具',
  document: '文档工具',
  dev: '开发工具',
  life: '生活工具',
  entertainment: '娱乐工具',
  website: '网站工具',
  software: '软件工具',
};

const ORDERED_CATEGORY_IDS = [
  'all',
  'image',
  'document',
  'dev',
  'life',
  'entertainment',
  'website',
  'software',
  'favorites',
  'history',
];

const VALID_CATEGORY_SET = new Set(ORDERED_CATEGORY_IDS);

function sanitizeToolIds(ids: string[]): string[] {
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const id of ids) {
    if (VALID_TOOL_ID_SET.has(id) && !seen.has(id)) {
      seen.add(id);
      cleaned.push(id);
    }
  }
  return cleaned;
}

function getCurrentScrollY(): number {
  if (typeof window === 'undefined') return 0;
  if (document.body.style.position === 'fixed') {
    const topVal = parseInt(document.body.style.top || '0', 10);
    if (!Number.isNaN(topVal) && topVal <= 0) {
      return Math.abs(topVal);
    }
  }
  return window.scrollY;
}

function loadSavedPrefs(): HomePreferences {
  if (typeof window === 'undefined') return DEFAULT_HOME_PREFS;
  try {
    const raw = window.localStorage.getItem(HOME_PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_HOME_PREFS;
    const parsed = JSON.parse(raw) as Partial<HomePreferences>;
    const skin: HomeSkin =
      parsed.skin === 'forest-sage' ? 'forest-sage' : 'sky-blue';
    const theme: HomeTheme = parsed.theme === 'dark' ? 'dark' : 'light';
    const customCursorEnabled =
      typeof parsed.customCursorEnabled === 'boolean'
        ? parsed.customCursorEnabled
        : true;
    const cursorColor =
      typeof parsed.cursorColor === 'string' &&
      /^#[0-9a-fA-F]{6}$/.test(parsed.cursorColor)
        ? parsed.cursorColor.toUpperCase()
        : DEFAULT_CURSOR_COLOR;
    const forceCssDowngrade =
      typeof parsed.forceCssDowngrade === 'boolean'
        ? parsed.forceCssDowngrade
        : false;
    return {
      skin,
      theme,
      customCursorEnabled,
      cursorColor,
      forceCssDowngrade,
    };
  } catch {
    return DEFAULT_HOME_PREFS;
  }
}

function buildToolTargetUrl(tool: Tool, activeCategory: string): string {
  const baseUrl = tool.path;
  if (activeCategory === 'favorites' || activeCategory === 'history') {
    const sep = baseUrl.includes('?') ? '&' : '?';
    return `${baseUrl}${sep}from=${activeCategory}`;
  }
  return baseUrl;
}

export default function HomeShowcase() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialUrlCat = searchParams.get('category');

  const [prefs, setPrefs] = useState<HomePreferences>(DEFAULT_HOME_PREFS);
  const [prefsHydrated, setPrefsHydrated] = useState<boolean>(false);
  const prefsRef = useRef<HomePreferences>(prefs);
  prefsRef.current = prefs;

  const [activeCategory, setActiveCategory] = useState<string>(() =>
    initialUrlCat && VALID_CATEGORY_SET.has(initialUrlCat) ? initialUrlCat : 'all'
  );
  const [hoveredRailCat, setHoveredRailCat] = useState<string | null>(null);
  const [hoveredRibbonCat, setHoveredRibbonCat] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [commandOpen, setCommandOpen] = useState<boolean>(false);
  const [toast, setToast] = useState<HomeToast | null>(null);
  const [railExpanded, setRailExpanded] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [settingsAnchor, setSettingsAnchor] = useState<'rail' | 'ribbon' | 'mobile'>('rail');
  const [assistantOpen, setAssistantOpen] = useState<boolean>(false);
  const [topSafeBoundary, setTopSafeBoundary] = useState<number>(96);
  const [isDesktopViewport, setIsDesktopViewport] = useState<boolean>(true);

  // Favorites & history synced to existing production storage contracts (sanitized against lib/tools.ts)
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [historyIds, setHistoryIds] = useState<string[]>([]);

  // Favorites Dual-Track Sorting state
  const [favoritesEditMode, setFavoritesEditMode] = useState<boolean>(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [favSortHintSeen, setFavSortHintSeen] = useState<boolean>(true);

  // Interruptible Mist-Dissolve Navigation Veil
  const [mistTransitioning, setMistTransitioning] = useState<boolean>(false);
  const mistTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mistFailsafeRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Solar Term & Time-of-Day snapshot
  const [solarSnapshot, setSolarSnapshot] = useState<SolarAtmosphereSnapshot | null>(null);

  // Refs for layout measurement, search restoration, drag sorting & mobile chip scrolling
  const headerRef = useRef<HTMLElement>(null);
  const ribbonRef = useRef<HTMLElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const mobileChipRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const preSearchStateRef = useRef<{ category: string; scrollY: number } | null>(null);
  const searchQueryRef = useRef<string>(searchQuery);
  searchQueryRef.current = searchQuery;

  // Drag-sort refs
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isDraggingRef = useRef<boolean>(false);
  const draggingIdRef = useRef<string | null>(null);
  const dragOverIdRef = useRef<string | null>(null);
  const dragStartPosRef = useRef<{ x: number; y: number } | null>(null);
  const suppressClickRef = useRef<boolean>(false);
  const autoScrollRafRef = useRef<number | null>(null);
  const lastPointerPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const favoriteIdsRef = useRef<string[]>(favoriteIds);
  favoriteIdsRef.current = favoriteIds;

  const refreshStorageData = useCallback(() => {
    setFavoriteIds(sanitizeToolIds(getToolFavorites()));
    setHistoryIds(sanitizeToolIds(getToolHistory().map((r) => r.toolId)));
  }, []);

  // Shared single viewport capability listener (eliminates per-card resize listeners)
  useEffect(() => {
    const mq = window.matchMedia?.('(hover: hover) and (pointer: fine)');
    const check = () => {
      const fine = mq?.matches ?? true;
      setIsDesktopViewport(window.innerWidth >= 1024 && fine);
    };
    check();
    window.addEventListener('resize', check, { passive: true });
    mq?.addEventListener?.('change', check);
    return () => {
      window.removeEventListener('resize', check);
      mq?.removeEventListener?.('change', check);
    };
  }, []);

  // Hydrate persisted preferences, favorites/history, solar snapshot, root home scope & return state
  useEffect(() => {
    const loaded = loadSavedPrefs();
    setPrefs(loaded);
    setPrefsHydrated(true);

    // Sync html scope & theme immediately on client mount; clean up on unmount when leaving '/'
    const rootEl = document.documentElement;
    rootEl.dataset.homeActive = 'true';
    rootEl.dataset.homeSkin = loaded.skin;
    rootEl.dataset.homeTheme = loaded.theme;

    refreshStorageData();
    setSolarSnapshot(computeSolarAtmosphere());

    try {
      setFavSortHintSeen(window.localStorage.getItem(FAV_SORT_HINT_KEY) === '1');
    } catch {
      setFavSortHintSeen(true);
    }

    // Restore return state from sessionStorage respecting URL ?category= & 30min TTL
    let clearReturnTimer: ReturnType<typeof setTimeout> | null = null;
    try {
      const rawReturn = window.sessionStorage.getItem(RETURN_STATE_KEY);
      if (rawReturn) {
        const parsed = JSON.parse(rawReturn) as Partial<HomeReturnState>;
        const now = Date.now();
        const isFresh =
          typeof parsed.savedAt === 'number' &&
          now - parsed.savedAt >= 0 &&
          now - parsed.savedAt <= RETURN_STATE_TTL_MS;

        if (!isFresh) {
          window.sessionStorage.removeItem(RETURN_STATE_KEY);
        } else {
          const urlCatRaw = new URLSearchParams(window.location.search).get('category');
          const urlCat =
            urlCatRaw && VALID_CATEGORY_SET.has(urlCatRaw) ? urlCatRaw : null;
          const savedCat =
            parsed.category && VALID_CATEGORY_SET.has(parsed.category)
              ? parsed.category
              : 'all';
          const savedQuery =
            typeof parsed.searchQuery === 'string' ? parsed.searchQuery.trim() : '';
          const hasSearchReturn = savedQuery.length > 0;
          const isSearchReturnLoop =
            hasSearchReturn &&
            (!urlCat || urlCat === savedCat || urlCat === parsed.toolCategory);

          const shouldApply = !urlCat || urlCat === savedCat || isSearchReturnLoop;

          if (shouldApply) {
            if (!urlCat) {
              setActiveCategory(savedCat);
              if (savedCat !== 'all') {
                try {
                  const url = new URL(window.location.href);
                  url.searchParams.set('category', savedCat);
                  window.history.replaceState(
                    null,
                    '',
                    `${url.pathname}${url.search}${url.hash}`
                  );
                } catch {
                  // ignore history error
                }
              }
            } else if (isSearchReturnLoop && urlCat !== savedCat) {
              setActiveCategory(savedCat);
              preSearchStateRef.current = {
                category: savedCat,
                scrollY: typeof parsed.scrollY === 'number' ? parsed.scrollY : 0,
              };
            }

            if (hasSearchReturn) {
              setSearchQuery(parsed.searchQuery as string);
            }

            if (typeof parsed.scrollY === 'number' && parsed.scrollY > 0) {
              const targetY = parsed.scrollY;
              requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                  window.scrollTo({ top: targetY, behavior: 'instant' });
                });
              });
            }

            // Delay removal slightly so React 18 StrictMode double-mount reads the same state cleanly
            clearReturnTimer = setTimeout(() => {
              try {
                window.sessionStorage.removeItem(RETURN_STATE_KEY);
              } catch {
                // ignore storage error
              }
            }, 450);
          } else {
            // User directly visited a URL with a different ?category=: strictly obey URL
            window.sessionStorage.removeItem(RETURN_STATE_KEY);
          }
        }
      }
    } catch {
      try {
        window.sessionStorage.removeItem(RETURN_STATE_KEY);
      } catch {
        // ignore
      }
    }

    const onVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        refreshStorageData();
      }
    };
    window.addEventListener('focus', onVisibilityOrFocus);
    document.addEventListener('visibilitychange', onVisibilityOrFocus);
    return () => {
      if (clearReturnTimer) clearTimeout(clearReturnTimer);
      window.removeEventListener('focus', onVisibilityOrFocus);
      document.removeEventListener('visibilitychange', onVisibilityOrFocus);
      delete document.documentElement.dataset.homeActive;
      delete document.documentElement.dataset.homeSkin;
      delete document.documentElement.dataset.homeTheme;
    };
  }, [refreshStorageData]);

  // Keep URL ?category= changes (e.g. client-side navigation back to /?category=xxx) synced
  useEffect(() => {
    const paramCat = searchParams.get('category');
    if (paramCat && VALID_CATEGORY_SET.has(paramCat)) {
      setActiveCategory(paramCat);
    }
  }, [searchParams]);

  // Persist preferences & keep html[data-home-*] synced after hydration
  useEffect(() => {
    if (!prefsHydrated) return;
    document.documentElement.dataset.homeActive = 'true';
    document.documentElement.dataset.homeSkin = prefs.skin;
    document.documentElement.dataset.homeTheme = prefs.theme;
    try {
      window.localStorage.setItem(HOME_PREFS_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // ignore storage quota / privacy mode errors
    }
  }, [prefs, prefsHydrated]);

  // Interruptible mist-dissolve safety listeners
  const resetMistTransition = useCallback(() => {
    if (mistTimerRef.current) {
      clearTimeout(mistTimerRef.current);
      mistTimerRef.current = null;
    }
    if (mistFailsafeRef.current) {
      clearTimeout(mistFailsafeRef.current);
      mistFailsafeRef.current = null;
    }
    setMistTransitioning(false);
  }, []);

  useEffect(() => {
    window.addEventListener('pageshow', resetMistTransition);
    window.addEventListener('popstate', resetMistTransition);
    const onHidden = () => {
      if (document.hidden) resetMistTransition();
    };
    document.addEventListener('visibilitychange', onHidden);
    return () => {
      resetMistTransition();
      window.removeEventListener('pageshow', resetMistTransition);
      window.removeEventListener('popstate', resetMistTransition);
      document.removeEventListener('visibilitychange', onHidden);
    };
  }, [resetMistTransition]);

  const triggerToast = useCallback((title: string) => {
    setToast({ id: Date.now(), title });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Dynamic top occlusion safe boundary
  useEffect(() => {
    let rafId = 0;
    const measure = () => {
      rafId = 0;
      const headerBottom = headerRef.current?.getBoundingClientRect().bottom ?? 76;
      let maxOcclusion = headerBottom;
      if (ribbonRef.current) {
        const style = window.getComputedStyle(ribbonRef.current);
        if (style.display !== 'none') {
          const rRect = ribbonRef.current.getBoundingClientRect();
          if (rRect.bottom > maxOcclusion && rRect.top < window.innerHeight) {
            maxOcclusion = rRect.bottom;
          }
        }
      }
      const next = Math.ceil(maxOcclusion + 16);
      setTopSafeBoundary((prev) => (prev === next ? prev : next));
    };

    const scheduleMeasure = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener('resize', scheduleMeasure, { passive: true });
    window.addEventListener('scroll', scheduleMeasure, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', scheduleMeasure);
      window.removeEventListener('scroll', scheduleMeasure);
    };
  }, []);

  // Unified global keyboard shortcuts: Ctrl+K toggle + prioritized Esc close
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
        return;
      }
      if (e.key === 'Escape' || e.code === 'Escape') {
        if (commandOpen) {
          e.preventDefault();
          setCommandOpen(false);
        } else if (settingsOpen) {
          e.preventDefault();
          setSettingsOpen(false);
        } else if (assistantOpen) {
          e.preventDefault();
          setAssistantOpen(false);
        } else if (favoritesEditMode) {
          e.preventDefault();
          setFavoritesEditMode(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [commandOpen, settingsOpen, assistantOpen, favoritesEditMode]);

  const anyOverlayOpen = commandOpen || settingsOpen || assistantOpen;
  const searchActive = searchQuery.trim().length > 0;
  const isFavoritesView = activeCategory === 'favorites' && !searchActive;

  useEffect(() => {
    if (!isFavoritesView || favoriteIds.length === 0) {
      setFavoritesEditMode(false);
    }
  }, [isFavoritesView, favoriteIds.length]);

  const markSortHintSeen = useCallback(() => {
    setFavSortHintSeen(true);
    try {
      window.localStorage.setItem(FAV_SORT_HINT_KEY, '1');
    } catch {
      // ignore storage errors
    }
  }, []);

  // ===== Favorites Dual-Track Sorting Logic (side-effects kept strictly outside setState updaters) =====
  const stopAutoScroll = useCallback(() => {
    if (autoScrollRafRef.current) {
      cancelAnimationFrame(autoScrollRafRef.current);
      autoScrollRafRef.current = null;
    }
  }, []);

  const applyLiveReorder = useCallback((fromId: string, overId: string) => {
    if (fromId === overId) return;
    const prev = favoriteIdsRef.current;
    const fromIdx = prev.indexOf(fromId);
    const toIdx = prev.indexOf(overId);
    if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return;
    const next = [...prev];
    next.splice(fromIdx, 1);
    next.splice(toIdx, 0, fromId);
    favoriteIdsRef.current = next;
    setFavoriteIds(next);
    setToolFavorites(next);
  }, []);

  const updateDragTargetAtPoint = useCallback(
    (clientX: number, clientY: number) => {
      if (!isDraggingRef.current || !draggingIdRef.current) return;
      const el = document.elementFromPoint(clientX, clientY);
      const slot = el?.closest('[data-tool-id]');
      const overId = slot?.getAttribute('data-tool-id');
      if (overId && overId !== draggingIdRef.current) {
        dragOverIdRef.current = overId;
        setDragOverId(overId);
        applyLiveReorder(draggingIdRef.current, overId);
      }
    },
    [applyLiveReorder]
  );

  const startAutoScroll = useCallback(
    (clientY: number) => {
      lastPointerPosRef.current.y = clientY;
      if (autoScrollRafRef.current) return;
      const EDGE = 80;
      const MAX_SPEED = 11;
      const tick = () => {
        if (!isDraggingRef.current) {
          autoScrollRafRef.current = null;
          return;
        }
        const y = lastPointerPosRef.current.y;
        const vh = window.innerHeight;
        let dy = 0;
        if (y < EDGE) dy = -MAX_SPEED * (1 - y / EDGE);
        else if (y > vh - EDGE) dy = MAX_SPEED * (1 - (vh - y) / EDGE);
        if (dy !== 0) {
          window.scrollBy({ top: dy, behavior: 'instant' });
          updateDragTargetAtPoint(lastPointerPosRef.current.x, y);
        }
        autoScrollRafRef.current = requestAnimationFrame(tick);
      };
      autoScrollRafRef.current = requestAnimationFrame(tick);
    },
    [updateDragTargetAtPoint]
  );

  const activateDrag = useCallback(
    (toolId: string) => {
      if (!isFavoritesView) return;
      isDraggingRef.current = true;
      draggingIdRef.current = toolId;
      suppressClickRef.current = true;
      setDraggingId(toolId);
      markSortHintSeen();
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(15);
        } catch {
          // ignore vibrate unsupported
        }
      }
    },
    [isFavoritesView, markSortHintSeen]
  );

  const finishDrag = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    dragStartPosRef.current = null;
    stopAutoScroll();
    if (isDraggingRef.current) {
      setToolFavorites(favoriteIdsRef.current);
      isDraggingRef.current = false;
      draggingIdRef.current = null;
      dragOverIdRef.current = null;
      setDraggingId(null);
      setDragOverId(null);
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 120);
    }
  }, [stopAutoScroll]);

  const handleLongPressTouchStart = useCallback(
    (e: React.TouchEvent, toolId: string) => {
      if (!isFavoritesView) return;
      const target = e.target as Element | null;
      if (target?.closest('button, [data-card-action="true"]')) return;
      const touch = e.touches[0];
      if (!touch) return;
      dragStartPosRef.current = { x: touch.clientX, y: touch.clientY };
      lastPointerPosRef.current = { x: touch.clientX, y: touch.clientY };
      if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = setTimeout(() => {
        activateDrag(toolId);
      }, 500);
    },
    [isFavoritesView, activateDrag]
  );

  const handleLongPressTouchMove = useCallback((e: React.TouchEvent) => {
    if (!dragStartPosRef.current || isDraggingRef.current) return;
    const touch = e.touches[0];
    if (!touch) return;
    const dx = touch.clientX - dragStartPosRef.current.x;
    const dy = touch.clientY - dragStartPosRef.current.y;
    if (dx * dx + dy * dy > 100) {
      if (longPressTimerRef.current) {
        clearTimeout(longPressTimerRef.current);
        longPressTimerRef.current = null;
      }
      dragStartPosRef.current = null;
    }
  }, []);

  const handleLongPressMouseDown = useCallback(
    (e: React.MouseEvent, toolId: string) => {
      if (!isFavoritesView || e.button !== 0) return;
      const target = e.target as Element | null;
      if (target?.closest('button, [data-card-action="true"]')) return;
      dragStartPosRef.current = { x: e.clientX, y: e.clientY };
      lastPointerPosRef.current = { x: e.clientX, y: e.clientY };
      if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = setTimeout(() => {
        activateDrag(toolId);
      }, 500);
    },
    [isFavoritesView, activateDrag]
  );

  const handleGripDragStart = useCallback(
    (e: React.PointerEvent, toolId: string) => {
      if (!isFavoritesView) return;
      e.preventDefault();
      lastPointerPosRef.current = { x: e.clientX, y: e.clientY };
      activateDrag(toolId);
    },
    [isFavoritesView, activateDrag]
  );

  useEffect(() => {
    const gridEl = gridRef.current;

    const onNativeTouchMove = (e: TouchEvent) => {
      if (!isDraggingRef.current) return;
      e.preventDefault();
      const touch = e.touches[0];
      if (!touch) return;
      lastPointerPosRef.current = { x: touch.clientX, y: touch.clientY };
      startAutoScroll(touch.clientY);
      updateDragTargetAtPoint(touch.clientX, touch.clientY);
    };

    const onWindowMouseMove = (e: MouseEvent) => {
      if (dragStartPosRef.current && !isDraggingRef.current) {
        const dx = e.clientX - dragStartPosRef.current.x;
        const dy = e.clientY - dragStartPosRef.current.y;
        if (dx * dx + dy * dy > 100 && longPressTimerRef.current) {
          clearTimeout(longPressTimerRef.current);
          longPressTimerRef.current = null;
          dragStartPosRef.current = null;
        }
      }
      if (!isDraggingRef.current) return;
      e.preventDefault();
      lastPointerPosRef.current = { x: e.clientX, y: e.clientY };
      startAutoScroll(e.clientY);
      updateDragTargetAtPoint(e.clientX, e.clientY);
    };

    const onWindowUp = () => finishDrag();

    gridEl?.addEventListener('touchmove', onNativeTouchMove, { passive: false });
    window.addEventListener('mousemove', onWindowMouseMove);
    window.addEventListener('mouseup', onWindowUp);
    window.addEventListener('touchend', onWindowUp);
    window.addEventListener('touchcancel', onWindowUp);
    return () => {
      gridEl?.removeEventListener('touchmove', onNativeTouchMove);
      window.removeEventListener('mousemove', onWindowMouseMove);
      window.removeEventListener('mouseup', onWindowUp);
      window.removeEventListener('touchend', onWindowUp);
      window.removeEventListener('touchcancel', onWindowUp);
    };
  }, [finishDrag, startAutoScroll, updateDragTargetAtPoint]);

  const handleMoveFavorite = useCallback(
    (toolId: string, delta: -1 | 1) => {
      markSortHintSeen();
      const prev = favoriteIdsRef.current;
      const idx = prev.indexOf(toolId);
      const targetIdx = idx + delta;
      if (idx === -1 || targetIdx < 0 || targetIdx >= prev.length) return;
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(targetIdx, 0, moved);
      favoriteIdsRef.current = next;
      setFavoriteIds(next);
      setToolFavorites(next);
    },
    [markSortHintSeen]
  );

  // ===== Preferences & Theme (side-effects kept strictly outside setState updaters) =====
  const updatePrefs = useCallback(
    (patch: Partial<HomePreferences>) => {
      const prev = prefsRef.current;
      const next = { ...prev, ...patch };
      prefsRef.current = next;
      setPrefs(next);

      if (patch.skin && patch.skin !== prev.skin) {
        const meta = HOME_SKIN_META[patch.skin];
        triggerToast(`已切换皮肤 · ${meta.name}`);
      } else if (
        typeof patch.forceCssDowngrade === 'boolean' &&
        patch.forceCssDowngrade !== prev.forceCssDowngrade
      ) {
        triggerToast(
          patch.forceCssDowngrade
            ? '已开启省电 / 简洁背景模式'
            : '已恢复柔和动态极光背景'
        );
      } else if (
        typeof patch.customCursorEnabled === 'boolean' &&
        patch.customCursorEnabled !== prev.customCursorEnabled
      ) {
        triggerToast(
          patch.customCursorEnabled ? '已启用自定义矢量指针' : '已切换为系统原生指针'
        );
      }
    },
    [triggerToast]
  );

  const orderedCategories = useMemo(() => {
    return ORDERED_CATEGORY_IDS.map((id) =>
      categories.find((c) => c.id === id)
    ).filter(Boolean) as typeof categories;
  }, []);

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {
      all: tools.length,
      favorites: favoriteIds.length,
      history: historyIds.length,
    };
    for (const cat of categories) {
      if (cat.id !== 'all' && cat.id !== 'favorites' && cat.id !== 'history') {
        map[cat.id] = getToolsByCategory(cat.id).length;
      }
    }
    return map;
  }, [favoriteIds.length, historyIds.length]);

  const displayTools = useMemo(() => {
    if (searchQuery.trim()) return searchHomeTools(searchQuery);
    if (activeCategory === 'favorites') {
      return favoriteIds
        .map((id) => tools.find((t) => t.id === id))
        .filter(Boolean) as Tool[];
    }
    if (activeCategory === 'history') {
      return historyIds
        .map((id) => tools.find((t) => t.id === id))
        .filter(Boolean) as Tool[];
    }
    return getToolsByCategory(activeCategory);
  }, [activeCategory, searchQuery, favoriteIds, historyIds]);

  const handleToggleTheme = useCallback(() => {
    const prev = prefsRef.current;
    const nextTheme: HomeTheme = prev.theme === 'light' ? 'dark' : 'light';
    const next = { ...prev, theme: nextTheme };
    prefsRef.current = next;
    setPrefs(next);
    const meta = HOME_SKIN_META[prev.skin];
    triggerToast(
      nextTheme === 'light'
        ? `${meta.lightFullName} · 浅色`
        : `${meta.darkFullName} · 深色`
    );
  }, [triggerToast]);

  const handleCardFavorite = useCallback(
    (toolId: string) => {
      const target = tools.find((t) => t.id === toolId);
      const prev = favoriteIdsRef.current;
      const already = prev.includes(toolId);
      const next = already
        ? prev.filter((id) => id !== toolId)
        : [...prev, toolId];
      favoriteIdsRef.current = next;
      setFavoriteIds(next);
      setToolFavorites(next);
      triggerToast(
        already
          ? `已取消收藏 · ${target?.name ?? toolId}`
          : `已收藏 · ${target?.name ?? toolId}`
      );
    },
    [triggerToast]
  );

  // Interruptible Mist-Dissolve Navigation + Return State Persistence + ?from= Contract
  const handleCardSelect = useCallback(
    (tool: Tool, opts?: { openInNewTab?: boolean }) => {
      addToolHistory(tool.id);
      setHistoryIds(sanitizeToolIds(getToolHistory().map((r) => r.toolId)));

      const targetUrl = buildToolTargetUrl(tool, activeCategory);
      const isExternalSite = Boolean(tool.externalUrl) || tool.path.startsWith('http');
      const openInNewTab = Boolean(opts?.openInNewTab);

      // P1-2: Strictly do NOT write return state for external site tools or new-tab opens
      if (!isExternalSite && !openInNewTab) {
        try {
          const payload: HomeReturnState = {
            category: activeCategory,
            toolCategory: tool.category,
            searchQuery: searchQueryRef.current,
            scrollY: getCurrentScrollY(),
            savedAt: Date.now(),
          };
          window.sessionStorage.setItem(RETURN_STATE_KEY, JSON.stringify(payload));
        } catch {
          // ignore sessionStorage error
        }
      }

      if (openInNewTab) {
        return;
      }

      if (tool.path.startsWith('http')) {
        window.open(targetUrl, '_blank', 'noopener,noreferrer');
        return;
      }

      const reduced =
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
      if (reduced || prefsRef.current.forceCssDowngrade) {
        router.push(targetUrl);
        return;
      }

      // Interruptible 195ms glass mist dissolve with double-click guard and failsafe reset
      resetMistTransition();
      setMistTransitioning(true);
      mistTimerRef.current = setTimeout(() => {
        mistTimerRef.current = null;
        router.push(targetUrl);
      }, 195);
      mistFailsafeRef.current = setTimeout(() => {
        setMistTransitioning(false);
      }, 900);
    },
    [activeCategory, router, resetMistTransition]
  );

  // Search ↔ Category strict state consistency
  const syncCategoryToUrl = useCallback((catId: string) => {
    try {
      const url = new URL(window.location.href);
      if (catId === 'all') url.searchParams.delete('category');
      else url.searchParams.set('category', catId);
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    } catch {
      // ignore history errors
    }
  }, []);

  const handleSearchChange = useCallback(
    (nextValue: string) => {
      const hadQuery = searchQueryRef.current.trim().length > 0;
      const hasQuery = nextValue.trim().length > 0;

      if (!hadQuery && hasQuery) {
        preSearchStateRef.current = {
          category: activeCategory,
          scrollY: getCurrentScrollY(),
        };
        setFavoritesEditMode(false);
      } else if (hadQuery && !hasQuery) {
        const saved = preSearchStateRef.current;
        preSearchStateRef.current = null;
        if (saved) {
          setActiveCategory(saved.category);
          syncCategoryToUrl(saved.category);
          requestAnimationFrame(() => {
            window.scrollTo({ top: saved.scrollY, behavior: 'instant' });
          });
        }
      }
      searchQueryRef.current = nextValue;
      setSearchQuery(nextValue);
    },
    [activeCategory, syncCategoryToUrl]
  );

  const handleCategorySelect = useCallback(
    (catId: string) => {
      preSearchStateRef.current = null;
      searchQueryRef.current = '';
      setSearchQuery('');
      setFavoritesEditMode(false);
      setAssistantOpen(false);
      setActiveCategory(catId);
      syncCategoryToUrl(catId);

      const chipEl = mobileChipRefs.current[catId];
      if (chipEl && window.innerWidth < 1024) {
        chipEl.scrollIntoView({
          inline: 'center',
          behavior: 'smooth',
          block: 'nearest',
        });
      }
    },
    [syncCategoryToUrl]
  );

  const handleResetToAll = useCallback(() => {
    preSearchStateRef.current = null;
    searchQueryRef.current = '';
    setSearchQuery('');
    setFavoritesEditMode(false);
    setActiveCategory('all');
    syncCategoryToUrl('all');
  }, [syncCategoryToUrl]);

  const openSettingsFrom = useCallback((anchor: 'rail' | 'ribbon' | 'mobile') => {
    setSettingsAnchor(anchor);
    setSettingsOpen((prev) => !prev);
  }, []);

  const activeCategoryLabel = searchActive
    ? `搜索「${searchQuery.trim()}」`
    : FULL_CATEGORY_LABEL[activeCategory] ?? '全部工具';

  const navSpring = prefs.forceCssDowngrade
    ? { duration: 0.14 }
    : { type: 'spring' as const, stiffness: 420, damping: 32 };

  const hoverSpring = prefs.forceCssDowngrade
    ? { duration: 0.12 }
    : { type: 'spring' as const, stiffness: 460, damping: 34 };

  const showOneTimeSortHint =
    isFavoritesView && favoriteIds.length > 0 && !favSortHintSeen && !favoritesEditMode;

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="home-scope relative min-h-screen w-full overflow-x-clip"
        data-testid="home-showcase-root"
        data-home-skin={prefsHydrated ? prefs.skin : undefined}
        data-home-theme={prefsHydrated ? prefs.theme : undefined}
        data-top-safe-boundary={topSafeBoundary}
      >
        {/* Living Atmosphere (Desktop WebGL2 SoftAurora <= 1 canvas; <1024px/power-save/reduced-motion -> 0 canvas) */}
        <HomeAtmosphere
          theme={prefs.theme}
          skin={prefs.skin}
          downgraded={prefs.forceCssDowngrade}
          hydrated={prefsHydrated}
          solarSnapshot={solarSnapshot}
        />

        {/* Desktop Rounded Narrow Native Hardware Cursor + Synced-Color Concentric Spring-Water Click Ripples */}
        <HomeCursorAndRipple
          theme={prefs.theme}
          downgraded={prefs.forceCssDowngrade}
          enabled={prefs.customCursorEnabled}
          cursorColor={prefs.cursorColor}
        />

        {/* Interruptible Mist-Dissolve Navigation Veil */}
        {mistTransitioning && (
          <div
            className="home-mist-transition-veil fixed inset-0 z-[95] pointer-events-none"
            aria-hidden="true"
            data-testid="home-mist-transition"
          />
        )}

        {/* Featherlight Dual-Theme Glass Toast */}
        <div className="fixed top-[116px] lg:top-[80px] inset-x-0 z-[55] flex justify-center px-3 pointer-events-none">
          <AnimatePresence>
            {toast && (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, y: -10, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.96 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                role="status"
                aria-live="polite"
                data-testid="home-toast"
                className="home-glass-surface pointer-events-auto relative flex items-center gap-2.5 px-4 py-2 rounded-full max-w-full overflow-hidden"
              >
                <Sparkles
                  className="w-3.5 h-3.5 shrink-0"
                  style={{ color: 'var(--home-accent-ink)' }}
                />
                <span
                  className="text-xs font-medium truncate"
                  style={{ color: 'var(--home-text-primary)' }}
                >
                  {toast.title}
                </span>
                <button
                  type="button"
                  onClick={() => setToast(null)}
                  aria-label="关闭提示"
                  className="p-0.5 rounded-full opacity-70 hover:opacity-100 cursor-pointer shrink-0"
                  style={{ color: 'var(--home-text-primary)' }}
                >
                  <X className="w-3 h-3" />
                </button>
                <span
                  className="home-toast-progress pointer-events-none absolute left-3 right-3 bottom-0 h-[1.5px] rounded-full"
                  style={{ background: 'var(--home-toast-grad)' }}
                  aria-hidden="true"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ====================================================================
         * MOBILE (< 1024px): Minimal Top Bar (9943 Badge + Theme Toggle + Settings)
         * ==================================================================== */}
        <header
          className="lg:hidden fixed top-0 inset-x-0 z-40 px-3 py-2"
          data-testid="home-mobile-header"
        >
          <div className="home-glass-surface flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-full">
            <HomeBrandBadge theme={prefs.theme} skin={prefs.skin} />
            <div className="flex items-center gap-1.5">
              <HomeThemeToggle
                theme={prefs.theme}
                skin={prefs.skin}
                onToggle={handleToggleTheme}
                compact
              />
              <button
                type="button"
                onClick={() => openSettingsFrom('mobile')}
                aria-expanded={settingsOpen && settingsAnchor === 'mobile'}
                aria-label="打开外观与省电设置"
                data-testid="home-mobile-settings-btn"
                data-home-settings-trigger="true"
                className="w-11 h-11 rounded-full flex items-center justify-center transition-colors cursor-pointer"
                style={{
                  backgroundColor: settingsOpen
                    ? 'var(--home-tag-bg)'
                    : 'transparent',
                  color: settingsOpen
                    ? 'var(--home-accent-ink)'
                    : 'var(--home-text-secondary)',
                }}
              >
                <SlidersHorizontal className="w-4 h-4" strokeWidth={1.9} />
              </button>
            </div>
          </div>
        </header>

        {/* ====================================================================
         * DESKTOP (>= 1024px): Detached Top Floating Glass Island
         * ==================================================================== */}
        <header
          ref={headerRef}
          className="hidden lg:block fixed top-3.5 left-1/2 -translate-x-1/2 z-40 w-[min(960px,calc(100vw-1.5rem))]"
          data-testid="home-desktop-header"
        >
          <div className="home-glass-surface flex items-center justify-between gap-3 px-3.5 py-2 rounded-full transition-colors duration-300">
            <HomeBrandBadge theme={prefs.theme} skin={prefs.skin} />

            {/* Center: Translucent Live Search (Pinyin + Fuzzy) + Ctrl+K Trigger */}
            <div className="flex-1 max-w-md min-w-0">
              <div
                className="home-focus-shell flex items-center gap-2 px-3 py-1.5 rounded-full"
                data-testid="home-desktop-search-shell"
                style={{
                  backgroundColor: 'var(--home-input-bg)',
                  border: '1px solid var(--home-border-subtle)',
                }}
              >
                <Search
                  className="w-4 h-4 shrink-0"
                  style={{ color: 'var(--home-accent-ink)' }}
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder={`检索 ${tools.length} 款工具（支持拼音/缩写）...`}
                  aria-label="搜索工具"
                  data-testid="home-search-input"
                  className="home-focus-inner w-full min-w-0 bg-transparent text-sm"
                  style={{ color: 'var(--home-text-primary)' }}
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => handleSearchChange('')}
                    aria-label="清空搜索"
                    data-testid="home-search-clear"
                    className="p-1 rounded-full shrink-0 cursor-pointer"
                    style={{ color: 'var(--home-text-secondary)' }}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setCommandOpen(true)}
                    aria-label="打开快捷检索面板"
                    data-testid="home-open-command"
                    className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-mono shrink-0 transition-colors cursor-pointer"
                    style={{
                      backgroundColor: 'var(--home-tag-bg)',
                      color: 'var(--home-tag-ink)',
                      border: '1px solid var(--home-tag-border)',
                    }}
                  >
                    <Command className="w-2.5 h-2.5" />K
                  </button>
                )}
              </div>
            </div>

            <div className="shrink-0">
              <HomeThemeToggle
                theme={prefs.theme}
                skin={prefs.skin}
                onToggle={handleToggleTheme}
              />
            </div>
          </div>
        </header>

        {/* Widescreen (>= 1600px) Fixed Left Category Rail */}
        <aside
          aria-label="左侧分类导航栏"
          data-testid="home-wide-left-rail"
          className="home-wide-rail fixed left-4 top-1/2 -translate-y-1/2 z-30"
        >
          <nav
            onMouseEnter={() => setRailExpanded(true)}
            onMouseLeave={() => {
              setRailExpanded(false);
              setHoveredRailCat(null);
            }}
            data-expanded={railExpanded || settingsOpen ? 'true' : 'false'}
            data-testid="home-rail-panel"
            className="home-rail-panel home-glass-surface flex flex-col gap-1 p-2 rounded-[22px] overflow-hidden"
          >
            {orderedCategories.map((cat) => {
              const Icon = CATEGORY_ICONS[cat.id] || Layers;
              const isActive = !searchActive && activeCategory === cat.id;
              const isHovered = hoveredRailCat === cat.id;
              const label = FULL_CATEGORY_LABEL[cat.id] || cat.name;
              const count = categoryCounts[cat.id] ?? 0;

              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategorySelect(cat.id)}
                  onMouseEnter={() => setHoveredRailCat(cat.id)}
                  data-testid={`home-rail-cat-${cat.id}`}
                  aria-pressed={isActive}
                  title={`${label} (${count})`}
                  className="relative flex items-center gap-2.5 h-10 px-2.5 rounded-xl text-left transition-colors duration-150 cursor-pointer"
                  style={{
                    color: isActive
                      ? 'var(--home-text-primary)'
                      : 'var(--home-text-secondary)',
                    opacity: searchActive ? 0.65 : 1,
                  }}
                >
                  {isHovered && !isActive && (
                    <motion.span
                      layoutId="home-rail-hover-track"
                      transition={hoverSpring}
                      data-testid="home-rail-hover-track"
                      className="absolute inset-0 rounded-xl pointer-events-none"
                      style={{
                        backgroundColor: 'var(--home-nav-hover-bg)',
                        border: '1px solid var(--home-nav-hover-border)',
                      }}
                      aria-hidden="true"
                    />
                  )}

                  {isActive && (
                    <motion.span
                      layoutId="home-rail-active-track"
                      transition={navSpring}
                      data-testid="home-rail-active-track"
                      className="absolute inset-0 rounded-xl pointer-events-none"
                      style={{
                        background: 'var(--home-nav-active-bg)',
                        border: '1px solid var(--home-nav-active-border)',
                        boxShadow: 'var(--home-nav-active-shadow)',
                      }}
                      aria-hidden="true"
                    >
                      <span
                        className="absolute left-[3px] top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-full"
                        style={{
                          backgroundColor: 'var(--home-pillar)',
                          boxShadow: '0 0 10px var(--home-pillar-glow)',
                        }}
                      />
                    </motion.span>
                  )}

                  <Icon
                    className="relative z-10 w-4 h-4 shrink-0"
                    style={{
                      color: isActive ? 'var(--home-accent-ink)' : 'currentColor',
                    }}
                    strokeWidth={isActive ? 2.1 : 1.8}
                  />
                  <span className="home-rail-label relative z-10 flex items-center justify-between flex-1 gap-2 whitespace-nowrap text-[13px] font-medium">
                    <span className="truncate">{label}</span>
                    <span
                      className="text-[11px] font-mono tabular-nums px-1.5 py-0.5 rounded-md shrink-0"
                      style={{
                        backgroundColor: 'var(--home-chip-muted-bg)',
                        color: 'var(--home-text-primary)',
                      }}
                    >
                      {count}
                    </span>
                  </span>
                </button>
              );
            })}

            <div
              className="my-1 mx-1.5 h-px"
              style={{ backgroundColor: 'var(--home-divider)' }}
              aria-hidden="true"
            />
            <button
              type="button"
              onClick={() => openSettingsFrom('rail')}
              onMouseEnter={() => setHoveredRailCat('__settings__')}
              aria-expanded={settingsOpen && settingsAnchor === 'rail'}
              aria-label="偏好设置"
              title="偏好设置"
              data-testid="home-rail-settings-btn"
              data-home-settings-trigger="true"
              className="relative flex items-center gap-2.5 h-10 px-2.5 rounded-xl text-left transition-colors duration-150 cursor-pointer"
              style={{
                color: settingsOpen
                  ? 'var(--home-text-primary)'
                  : 'var(--home-text-secondary)',
              }}
            >
              {hoveredRailCat === '__settings__' && !settingsOpen && (
                <motion.span
                  layoutId="home-rail-hover-track"
                  transition={hoverSpring}
                  className="absolute inset-0 rounded-xl pointer-events-none"
                  style={{
                    backgroundColor: 'var(--home-nav-hover-bg)',
                    border: '1px solid var(--home-nav-hover-border)',
                  }}
                  aria-hidden="true"
                />
              )}
              {settingsOpen && (
                <span
                  className="absolute inset-0 rounded-xl pointer-events-none"
                  style={{
                    background: 'var(--home-nav-active-bg)',
                    border: '1px solid var(--home-nav-active-border)',
                    boxShadow: 'var(--home-nav-active-shadow)',
                  }}
                  aria-hidden="true"
                />
              )}
              <SlidersHorizontal
                className="relative z-10 w-4 h-4 shrink-0"
                style={{
                  color: settingsOpen ? 'var(--home-accent-ink)' : 'currentColor',
                }}
                strokeWidth={1.9}
              />
              <span className="home-rail-label relative z-10 whitespace-nowrap text-[13px] font-medium">
                偏好设置
              </span>
            </button>
          </nav>
        </aside>

        {/* Main Spatial Canvas */}
        <main
          className="relative z-10 max-w-[1160px] mx-auto px-3 sm:px-6 pt-[72px] lg:pt-28 pb-[calc(6.75rem+env(safe-area-inset-bottom))] lg:pb-24"
        >
          {/* MOBILE (< 1024px): Sticky Search Large Pill (>=16px font-size) + Horizontal Chips with Right Mist Fade */}
          <div
            className="lg:hidden sticky top-[62px] z-30 pt-1 pb-2.5 -mx-3 px-3 space-y-2.5"
            style={{
              background:
                'linear-gradient(to bottom, var(--home-bg) 78%, rgba(0, 0, 0, 0) 100%)',
            }}
            data-testid="home-mobile-sticky-controls"
          >
            <div
              className="home-glass-surface home-focus-shell flex items-center gap-2.5 px-3.5 py-1.5 rounded-full min-h-[48px]"
              data-testid="home-mobile-search-shell"
            >
              <Search
                className="w-4 h-4 shrink-0"
                style={{ color: 'var(--home-accent-ink)' }}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="搜工具、拼音或缩写（如 ewm）"
                aria-label="搜索工具"
                data-testid="home-mobile-search-input"
                className="home-focus-inner flex-1 min-w-0 bg-transparent text-[16px] leading-snug"
                style={{ color: 'var(--home-text-primary)' }}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => handleSearchChange('')}
                  aria-label="清空搜索"
                  data-testid="home-mobile-search-clear"
                  className="w-10 h-10 -mr-1.5 rounded-full flex items-center justify-center shrink-0 cursor-pointer"
                  style={{ color: 'var(--home-text-secondary)' }}
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="relative" data-testid="home-mobile-chips-wrap">
              <div
                role="tablist"
                aria-label="移动端工具分类"
                className="flex items-center gap-2 overflow-x-auto home-no-scrollbar pr-8 py-0.5"
              >
                {orderedCategories.map((cat) => {
                  const isActive = !searchActive && activeCategory === cat.id;
                  const label = SHORT_CATEGORY_LABEL[cat.id] || cat.name;
                  const count = categoryCounts[cat.id] ?? 0;
                  return (
                    <button
                      key={cat.id}
                      ref={(el) => {
                        mobileChipRefs.current[cat.id] = el;
                      }}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => handleCategorySelect(cat.id)}
                      data-testid={`home-mobile-chip-${cat.id}`}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-full text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer"
                      style={{
                        background: isActive
                          ? 'var(--home-nav-active-bg)'
                          : 'var(--home-surface-card-mobile)',
                        border: isActive
                          ? '1px solid var(--home-nav-active-border)'
                          : '1px solid var(--home-border-subtle)',
                        color: isActive
                          ? 'var(--home-text-primary)'
                          : 'var(--home-text-secondary)',
                        opacity: searchActive ? 0.62 : 1,
                      }}
                    >
                      <span>{label}</span>
                      <span
                        className="text-[11px] font-mono tabular-nums px-1.5 py-0.5 rounded-full"
                        style={{
                          backgroundColor: isActive
                            ? 'var(--home-tag-bg)'
                            : 'var(--home-chip-muted-bg)',
                          color: isActive
                            ? 'var(--home-tag-ink)'
                            : 'var(--home-text-primary)',
                        }}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div
                aria-hidden="true"
                data-testid="home-mobile-chips-fade"
                className="pointer-events-none absolute top-0 right-0 bottom-0 w-9"
                style={{
                  background:
                    'linear-gradient(to left, var(--home-bg) 15%, rgba(0, 0, 0, 0) 100%)',
                }}
              />
            </div>
          </div>

          {/* Desktop & General Spatial Header */}
          <section className="flex flex-wrap items-end justify-between gap-3 mt-1 lg:mt-0 mb-4 lg:mb-6">
            <HomeTechTitle downgraded={prefs.forceCssDowngrade} />

            <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto justify-between lg:justify-end">
              <div className="flex items-center gap-2">
                {searchActive && (
                  <button
                    type="button"
                    onClick={() => handleSearchChange('')}
                    className="px-2.5 py-1 rounded-full text-xs font-medium cursor-pointer transition-colors"
                    style={{
                      backgroundColor: 'var(--home-tag-bg)',
                      color: 'var(--home-tag-ink)',
                    }}
                  >
                    清除搜索
                  </button>
                )}
                <span
                  className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium"
                  style={{
                    backgroundColor: 'var(--home-input-bg)',
                    border: '1px solid var(--home-border-subtle)',
                    color: 'var(--home-text-primary)',
                  }}
                  data-testid="home-tool-count"
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: 'var(--home-accent)' }}
                  />
                  <span>{activeCategoryLabel}</span>
                  <span className="font-mono tabular-nums">
                    {displayTools.length} / {tools.length}
                  </span>
                </span>
              </div>

              {/* Favorites Dual-Track Explicit Sort Controls */}
              {isFavoritesView && favoriteIds.length > 0 && (
                <div className="flex items-center gap-2">
                  {showOneTimeSortHint && (
                    <span
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium"
                      style={{
                        backgroundColor: 'var(--home-tag-bg)',
                        border: '1px solid var(--home-tag-border)',
                        color: 'var(--home-tag-ink)',
                      }}
                      data-testid="home-fav-sort-hint"
                    >
                      <span>长按可排序</span>
                      <button
                        type="button"
                        onClick={markSortHintSeen}
                        aria-label="知道了，关闭排序提示"
                        data-testid="home-fav-sort-hint-close"
                        className="p-0.5 rounded-full hover:opacity-75 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  )}

                  {favoritesEditMode ? (
                    <button
                      type="button"
                      onClick={() => setFavoritesEditMode(false)}
                      data-testid="home-fav-done-btn"
                      className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-full text-xs font-semibold cursor-pointer transition-opacity"
                      style={{
                        backgroundColor: 'var(--home-btn-primary-bg)',
                        color: 'var(--home-btn-primary-fg)',
                      }}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>完成排序</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        markSortHintSeen();
                        setFavoritesEditMode(true);
                      }}
                      data-testid="home-fav-edit-btn"
                      className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-full text-xs font-medium cursor-pointer transition-colors"
                      style={{
                        backgroundColor: 'var(--home-input-bg)',
                        border: '1px solid var(--home-border-subtle)',
                        color: 'var(--home-text-primary)',
                      }}
                    >
                      <ArrowUpDown className="w-3.5 h-3.5" style={{ color: 'var(--home-accent-ink)' }} />
                      <span>编辑排序</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* Mid-screen Laptop (1024px - 1599px) Top Horizontal Ribbon */}
          <nav
            ref={ribbonRef}
            aria-label="工具分类"
            className="home-top-ribbon mb-6"
            data-testid="home-category-ribbon"
          >
            <div
              onMouseLeave={() => setHoveredRibbonCat(null)}
              className="home-glass-surface inline-flex max-w-full items-center gap-1 p-1.5 rounded-2xl overflow-x-auto home-no-scrollbar"
            >
              {orderedCategories.map((cat) => {
                const Icon = CATEGORY_ICONS[cat.id] || Layers;
                const isActive = !searchActive && activeCategory === cat.id;
                const isHovered = hoveredRibbonCat === cat.id;
                const label = SHORT_CATEGORY_LABEL[cat.id] || cat.name;
                const count = categoryCounts[cat.id] ?? 0;

                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCategorySelect(cat.id)}
                    onMouseEnter={() => setHoveredRibbonCat(cat.id)}
                    data-testid={`home-cat-${cat.id}`}
                    aria-pressed={isActive}
                    className="relative flex items-center gap-1.5 px-3 py-2 rounded-xl text-[13px] font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer shrink-0"
                    style={{
                      color: isActive
                        ? 'var(--home-text-primary)'
                        : 'var(--home-text-secondary)',
                      opacity: searchActive ? 0.65 : 1,
                    }}
                  >
                    {isHovered && !isActive && (
                      <motion.span
                        layoutId="home-ribbon-hover-track"
                        transition={hoverSpring}
                        data-testid="home-ribbon-hover-track"
                        className="absolute inset-0 rounded-xl pointer-events-none"
                        style={{
                          backgroundColor: 'var(--home-nav-hover-bg)',
                          border: '1px solid var(--home-nav-hover-border)',
                        }}
                        aria-hidden="true"
                      />
                    )}

                    {isActive && (
                      <motion.span
                        layoutId="home-ribbon-active-track"
                        transition={navSpring}
                        data-testid="home-ribbon-active-track"
                        className="absolute inset-0 rounded-xl pointer-events-none"
                        style={{
                          background: 'var(--home-nav-active-bg)',
                          border: '1px solid var(--home-nav-active-border)',
                          boxShadow: 'var(--home-nav-active-shadow)',
                        }}
                        aria-hidden="true"
                      >
                        <span
                          className="absolute left-3 right-3 bottom-[2px] h-[2.5px] rounded-full"
                          style={{
                            backgroundColor: 'var(--home-pillar)',
                            boxShadow: '0 0 8px var(--home-pillar-glow)',
                          }}
                        />
                      </motion.span>
                    )}

                    <Icon
                      className="relative z-10 w-3.5 h-3.5 shrink-0"
                      style={{
                        color: isActive ? 'var(--home-accent-ink)' : 'currentColor',
                      }}
                      strokeWidth={1.9}
                    />
                    <span className="relative z-10">{label}</span>
                    <span
                      className="relative z-10 text-[11px] font-mono tabular-nums px-1.5 rounded-md"
                      style={{
                        backgroundColor: 'var(--home-chip-muted-bg)',
                        color: 'var(--home-text-primary)',
                      }}
                      data-testid={`home-cat-count-${cat.id}`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}

              <span
                className="w-px h-5 mx-0.5 shrink-0"
                style={{ backgroundColor: 'var(--home-divider)' }}
                aria-hidden="true"
              />
              <button
                type="button"
                onClick={() => openSettingsFrom('ribbon')}
                onMouseEnter={() => setHoveredRibbonCat('__settings__')}
                aria-expanded={settingsOpen && settingsAnchor === 'ribbon'}
                aria-label="打开偏好设置"
                title="偏好设置"
                data-testid="home-ribbon-settings-btn"
                data-home-settings-trigger="true"
                className="relative flex items-center justify-center w-9 h-9 rounded-xl shrink-0 transition-colors duration-150 cursor-pointer"
                style={{
                  color: settingsOpen
                    ? 'var(--home-accent-ink)'
                    : 'var(--home-text-secondary)',
                }}
              >
                {hoveredRibbonCat === '__settings__' && !settingsOpen && (
                  <motion.span
                    layoutId="home-ribbon-hover-track"
                    transition={hoverSpring}
                    className="absolute inset-0 rounded-xl pointer-events-none"
                    style={{
                      backgroundColor: 'var(--home-nav-hover-bg)',
                      border: '1px solid var(--home-nav-hover-border)',
                    }}
                    aria-hidden="true"
                  />
                )}
                {settingsOpen && (
                  <span
                    className="absolute inset-0 rounded-xl pointer-events-none"
                    style={{
                      background: 'var(--home-nav-active-bg)',
                      border: '1px solid var(--home-nav-active-border)',
                      boxShadow: 'var(--home-nav-active-shadow)',
                    }}
                    aria-hidden="true"
                  />
                )}
                <SlidersHorizontal
                  className="relative z-10 w-4 h-4"
                  strokeWidth={1.9}
                />
              </button>
            </div>
          </nav>

          {/* Tool Card Grid: 2 cols (<640), 3 cols (640-1023), 4 cols (>=1024) */}
          <div className="pt-1 lg:pt-16">
            <div
              ref={gridRef}
              className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6"
              data-testid="home-tools-grid"
            >
              {displayTools.map((tool, index) => (
                <HomeToolCard
                  key={tool.id}
                  tool={tool}
                  targetUrl={buildToolTargetUrl(tool, activeCategory)}
                  theme={prefs.theme}
                  downgraded={prefs.forceCssDowngrade}
                  isDesktopViewport={isDesktopViewport}
                  isFavorite={favoriteIds.includes(tool.id)}
                  isFavoritesView={isFavoritesView}
                  onToggleFavorite={handleCardFavorite}
                  onSelectTool={handleCardSelect}
                  topSafeBoundary={topSafeBoundary}
                  disableHoverExpand={
                    anyOverlayOpen || favoritesEditMode || draggingId !== null
                  }
                  isEditMode={isFavoritesView && favoritesEditMode}
                  isDragging={draggingId === tool.id}
                  isDragOver={dragOverId === tool.id && draggingId !== tool.id}
                  canMovePrev={index > 0}
                  canMoveNext={index < displayTools.length - 1}
                  onMovePrev={() => handleMoveFavorite(tool.id, -1)}
                  onMoveNext={() => handleMoveFavorite(tool.id, 1)}
                  onRemoveFavorite={() => handleCardFavorite(tool.id)}
                  onLongPressTouchStart={
                    isFavoritesView ? handleLongPressTouchStart : undefined
                  }
                  onLongPressTouchMove={
                    isFavoritesView ? handleLongPressTouchMove : undefined
                  }
                  onLongPressTouchEnd={isFavoritesView ? finishDrag : undefined}
                  onLongPressMouseDown={
                    isFavoritesView ? handleLongPressMouseDown : undefined
                  }
                  onGripDragStart={
                    isFavoritesView && favoritesEditMode
                      ? handleGripDragStart
                      : undefined
                  }
                  suppressClickRef={suppressClickRef}
                />
              ))}
            </div>

            {displayTools.length === 0 && (
              <div
                className="home-card-shell mt-6 py-14 px-6 rounded-[24px] text-center space-y-4"
                data-testid="home-empty-state"
              >
                <p
                  className="text-sm font-medium"
                  style={{ color: 'var(--home-text-secondary)' }}
                >
                  {searchActive
                    ? `未找到与「${searchQuery.trim()}」匹配的工具`
                    : activeCategory === 'favorites'
                      ? '还没有收藏的工具，点按卡片爱心即可加入收藏'
                      : activeCategory === 'history'
                        ? '还没有最近使用记录，打开任意工具后会自动记在这里'
                        : '暂无可展示的工具'}
                </p>
                <button
                  type="button"
                  onClick={handleResetToAll}
                  data-testid="home-empty-reset-btn"
                  className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-full text-xs font-semibold cursor-pointer transition-opacity active:opacity-85"
                  style={{
                    backgroundColor: 'var(--home-btn-primary-bg)',
                    color: 'var(--home-btn-primary-fg)',
                  }}
                >
                  查看全部工具
                </button>
              </div>
            )}
          </div>

          {/* Subtle Natural Solar Term / Time-of-Day Footer Line */}
          <footer
            className="mt-12 pt-5 border-t flex flex-col sm:flex-row items-center justify-between gap-2 text-xs"
            style={{
              borderColor: 'var(--home-divider)',
              color: 'var(--home-text-secondary)',
            }}
          >
            <span>9943小工具大全 · 本地优先</span>
            {solarSnapshot && (
              <span
                data-testid="home-solar-footer"
                data-solar-term={solarSnapshot.solarTerm}
                data-solar-period={solarSnapshot.periodId}
              >
                {solarSnapshot.footerLine}
              </span>
            )}
          </footer>
        </main>

        {/* Mobile (<1024px) Fixed 4-Item Floating Glass Dock */}
        <HomeMobileDock
          activeCategory={activeCategory}
          searchActive={searchActive}
          assistantOpen={assistantOpen}
          favoritesCount={favoriteIds.length}
          historyCount={historyIds.length}
          sortingMode={isFavoritesView && (favoritesEditMode || draggingId !== null)}
          onSelectCategory={(catId) => handleCategorySelect(catId)}
          onToggleAssistant={() => setAssistantOpen((prev) => !prev)}
          onFinishSorting={() => {
            setFavoritesEditMode(false);
            finishDrag();
          }}
        />

        {/* Integrated Preferences Popover Panel */}
        <HomeSettingsPanel
          open={settingsOpen}
          anchor={settingsAnchor}
          prefs={prefs}
          onUpdatePrefs={updatePrefs}
          onClose={() => setSettingsOpen(false)}
        />

        {/* Desktop Bottom-Right Frosted Glass Assistant / Mobile Half-Screen Sheet (Real /api/chat SSE) */}
        <HomeGlassAssistant
          open={assistantOpen}
          onOpenChange={setAssistantOpen}
          onSelectTool={handleCardSelect}
        />

        {/* Dual-Theme Ctrl+K Command Spotlight */}
        <HomeCommandModal
          open={commandOpen}
          downgraded={prefs.forceCssDowngrade}
          onClose={() => setCommandOpen(false)}
          onSelectTool={handleCardSelect}
          onApplySearchQuery={handleSearchChange}
        />
      </div>
    </MotionConfig>
  );
}
