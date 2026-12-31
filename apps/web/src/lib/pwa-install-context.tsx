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
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Monitor,
  Share,
  Smartphone,
  MoreVertical,
  X,
} from 'lucide-react';
import { resolveInstallEnvironment } from './pwa-install-utils';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms?: string[];
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

declare global {
  interface Window {
    __ekhamariDeferredPrompt?: BeforeInstallPromptEvent | null;
    __ekhamariInstalled?: boolean;
  }
}

interface PwaInstallContextValue {
  canNativeInstall: boolean;
  isInstalled: boolean;
  justInstalled: boolean;
  isEmbeddedIframe: boolean;
  triggerInstall: () => Promise<'prompted_accepted' | 'prompted_dismissed' | 'guide_opened' | 'already_installed'>;
  openInstallGuide: () => void;
}

const PwaInstallContext = createContext<PwaInstallContextValue | null>(null);

export function PwaInstallProvider({ children }: { children: React.ReactNode }) {
  const promptRef = useRef<BeforeInstallPromptEvent | null>(null);
  const [canNativeInstall, setCanNativeInstall] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [justInstalled, setJustInstalled] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isEmbeddedIframe, setIsEmbeddedIframe] = useState(false);
  const [currentUrl, setCurrentUrl] = useState('');

  useEffect(() => {
    const standaloneQuery = window.matchMedia('(display-mode: standalone)');
    const navWithStandalone = window.navigator as Navigator & { standalone?: boolean };

    try {
      setIsEmbeddedIframe(window.self !== window.top);
    } catch {
      setIsEmbeddedIframe(true);
    }
    setCurrentUrl(window.location.href);

    const checkStandalone = () => {
      if (
        standaloneQuery.matches ||
        navWithStandalone.standalone === true ||
        window.__ekhamariInstalled === true
      ) {
        setIsInstalled(true);
      }
    };

    checkStandalone();

    // Pick up any early beforeinstallprompt captured in <head> before hydration
    if (window.__ekhamariDeferredPrompt) {
      promptRef.current = window.__ekhamariDeferredPrompt;
      setCanNativeInstall(true);
    }

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      const promptEvent = event as BeforeInstallPromptEvent;
      window.__ekhamariDeferredPrompt = promptEvent;
      promptRef.current = promptEvent;
      setCanNativeInstall(true);
    };

    const handleCapturedCustomEvent = () => {
      if (window.__ekhamariDeferredPrompt) {
        promptRef.current = window.__ekhamariDeferredPrompt;
        setCanNativeInstall(true);
      }
    };

    const handleAppInstalled = () => {
      window.__ekhamariDeferredPrompt = null;
      window.__ekhamariInstalled = true;
      promptRef.current = null;
      setCanNativeInstall(false);
      setIsInstalled(true);
      setShowGuide(false);
      setJustInstalled(true);
      window.setTimeout(() => setJustInstalled(false), 5000);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('ekhamari:beforeinstallprompt-captured', handleCapturedCustomEvent);
    window.addEventListener('appinstalled', handleAppInstalled);
    window.addEventListener('ekhamari:appinstalled', handleAppInstalled);
    standaloneQuery.addEventListener('change', checkStandalone);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('ekhamari:beforeinstallprompt-captured', handleCapturedCustomEvent);
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener('ekhamari:appinstalled', handleAppInstalled);
      standaloneQuery.removeEventListener('change', checkStandalone);
    };
  }, []);

  useEffect(() => {
    if (!showGuide) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowGuide(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showGuide]);

  const openInstallGuide = useCallback(() => {
    setShowGuide(true);
  }, []);

  const triggerInstall = useCallback(async () => {
    if (isInstalled) return 'already_installed' as const;

    const deferred = promptRef.current ?? window.__ekhamariDeferredPrompt ?? null;
    if (deferred) {
      try {
        await deferred.prompt();
        const choice = await deferred.userChoice;
        promptRef.current = null;
        window.__ekhamariDeferredPrompt = null;
        setCanNativeInstall(false);
        if (choice.outcome === 'accepted') {
          window.__ekhamariInstalled = true;
          setIsInstalled(true);
          setJustInstalled(true);
          window.setTimeout(() => setJustInstalled(false), 5000);
          return 'prompted_accepted' as const;
        }
        return 'prompted_dismissed' as const;
      } catch {
        promptRef.current = null;
        window.__ekhamariDeferredPrompt = null;
        setCanNativeInstall(false);
      }
    }

    setShowGuide(true);
    return 'guide_opened' as const;
  }, [isInstalled]);

  const handleCopyLink = async () => {
    const url = window.location.origin;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = url;
      textarea.setAttribute('readonly', '');
      textarea.className = 'fixed opacity-0 pointer-events-none';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  const envMode = useMemo(
    () =>
      resolveInstallEnvironment({
        isStandalone: isInstalled,
        hasDeferredPrompt: canNativeInstall,
        isEmbeddedIframe,
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
      }),
    [isInstalled, canNativeInstall, isEmbeddedIframe]
  );

  const value = useMemo<PwaInstallContextValue>(
    () => ({
      canNativeInstall,
      isInstalled,
      justInstalled,
      isEmbeddedIframe,
      triggerInstall,
      openInstallGuide,
    }),
    [canNativeInstall, isInstalled, justInstalled, isEmbeddedIframe, triggerInstall, openInstallGuide]
  );

  return (
    <PwaInstallContext.Provider value={value}>
      {children}

      {showGuide && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-guide-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 px-5 py-4 bg-[#059669] text-white">
              <div className="flex items-center gap-3">
                <img
                  src="/pwa-192x192.png"
                  alt="e-KHAMARI"
                  className="w-10 h-10 rounded-xl bg-white p-0.5 shadow-sm shrink-0"
                />
                <div>
                  <h2 id="pwa-install-guide-title" className="text-base font-bold">
                    Install e-KHAMARI App
                  </h2>
                  <p className="text-xs text-emerald-100 mt-0.5">
                    হোম স্ক্রিন থেকে সরাসরি নেটিভ অ্যাপের মতো ব্যবহার করুন
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="বন্ধ করুন"
                className="p-1.5 rounded-lg text-emerald-100 hover:text-white hover:bg-emerald-700 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-sm text-slate-700 dark:text-slate-200">
              {envMode.shouldShowStandaloneTabAction && currentUrl && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
                  <p className="text-xs text-emerald-900 font-medium leading-relaxed">
                    অ্যাপটি প্রিভিউ ফ্রেমের ভেতরে খোলা আছে। সরাসরি মূল ব্রাউজারে ওয়ান-ক্লিক ইনস্টল চালু করতে নতুন ট্যাবে খুলুন:
                  </p>
                  <a
                    href={currentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#059669] text-white text-xs sm:text-sm font-bold hover:bg-[#047857] transition-colors shadow-sm"
                  >
                    <ExternalLink className="w-4 h-4 shrink-0" />
                    <span>নতুন ট্যাবে খুলে সরাসরি Install করুন</span>
                  </a>
                </div>
              )}

              <p className="text-xs text-slate-600 leading-relaxed">
                আপনার ব্রাউজারে সরাসরি ইনস্টল ডায়ালগ না এলে নিচের ধাপ অনুসরণ করে সহজেই অ্যাপটি ইনস্টল করুন:
              </p>

              <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <Smartphone className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-semibold text-slate-900 text-xs sm:text-sm">
                    Android (Chrome / Edge)
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    উপরের{' '}
                    <span className="inline-flex items-center align-middle font-semibold text-slate-800">
                      <MoreVertical className="w-3.5 h-3.5" /> মেনু
                    </span>{' '}
                    বাটনে ট্যাপ করে <strong className="text-slate-900">Install app</strong> বা{' '}
                    <strong className="text-slate-900">Add to Home screen</strong> দিন।
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="w-8 h-8 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                  <Share className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-semibold text-slate-900 text-xs sm:text-sm">
                    iPhone / iPad (Safari)
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    নিচের <strong className="text-slate-900">Share</strong> বাটনে ট্যাপ করে{' '}
                    <strong className="text-slate-900">Add to Home Screen</strong> নির্বাচন করুন।
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <Monitor className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-semibold text-slate-900 text-xs sm:text-sm">
                    Desktop (Chrome / Edge)
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    অ্যাড্রেস বারের ডানপাশে থাকা{' '}
                    <span className="inline-flex items-center gap-0.5 font-semibold text-slate-900">
                      <Download className="w-3 h-3" /> Install
                    </span>{' '}
                    আইকনে ক্লিক করে সরাসরি কম্পিউটারে ইনস্টল করুন।
                  </p>
                </div>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#059669] text-white text-xs sm:text-sm font-semibold hover:bg-[#047857] transition-colors cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4" />
                      লিঙ্ক কপি হয়েছে
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      অ্যাপ লিঙ্ক কপি করুন
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs sm:text-sm font-semibold hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  বন্ধ করুন
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </PwaInstallContext.Provider>
  );
}

export function usePwaInstall(): PwaInstallContextValue {
  const ctx = useContext(PwaInstallContext);
  if (!ctx) {
    throw new Error('usePwaInstall must be used within PwaInstallProvider');
  }
  return ctx;
}
