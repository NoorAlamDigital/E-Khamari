'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';
import {
  CHUNK_RELOAD_STORAGE_KEY,
  isChunkLoadErrorMessage,
  shouldAttemptChunkReload,
} from '@/lib/chunk-recovery';

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const isChunkErr = isChunkLoadErrorMessage(
    `${error?.name ?? ''} ${error?.message ?? ''}`
  );

  useEffect(() => {
    if (!isChunkErr) return;
    try {
      const last = window.sessionStorage.getItem(CHUNK_RELOAD_STORAGE_KEY);
      const now = Date.now();
      if (shouldAttemptChunkReload(last, now)) {
        window.sessionStorage.setItem(CHUNK_RELOAD_STORAGE_KEY, String(now));
        window.location.reload();
      }
    } catch {
      // ignore storage errors
    }
  }, [isChunkErr]);

  const handleHardReload = () => {
    try {
      window.sessionStorage.removeItem(CHUNK_RELOAD_STORAGE_KEY);
    } catch {
      // ignore
    }
    window.location.reload();
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50 dark:bg-slate-950">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg p-6 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {isChunkErr ? 'নতুন আপডেট পাওয়া গেছে' : 'পৃষ্ঠাটি লোড করতে সমস্যা হয়েছে'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {isChunkErr
              ? 'অ্যাপের নতুন ভার্সন বা সার্ভার রিস্টার্টের কারণে পুরোনো ফাইল মেয়াদোত্তীর্ণ হয়েছে। রিলোড করলেই সব ঠিক হয়ে যাবে।'
              : 'সাময়িক ত্রুটির কারণে পৃষ্ঠাটি দেখানো যাচ্ছে না। অনুগ্রহ করে আবার চেষ্টা করুন বা পৃষ্ঠাটি রিলোড করুন।'}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
          <button
            type="button"
            onClick={handleHardReload}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#059669] text-white text-xs sm:text-sm font-semibold hover:bg-[#047857] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            পৃষ্ঠা রিলোড করুন
          </button>
          {!isChunkErr && (
            <button
              type="button"
              onClick={() => reset()}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              আবার চেষ্টা করুন
            </button>
          )}
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
          >
            <Home className="w-4 h-4" />
            হোম
          </Link>
        </div>
      </div>
    </div>
  );
}
