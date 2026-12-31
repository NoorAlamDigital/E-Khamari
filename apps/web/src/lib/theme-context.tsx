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
import { doc, updateDoc } from 'firebase/firestore';
import type { ThemePreference } from '@ekhamari/shared';
import { useAuth } from '@/lib/auth-context';
import { getFirebaseDb } from '@/lib/firebase';

export const THEME_STORAGE_KEY = 'ekhamari_theme_v1';

interface ThemeContextValue {
  theme: ThemePreference;
  resolvedTheme: 'light' | 'dark';
  setTheme: (next: ThemePreference) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function isValidTheme(val: unknown): val is ThemePreference {
  return val === 'light' || val === 'dark' || val === 'system';
}

function getSystemDark(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function applyDocumentTheme(resolved: 'light' | 'dark') {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (resolved === 'dark') {
    root.classList.add('dark');
    root.style.colorScheme = 'dark';
  } else {
    root.classList.remove('dark');
    root.style.colorScheme = 'light';
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { user, profile } = useAuth();
  const [theme, setThemeState] = useState<ThemePreference>('light');
  const [systemDark, setSystemDark] = useState(false);
  const hydratedRef = useRef(false);
  const userChangedRef = useRef(false);
  const lastSyncedUidRef = useRef<string | null>(null);

  // Hydrate stored theme and watch system color-scheme changes
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    setSystemDark(media.matches);

    let initial: ThemePreference = 'light';
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (isValidTheme(saved)) {
        initial = saved;
      }
    } catch {
      initial = 'light';
    }

    setThemeState(initial);
    applyDocumentTheme(initial === 'dark' || (initial === 'system' && media.matches) ? 'dark' : 'light');
    hydratedRef.current = true;

    const handleMediaChange = (e: MediaQueryListEvent) => {
      setSystemDark(e.matches);
    };
    media.addEventListener('change', handleMediaChange);
    return () => media.removeEventListener('change', handleMediaChange);
  }, []);

  // Apply remote Firestore user preference on first sign-in if local was not modified in this session
  useEffect(() => {
    if (!user || !profile) {
      lastSyncedUidRef.current = null;
      return;
    }
    if (lastSyncedUidRef.current === user.uid) return;
    lastSyncedUidRef.current = user.uid;

    if (!userChangedRef.current && isValidTheme(profile.themePreference)) {
      let hasLocal = false;
      try {
        hasLocal = Boolean(window.localStorage.getItem(THEME_STORAGE_KEY));
      } catch {
        hasLocal = false;
      }
      if (!hasLocal || profile.themePreference !== theme) {
        setThemeState(profile.themePreference);
        try {
          window.localStorage.setItem(THEME_STORAGE_KEY, profile.themePreference);
        } catch {
          // ignore storage errors
        }
      }
    }
  }, [user, profile, theme]);

  const resolvedTheme: 'light' | 'dark' =
    theme === 'dark' || (theme === 'system' && systemDark) ? 'dark' : 'light';

  useEffect(() => {
    if (!hydratedRef.current) return;
    applyDocumentTheme(resolvedTheme);
  }, [resolvedTheme]);

  const persistTheme = useCallback(
    (next: ThemePreference) => {
      userChangedRef.current = true;
      setThemeState(next);
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // ignore storage errors
      }

      const db = getFirebaseDb();
      if (user && db) {
        updateDoc(doc(db, 'users', user.uid), {
          themePreference: next,
          updatedAt: new Date().toISOString(),
        }).catch(() => {
          // Ignore background sync failures if offline or profile is not created yet
        });
      }
    },
    [user]
  );

  const setTheme = useCallback(
    (next: ThemePreference) => {
      persistTheme(next);
    },
    [persistTheme]
  );

  const toggleTheme = useCallback(() => {
    const currentlyDark = theme === 'dark' || (theme === 'system' && getSystemDark());
    persistTheme(currentlyDark ? 'light' : 'dark');
  }, [theme, persistTheme]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      resolvedTheme,
      setTheme,
      toggleTheme,
    }),
    [theme, resolvedTheme, setTheme, toggleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return ctx;
}
