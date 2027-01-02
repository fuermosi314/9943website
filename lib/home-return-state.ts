export const HOME_RETURN_STATE_KEY = '9943-home-return-state';
export const HOME_RETURN_STATE_TTL_MS = 30 * 60 * 1000;

export const VALID_HOME_CATEGORIES = new Set([
  'all',
  'image',
  'document',
  'dev',
  'life',
  'entertainment',
  'website',
  'favorites',
  'history',
]);

export interface HomeReturnState {
  category: string;
  toolCategory?: string;
  targetPath?: string;
  searchQuery?: string;
  scrollY?: number;
  preSearchScrollY?: number;
  savedAt: number;
}

function normalizePath(path: string): string {
  const clean = path.split('?')[0].split('#')[0];
  return clean.length > 1 && clean.endsWith('/') ? clean.slice(0, -1) : clean;
}

export function saveHomeReturnState(state: Omit<HomeReturnState, 'savedAt'>): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: HomeReturnState = {
      ...state,
      targetPath: state.targetPath ? normalizePath(state.targetPath) : undefined,
      savedAt: Date.now(),
    };
    window.sessionStorage.setItem(HOME_RETURN_STATE_KEY, JSON.stringify(payload));
  } catch {
    // ignore sessionStorage error
  }
}

export function readHomeReturnState(options?: {
  matchPathname?: string;
}): HomeReturnState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(HOME_RETURN_STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<HomeReturnState>;
    const now = Date.now();
    const savedAt = parsed.savedAt;
    const isFresh =
      typeof savedAt === 'number' &&
      now - savedAt >= 0 &&
      now - savedAt <= HOME_RETURN_STATE_TTL_MS;

    if (!isFresh) {
      window.sessionStorage.removeItem(HOME_RETURN_STATE_KEY);
      return null;
    }

    const category =
      typeof parsed.category === 'string' && VALID_HOME_CATEGORIES.has(parsed.category)
        ? parsed.category
        : 'all';

    if (options?.matchPathname && parsed.targetPath) {
      if (normalizePath(options.matchPathname) !== normalizePath(parsed.targetPath)) {
        return null;
      }
    }

    return {
      category,
      toolCategory: typeof parsed.toolCategory === 'string' ? parsed.toolCategory : undefined,
      targetPath: typeof parsed.targetPath === 'string' ? parsed.targetPath : undefined,
      searchQuery: typeof parsed.searchQuery === 'string' ? parsed.searchQuery : '',
      scrollY: typeof parsed.scrollY === 'number' && parsed.scrollY >= 0 ? parsed.scrollY : 0,
      preSearchScrollY:
        typeof parsed.preSearchScrollY === 'number' && parsed.preSearchScrollY >= 0
          ? parsed.preSearchScrollY
          : undefined,
      savedAt,
    };
  } catch {
    try {
      window.sessionStorage.removeItem(HOME_RETURN_STATE_KEY);
    } catch {
      // ignore
    }
    return null;
  }
}

export function clearHomeReturnState(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(HOME_RETURN_STATE_KEY);
  } catch {
    // ignore
  }
}

export function resolveHomeReturnUrl(state: HomeReturnState): string {
  const hasSearch = Boolean(state.searchQuery && state.searchQuery.trim().length > 0);
  if (hasSearch) {
    return '/?from=search';
  }
  if (
    state.category &&
    state.category !== 'all' &&
    VALID_HOME_CATEGORIES.has(state.category)
  ) {
    return `/?category=${state.category}`;
  }
  return '/';
}
