import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { setColorScheme } from 'mdui/functions/setColorScheme.js';
import { setTheme } from 'mdui/functions/setTheme.js';

declare global {
  interface Window {
    UCCareSystemBars?: {
      setAppearance: (isDark: boolean) => void;
    };
  }
}

export type ThemePreference = 'auto' | 'light' | 'dark';

const THEME_STORAGE_KEY = 'uc-care-theme';
export const SEED_COLOR = '#2A6B62';

const THEME_LISTENERS = new Set<() => void>();

export function initMduiColorScheme(): void {
  setColorScheme(SEED_COLOR, {
    customColors: [
      { name: 'remission', value: '#2E7D32' },
      { name: 'watch', value: '#ED6C02' },
      { name: 'flare', value: '#C62828' },
    ],
  });
}

export function getSavedThemePreference(): ThemePreference {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'auto') {
      return saved;
    }
  } catch {
    // Ignore storage access errors in restricted contexts.
  }
  return 'light';
}

export function isDarkEffective(pref: ThemePreference = getSavedThemePreference()): boolean {
  if (pref === 'dark') return true;
  if (pref === 'light') return false;
  return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function readSurfaceHex(isDark: boolean): string {
  const fallback = isDark ? '#1A1C1B' : '#FBFDFC';
  if (typeof document === 'undefined') return fallback;
  const token = isDark ? '--mdui-color-surface-dark' : '--mdui-color-surface-light';
  const raw = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  const parts = raw.match(/\d+/g);
  if (!parts || parts.length < 3) return fallback;
  const hex = parts
    .slice(0, 3)
    .map((n) => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, '0'))
    .join('');
  return `#${hex}`;
}

function syncNativeSystemBars(isDark: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.UCCareSystemBars?.setAppearance(isDark);
  } catch {
    // Ignore native bridge errors outside Android shell.
  }
  if (!Capacitor.isNativePlatform()) return;
  void StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light }).catch(() => {});
}

function syncMetaThemeColor(pref: ThemePreference): void {
  if (typeof document === 'undefined') return;
  const isDark = isDarkEffective(pref);
  const surfaceColor = readSurfaceHex(isDark);
  syncNativeSystemBars(isDark);

  const metas = document.querySelectorAll('meta[name="theme-color"]');
  if (metas.length === 0) {
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.content = surfaceColor;
    document.head.appendChild(meta);
    return;
  }

  metas.forEach((meta) => {
    const media = meta.getAttribute('media');
    if (pref === 'auto') {
      if (media?.includes('dark')) {
        meta.setAttribute('content', readSurfaceHex(true));
      } else if (media?.includes('light')) {
        meta.setAttribute('content', readSurfaceHex(false));
      } else {
        meta.setAttribute('content', surfaceColor);
      }
    } else {
      meta.setAttribute('content', surfaceColor);
    }
  });
}

export function applyThemePreference(pref: ThemePreference): void {
  setTheme(pref);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, pref);
  } catch {
    // Ignore storage access errors.
  }
  syncMetaThemeColor(pref);
  THEME_LISTENERS.forEach((listener) => listener());
}

export function initThemeSystem(): () => void {
  initMduiColorScheme();
  const initial = getSavedThemePreference();
  setTheme(initial);
  syncMetaThemeColor(initial);

  const mql = window.matchMedia('(prefers-color-scheme: dark)');
  const onSystemThemeChange = () => {
    const current = getSavedThemePreference();
    if (current === 'auto') {
      syncMetaThemeColor('auto');
      THEME_LISTENERS.forEach((listener) => listener());
    }
  };

  mql.addEventListener('change', onSystemThemeChange);
  return () => mql.removeEventListener('change', onSystemThemeChange);
}

export function subscribeThemeChange(listener: () => void): () => void {
  THEME_LISTENERS.add(listener);
  return () => {
    THEME_LISTENERS.delete(listener);
  };
}

export function readCssRgbVar(tokenName: string, fallback: string): string {
  if (typeof document === 'undefined') return fallback;
  const raw = getComputedStyle(document.documentElement).getPropertyValue(tokenName).trim();
  if (!raw) return fallback;
  return `rgb(${raw})`;
}
