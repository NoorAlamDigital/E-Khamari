'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Bell,
  BellOff,
  CheckCircle2,
  PackagePlus,
  ShoppingBag,
  Wrench,
  X,
} from 'lucide-react';
import { getStockSeverity, useInventoryAlerts } from '@/lib/inventory-context';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

function toBn(val: number | string): string {
  return String(val).replace(/\d/g, (ch) => BN_DIGITS[Number(ch)] ?? ch);
}

interface LowStockBellProps {
  align?: 'left' | 'right';
}

export function LowStockBell({ align = 'right' }: LowStockBellProps) {
  const {
    lowStockAlerts,
    outOfStockCount,
    error,
    clearError,
    isBusy,
    restockItem,
    dismissAlert,
  } = useInventoryAlerts();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    function onClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onClickOutside);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const count = lowStockAlerts.length;
  const hasCritical = outOfStockCount > 0;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={`স্টক সতর্কতা (${count}টি)`}
        aria-expanded={open}
        className={`relative p-2 rounded-lg transition-colors cursor-pointer ${
          count > 0
            ? hasCritical
              ? 'text-rose-600 bg-rose-50 hover:bg-rose-100'
              : 'text-amber-600 bg-amber-50 hover:bg-amber-100'
            : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
        }`}
        title="লো-স্টক নোটিফিকেশন"
      >
        <Bell className="w-4 h-4" />
        {count > 0 && (
          <span
            className={`absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full text-[10px] font-bold text-white flex items-center justify-center shadow-xs ${
              hasCritical ? 'bg-rose-600' : 'bg-amber-500'
            }`}
          >
            {count > 9 ? '9+' : count}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="লো-স্টক সতর্কতা তালিকা"
          className={`absolute z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl bg-white border border-slate-200 shadow-xl overflow-hidden ${
            align === 'left' ? 'left-0' : 'right-0'
          }`}
        >
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle
                className={`w-4 h-4 ${
                  count > 0
                    ? hasCritical
                      ? 'text-rose-600'
                      : 'text-amber-600'
                    : 'text-emerald-600'
                }`}
              />
              <span className="text-xs font-bold text-slate-900">
                লো-স্টক সতর্কতা ({toBn(count)})
              </span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="বন্ধ করুন"
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {error && (
            <div className="px-3.5 py-2 bg-rose-50 border-b border-rose-200 flex items-center justify-between gap-2 text-[11px] text-rose-700 font-medium">
              <span className="truncate">{error}</span>
              <button
                type="button"
                onClick={clearError}
                aria-label="বন্ধ করুন"
                className="p-0.5 rounded hover:bg-rose-100 cursor-pointer shrink-0"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}

          {count === 0 ? (
            <div className="p-6 text-center space-y-1.5">
              <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto" />
              <p className="text-xs font-semibold text-slate-800">সব স্টক পর্যাপ্ত রয়েছে</p>
              <p className="text-[11px] text-slate-500">
                পশুখাদ্য ও যন্ত্রপাতির কোনো কম স্টক সতর্কতা নেই।
              </p>
            </div>
          ) : (
            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
              {lowStockAlerts.map((item) => {
                const severity = getStockSeverity(item);
                const isOut = severity === 'out_of_stock';
                const busy = isBusy(item.id);
                const href =
                  item.type === 'feed'
                    ? '/dashboard/feeds#inventory-stock'
                    : '/dashboard/equipment#inventory-stock';
                const restockStep = item.type === 'feed' ? 5 : 2;
                return (
                  <div key={item.id} className="p-3.5 space-y-2 hover:bg-slate-50/70">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                              isOut
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {isOut ? 'স্টক শেষ' : 'কম স্টক'}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[10px] text-slate-500 font-medium">
                            {item.type === 'feed' ? (
                              <ShoppingBag className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Wrench className="w-3 h-3 text-teal-600" />
                            )}
                            {item.type === 'feed' ? 'পশুখাদ্য' : 'ইকুইপমেন্ট'}
                          </span>
                        </div>
                        <Link
                          href={href}
                          onClick={() => setOpen(false)}
                          className="block text-xs font-bold text-slate-900 hover:text-emerald-700 mt-1 truncate"
                        >
                          {item.name}
                        </Link>
                        <p className="text-[11px] text-slate-500">
                          মজুত:{' '}
                          <strong className={isOut ? 'text-rose-600' : 'text-amber-700'}>
                            {toBn(item.currentQty)}
                          </strong>{' '}
                          / সীমা {toBn(item.reorderLevel)} {item.unit}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void restockItem(item.id, restockStep)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold hover:bg-emerald-700 disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        <PackagePlus className="w-3 h-3" />
                        +{toBn(restockStep)} রিস্টক
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void dismissAlert(item.id)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 bg-white text-slate-600 text-[11px] font-medium hover:bg-slate-100 disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        <BellOff className="w-3 h-3" />
                        নীরব
                      </button>
                      <Link
                        href={href}
                        onClick={() => setOpen(false)}
                        className="ml-auto text-[11px] font-semibold text-emerald-700 hover:underline"
                      >
                        দেখুন →
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[11px] font-semibold">
            <Link
              href="/dashboard/feeds#inventory-stock"
              onClick={() => setOpen(false)}
              className="text-emerald-700 hover:underline"
            >
              খাদ্য স্টক
            </Link>
            <Link
              href="/dashboard/equipment#inventory-stock"
              onClick={() => setOpen(false)}
              className="text-teal-700 hover:underline"
            >
              যন্ত্রপাতি স্টক
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
