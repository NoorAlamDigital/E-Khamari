'use client';

import { CheckCircle2, Download } from 'lucide-react';
import { usePwaInstall } from '@/lib/pwa-install-context';

interface PwaInstallButtonProps {
  label?: string;
  variant?: 'primary' | 'light';
  className?: string;
  fullWidth?: boolean;
  onAction?: () => void;
}

export function PwaInstallButton({
  label = 'Install App',
  variant = 'primary',
  className = '',
  fullWidth = false,
  onAction,
}: PwaInstallButtonProps) {
  const { isInstalled, justInstalled, triggerInstall } = usePwaInstall();

  const handleClick = async () => {
    await triggerInstall();
    onAction?.();
  };

  if (isInstalled && !justInstalled) {
    return null;
  }

  if (justInstalled) {
    return (
      <span
        className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs sm:text-sm font-semibold whitespace-nowrap ${
          fullWidth ? 'w-full' : 'shrink-0'
        } ${className}`}
      >
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        <span>App Installed</span>
      </span>
    );
  }

  const variantClasses =
    variant === 'light'
      ? 'bg-amber-400 text-slate-900 hover:bg-amber-300 active:bg-amber-500 shadow-lg'
      : 'bg-emerald-600 text-white hover:bg-emerald-700 active:bg-emerald-800 shadow-sm';

  return (
    <button
      type="button"
      onClick={() => void handleClick()}
      className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${variantClasses} ${
        fullWidth ? 'w-full' : 'shrink-0'
      } ${className}`}
    >
      <Download className="w-4 h-4 shrink-0" />
      <span>{label}</span>
    </button>
  );
}
