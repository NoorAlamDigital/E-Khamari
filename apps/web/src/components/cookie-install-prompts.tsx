'use client';

import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Cookie,
  Download,
  ShieldCheck,
  Smartphone,
  Wifi,
  X,
} from 'lucide-react';
import { usePwaInstall } from '@/lib/pwa-install-context';

const COOKIE_CONSENT_KEY = 'ekhamari_cookie_consent_v1';
const INSTALL_DISMISSED_KEY = 'ekhamari_install_popup_dismissed_v1';

type PopupStage = 'none' | 'cookie' | 'install';

export function CookieAndInstallPrompts() {
  const { isInstalled, justInstalled, canNativeInstall, triggerInstall } = usePwaInstall();
  const [stage, setStage] = useState<PopupStage>('none');

  useEffect(() => {
    // Wait briefly after hydration so the page renders smoothly first
    const timer = window.setTimeout(() => {
      try {
        const consent = window.localStorage.getItem(COOKIE_CONSENT_KEY);
        if (!consent) {
          setStage('cookie');
          return;
        }
        const installDismissed = window.sessionStorage.getItem(INSTALL_DISMISSED_KEY);
        if (!isInstalled && !installDismissed) {
          setStage('install');
        }
      } catch {
        setStage('cookie');
      }
    }, 600);

    return () => window.clearTimeout(timer);
  }, [isInstalled]);

  // If app becomes installed while install popup is open, close it cleanly
  useEffect(() => {
    if (isInstalled && stage === 'install') {
      setStage('none');
    }
  }, [isInstalled, stage]);

  function handleCookieChoice(choice: 'accepted' | 'essential') {
    try {
      window.localStorage.setItem(
        COOKIE_CONSENT_KEY,
        JSON.stringify({ choice, updatedAt: new Date().toISOString() })
      );
    } catch {
      // ignore storage errors
    }

    // Sequentially transition to the App Install popup if not already installed
    let alreadyDismissed = false;
    try {
      alreadyDismissed = Boolean(window.sessionStorage.getItem(INSTALL_DISMISSED_KEY));
    } catch {
      alreadyDismissed = false;
    }

    if (!isInstalled && !alreadyDismissed) {
      window.setTimeout(() => setStage('install'), 350);
      setStage('none');
    } else {
      setStage('none');
    }
  }

  function handleDismissInstall() {
    try {
      window.sessionStorage.setItem(INSTALL_DISMISSED_KEY, '1');
    } catch {
      // ignore storage errors
    }
    setStage('none');
  }

  async function handleInstallFromPopup() {
    const result = await triggerInstall();
    if (result === 'prompted_accepted' || result === 'already_installed') {
      setStage('none');
    } else if (result === 'prompted_dismissed') {
      handleDismissInstall();
    } else {
      // Guide modal opened
      setStage('none');
    }
  }

  if (stage === 'none' && !justInstalled) return null;

  return (
    <>
      {stage === 'cookie' && (
        <div
          role="dialog"
          aria-modal="false"
          aria-labelledby="cookie-consent-title"
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-md z-[60] rounded-2xl bg-white border border-slate-200 shadow-2xl p-5 space-y-4"
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Cookie className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h2
                id="cookie-consent-title"
                className="text-sm sm:text-base font-bold text-slate-900"
              >
                কুকি ও প্রাইভেসি সম্মতি (Cookie Consent)
              </h2>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                আপনার খামারের তথ্য নিরাপদে সংরক্ষণ, দ্রুত লোডিং এবং উন্নত অভিজ্ঞতার জন্য আমরা
                প্রয়োজনীয় কুকি ও ব্রাউজার স্টোরেজ ব্যবহার করি।
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200/70 rounded-xl px-3 py-2">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>আপনার ব্যক্তিগত ও খামারের তথ্য সম্পূর্ণ সুরক্ষিত থাকে।</span>
          </div>

          <div className="flex flex-col-reverse sm:flex-row gap-2">
            <button
              type="button"
              onClick={() => handleCookieChoice('essential')}
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
            >
              শুধু প্রয়োজনীয়
            </button>
            <button
              type="button"
              onClick={() => handleCookieChoice('accepted')}
              className="flex-1 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition-colors shadow-sm cursor-pointer"
            >
              সব গ্রহণ করুন
            </button>
          </div>
        </div>
      )}

      {stage === 'install' && (
        <div
          role="dialog"
          aria-modal="false"
          aria-labelledby="install-popup-title"
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-md z-[60] rounded-2xl bg-slate-900 text-white border border-slate-700 shadow-2xl p-5 space-y-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src="/pwa-192x192.png"
                alt="e-KHAMARI"
                className="w-12 h-12 rounded-xl bg-white p-0.5 shrink-0 shadow-md"
              />
              <div className="min-w-0">
                <h2 id="install-popup-title" className="text-sm sm:text-base font-bold text-white">
                  Install e-KHAMARI App
                </h2>
                <p className="text-xs text-slate-300 mt-0.5">
                  মোবাইল বা ডেস্কটপে সরাসরি ওয়েব অ্যাপ হিসেবে ব্যবহার করুন
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDismissInstall}
              aria-label="বন্ধ করুন"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-200">
            <div className="flex items-center gap-1.5 bg-slate-800/80 rounded-lg px-2.5 py-2">
              <Smartphone className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>হোম স্ক্রিন অ্যাক্সেস</span>
            </div>
            <div className="flex items-center gap-1.5 bg-slate-800/80 rounded-lg px-2.5 py-2">
              <Wifi className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>অফলাইন সাপোর্ট</span>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row gap-2">
            <button
              type="button"
              onClick={handleDismissInstall}
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-600 text-slate-200 text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
            >
              পরে করব
            </button>
            <button
              type="button"
              onClick={() => void handleInstallFromPopup()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-400 text-slate-900 text-xs font-bold hover:bg-amber-300 transition-colors shadow-md cursor-pointer"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>{canNativeInstall ? 'Install App Now' : 'Install App'}</span>
            </button>
          </div>
        </div>
      )}

      {justInstalled && stage === 'none' && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[65] flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs sm:text-sm font-semibold shadow-xl"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>e-KHAMARI অ্যাপ সফলভাবে ইনস্টল হয়েছে!</span>
        </div>
      )}
    </>
  );
}
