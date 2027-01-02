export type SiteTheme = 'light' | 'dark';
export type SiteSkin = 'sky-blue' | 'forest-sage';

export interface SitePreferences {
  skin: SiteSkin;
  theme: SiteTheme;
  customCursorEnabled: boolean;
  cursorColor: string;
}

export const SITE_PREFS_STORAGE_KEY = '9943-home-prefs';
export const DEFAULT_CURSOR_COLOR = '#5BD49B';

export const DEFAULT_SITE_PREFS: SitePreferences = {
  skin: 'sky-blue',
  theme: 'light',
  customCursorEnabled: true,
  cursorColor: DEFAULT_CURSOR_COLOR,
};

export const SITE_SKIN_META: Record<
  SiteSkin,
  {
    name: string;
    lightLabel: string;
    darkLabel: string;
    lightFullName: string;
    darkFullName: string;
    swatchLight: string;
    swatchDark: string;
  }
> = {
  'sky-blue': {
    name: '晴空天蓝',
    lightLabel: '晴空',
    darkLabel: '星夜',
    lightFullName: '晴空天蓝',
    darkFullName: '深海星夜',
    swatchLight: 'linear-gradient(135deg, #EDF6FC 0%, #9AD4F5 55%, #3B96EA 100%)',
    swatchDark: 'linear-gradient(135deg, #0F1B29 0%, #1F3B5C 55%, #5EB4FA 100%)',
  },
  'forest-sage': {
    name: '森氧雾青',
    lightLabel: '森氧',
    darkLabel: '松夜',
    lightFullName: '森氧雾青',
    darkFullName: '深松针青夜色',
    swatchLight: 'linear-gradient(135deg, #EEF3EE 0%, #A8C8C4 55%, #6E937C 100%)',
    swatchDark: 'linear-gradient(135deg, #14201C 0%, #274239 55%, #8FB8A8 100%)',
  },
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

export function parseSitePrefs(raw: string | null): SitePreferences {
  if (!raw) return DEFAULT_SITE_PREFS;
  try {
    const parsed = JSON.parse(raw) as Partial<SitePreferences>;
    const skin: SiteSkin =
      parsed.skin === 'forest-sage' ? 'forest-sage' : 'sky-blue';
    const theme: SiteTheme = parsed.theme === 'dark' ? 'dark' : 'light';
    const customCursorEnabled =
      typeof parsed.customCursorEnabled === 'boolean'
        ? parsed.customCursorEnabled
        : true;
    const cursorColor =
      typeof parsed.cursorColor === 'string' &&
      /^#[0-9a-fA-F]{6}$/.test(parsed.cursorColor)
        ? parsed.cursorColor.toUpperCase()
        : DEFAULT_CURSOR_COLOR;
    return {
      skin,
      theme,
      customCursorEnabled,
      cursorColor,
    };
  } catch {
    return DEFAULT_SITE_PREFS;
  }
}

export function loadSavedSitePrefs(): SitePreferences {
  if (typeof window === 'undefined') return DEFAULT_SITE_PREFS;
  try {
    return parseSitePrefs(window.localStorage.getItem(SITE_PREFS_STORAGE_KEY));
  } catch {
    return DEFAULT_SITE_PREFS;
  }
}

export function saveSitePrefs(prefs: SitePreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SITE_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota / privacy mode errors
  }
}
