'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useRouter } from 'next/navigation';
import type { Tool } from '@/lib/tools';
import { addToolHistory } from '@/lib/storage';
import {
  DEFAULT_SITE_PREFS,
  SITE_PREFS_STORAGE_KEY,
  loadSavedSitePrefs,
  parseSitePrefs,
  saveSitePrefs,
  type SitePreferences,
  type SiteSkin,
  type SiteTheme,
} from '@/lib/site-prefs';

type ToolSelectHandler = (tool: Tool) => void;

interface SiteThemeContextValue {
  prefs: SitePreferences;
  prefsHydrated: boolean;
  updatePrefs: (patch: Partial<SitePreferences>) => SitePreferences;
  toggleTheme: () => SiteTheme;
  toggleSkin: () => SiteSkin;
  assistantOpen: boolean;
  setAssistantOpen: React.Dispatch<React.SetStateAction<boolean>>;
  registerToolSelectHandler: (handler: ToolSelectHandler | null) => void;
  selectRecommendedTool: (tool: Tool) => void;
}

const SiteThemeContext = createContext<SiteThemeContextValue | null>(null);

export default function SiteThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [prefs, setPrefs] = useState<SitePreferences>(DEFAULT_SITE_PREFS);
  const [prefsHydrated, setPrefsHydrated] = useState<boolean>(false);
  const [assistantOpen, setAssistantOpen] = useState<boolean>(false);

  const prefsRef = useRef<SitePreferences>(prefs);
  prefsRef.current = prefs;
  const customToolSelectRef = useRef<ToolSelectHandler | null>(null);

  // Hydrate persisted site preferences on mount & listen for cross-tab storage updates
  useEffect(() => {
    const loaded = loadSavedSitePrefs();
    prefsRef.current = loaded;
    setPrefs(loaded);
    setPrefsHydrated(true);

    const rootEl = document.documentElement;
    rootEl.dataset.homeSkin = loaded.skin;
    rootEl.dataset.homeTheme = loaded.theme;

    const onStorage = (e: StorageEvent) => {
      if (e.key !== SITE_PREFS_STORAGE_KEY) return;
      const next = parseSitePrefs(e.newValue);
      prefsRef.current = next;
      setPrefs(next);
    };
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  // Keep html[data-home-skin] / html[data-home-theme] & localStorage synced across all routes
  useEffect(() => {
    if (!prefsHydrated) return;
    const rootEl = document.documentElement;
    rootEl.dataset.homeSkin = prefs.skin;
    rootEl.dataset.homeTheme = prefs.theme;
    saveSitePrefs(prefs);
  }, [prefs, prefsHydrated]);

  const updatePrefs = useCallback(
    (patch: Partial<SitePreferences>): SitePreferences => {
      const next: SitePreferences = { ...prefsRef.current, ...patch };
      prefsRef.current = next;
      setPrefs(next);
      return next;
    },
    []
  );

  const toggleTheme = useCallback((): SiteTheme => {
    const nextTheme: SiteTheme =
      prefsRef.current.theme === 'light' ? 'dark' : 'light';
    const next: SitePreferences = { ...prefsRef.current, theme: nextTheme };
    prefsRef.current = next;
    setPrefs(next);
    return nextTheme;
  }, []);

  const toggleSkin = useCallback((): SiteSkin => {
    const nextSkin: SiteSkin =
      prefsRef.current.skin === 'sky-blue' ? 'forest-sage' : 'sky-blue';
    const next: SitePreferences = { ...prefsRef.current, skin: nextSkin };
    prefsRef.current = next;
    setPrefs(next);
    return nextSkin;
  }, []);

  const registerToolSelectHandler = useCallback(
    (handler: ToolSelectHandler | null) => {
      customToolSelectRef.current = handler;
    },
    []
  );

  const selectRecommendedTool = useCallback(
    (tool: Tool) => {
      if (customToolSelectRef.current) {
        customToolSelectRef.current(tool);
        return;
      }
      addToolHistory(tool.id);
      if (tool.path.startsWith('http')) {
        window.open(tool.path, '_blank', 'noopener,noreferrer');
      } else {
        router.push(tool.path);
      }
    },
    [router]
  );

  const value = useMemo<SiteThemeContextValue>(
    () => ({
      prefs,
      prefsHydrated,
      updatePrefs,
      toggleTheme,
      toggleSkin,
      assistantOpen,
      setAssistantOpen,
      registerToolSelectHandler,
      selectRecommendedTool,
    }),
    [
      prefs,
      prefsHydrated,
      updatePrefs,
      toggleTheme,
      toggleSkin,
      assistantOpen,
      registerToolSelectHandler,
      selectRecommendedTool,
    ]
  );

  return (
    <SiteThemeContext.Provider value={value}>
      {children}
    </SiteThemeContext.Provider>
  );
}

export function useSiteTheme(): SiteThemeContextValue {
  const ctx = useContext(SiteThemeContext);
  if (!ctx) {
    throw new Error('useSiteTheme must be used within SiteThemeProvider');
  }
  return ctx;
}
