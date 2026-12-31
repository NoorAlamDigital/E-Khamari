'use client';

import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from '@/lib/theme-context';

interface ThemeToggleProps {
  variant?: 'icon' | 'sidebar';
}

export function ThemeToggle({ variant = 'icon' }: ThemeToggleProps) {
  const { theme, resolvedTheme, setTheme, toggleTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  if (variant === 'sidebar') {
    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300">
          <span className="flex items-center gap-1.5">
            {isDark ? (
              <Moon className="w-3.5 h-3.5 text-amber-400" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-amber-500" />
            )}
            থিম মোড
          </span>
          <span className="text-[10px] text-slate-500 dark:text-slate-400">
            {isDark ? 'ডার্ক' : 'লাইট'}
          </span>
        </div>

        <div
          role="group"
          aria-label="থিম নির্বাচন"
          className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
        >
          <button
            type="button"
            onClick={() => setTheme('light')}
            aria-pressed={theme === 'light'}
            className={`inline-flex items-center justify-center gap-1 py-1.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
              theme === 'light'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Sun className="w-3 h-3 text-amber-500 shrink-0" />
            লাইট
          </button>
          <button
            type="button"
            onClick={() => setTheme('dark')}
            aria-pressed={theme === 'dark'}
            className={`inline-flex items-center justify-center gap-1 py-1.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
              theme === 'dark'
                ? 'bg-slate-900 text-amber-300 shadow-xs border border-slate-700'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Moon className="w-3 h-3 shrink-0" />
            ডার্ক
          </button>
          <button
            type="button"
            onClick={() => setTheme('system')}
            aria-pressed={theme === 'system'}
            className={`inline-flex items-center justify-center gap-1 py-1.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
              theme === 'system'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Monitor className="w-3 h-3 shrink-0" />
            অটো
          </button>
        </div>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'লাইট মোড চালু করুন' : 'ডার্ক মোড চালু করুন'}
      title={isDark ? 'লাইট মোড' : 'ডার্ক মোড'}
      className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-amber-300 dark:bg-slate-800/80 dark:hover:bg-slate-700 transition-colors cursor-pointer"
    >
      {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
    </button>
  );
}
