'use client';

import { CheckCircle2, Download } from 'lucide-react';
import { usePwaInstall } from '@/lib/pwa-install-context';
import { shouldRenderInstallButton } from '@/lib/pwa-install-utils';

interface PwaInstallButtonProps {
  label?: string;
  variant?: 'primary' | 'light';
  className?: string;
  fullWidth?: boolean;
  onAction?: () => void;
}

export function PwaInstallButton({
  label = 'Install Apps',
  variant = 'primary',
  className = '',
  fullWidth = false,
  onAction,
}: PwaInstallButtonProps) {
  const { isInstalled, justInstalled, canNativeInstall, triggerInstall } = usePwaInstall();

  const handleClick = async () => {
    await triggerInstall();
    onAction?.();
  };

  if (!shouldRenderInstallButton(isInstalled, justInstalled)) {
    return null;
  }

  if (justInstalled) {
    return (
      <span
        role="status"
        className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs sm:text-sm font-bold whitespace-nowrap shadow-xs ${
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
      : 'bg-[#059669] text-white hover:bg-[#047857] active:bg-[#065f46] shadow-md shadow-emerald-900/15';

  return (
    <button
      type="button"
      onClick={() => void handleClick()}
      data-native-install-ready={canNativeInstall ? 'true' : 'false'}
      aria-label={label}
      className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold tracking-tight transition-all whitespace-nowrap cursor-pointer ${variantClasses} ${
        fullWidth ? 'w-full' : 'shrink-0'
      } ${className}`}
    >
      <Download className="w-4 h-4 shrink-0 stroke-[2.25]" />
      <span>{label}</span>
    </button>
  );
}
