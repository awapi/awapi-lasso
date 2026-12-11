import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type ThemeMode = 'dark' | 'light';

export interface ThemeColors {
  bgPrimary: string;
  bgSecondary: string;
  bgTertiary: string;
  bgHover: string;
  bgFocus: string;
  border: string;
  borderSubtle: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentHover: string;
  success: string;
  warning: string;
  danger: string;
}

export interface ThemeContextValue {
  theme: ThemeMode;
  isLight: boolean;
  colors: ThemeColors;
  setTheme: (theme: ThemeMode) => Promise<void>;
  toggleTheme: () => Promise<void>;
}

const DARK_COLORS: ThemeColors = {
  bgPrimary: '#0f172a',
  bgSecondary: '#151f32',
  bgTertiary: '#1e293b',
  bgHover: 'rgba(148, 163, 184, 0.08)',
  bgFocus: 'rgba(249, 115, 22, 0.08)',
  border: '#233044',
  borderSubtle: '#1a2436',
  textPrimary: '#e2e8f0',
  textSecondary: '#94a3b8',
  textMuted: '#64748b',
  accent: '#f97316',
  accentHover: '#ea580c',
  success: '#22c55e',
  warning: '#f59e0b',
  danger: '#ef4444',
};

const LIGHT_COLORS: ThemeColors = {
  bgPrimary: '#f8fafc',
  bgSecondary: '#ffffff',
  bgTertiary: '#f1f5f9',
  bgHover: 'rgba(15, 23, 42, 0.04)',
  bgFocus: 'rgba(249, 115, 22, 0.06)',
  border: '#dde3ec',
  borderSubtle: '#eaeff5',
  textPrimary: '#0f172a',
  textSecondary: '#475569',
  textMuted: '#64748b',
  accent: '#f97316',
  accentHover: '#ea580c',
  success: '#16a34a',
  warning: '#d97706',
  danger: '#dc2626',
};

export function getThemeColors(theme: ThemeMode): ThemeColors {
  return theme === 'light' ? LIGHT_COLORS : DARK_COLORS;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'dark',
  isLight: false,
  colors: DARK_COLORS,
  setTheme: async () => {},
  toggleTheme: async () => {},
});

export interface ThemeProviderProps {
  initialTheme?: ThemeMode;
  children: React.ReactNode;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ initialTheme, children }) => {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    if (initialTheme) return initialTheme;
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      try {
        const prefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
        if (prefersLight) return 'light';
      } catch {
        // ignore matchMedia errors in JSDOM
      }
    }
    return 'dark';
  });

  useEffect(() => {
    const api = window.electronAPI;
    if (!api?.loadSettings) return;
    let mounted = true;
    void api.loadSettings().then(settings => {
      if (!mounted) return;
      if (settings?.theme === 'light' || settings?.theme === 'dark') {
        setThemeState(settings.theme);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      const root = document.documentElement;
      const palette = getThemeColors(theme);
      root.setAttribute('data-theme', theme);
      root.style.setProperty('--aw-bg-primary', palette.bgPrimary);
      root.style.setProperty('--aw-bg-secondary', palette.bgSecondary);
      root.style.setProperty('--aw-bg-hover', palette.bgHover);
      root.style.setProperty('--aw-bg-focus', palette.bgFocus);
      root.style.setProperty('--aw-border', palette.border);
      root.style.setProperty('--aw-border-subtle', palette.borderSubtle);
      root.style.setProperty('--aw-accent', palette.accent);
      root.style.setProperty('--aw-text-muted', palette.textMuted);
    }
  }, [theme]);

  const setTheme = useCallback(async (nextTheme: ThemeMode) => {
    setThemeState(nextTheme);
    await window.electronAPI?.saveSettings?.({ theme: nextTheme });
  }, []);

  const toggleTheme = useCallback(async () => {
    const nextTheme: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    setThemeState(nextTheme);
    await window.electronAPI?.saveSettings?.({ theme: nextTheme });
  }, [theme]);

  const value: ThemeContextValue = {
    theme,
    isLight: theme === 'light',
    colors: getThemeColors(theme),
    setTheme,
    toggleTheme,
  };

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
