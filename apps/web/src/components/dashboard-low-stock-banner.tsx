'use client';

import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  BellOff,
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

export function DashboardLowStockBanner() {
  const {
    lowStockAlerts,
    outOfStockCount,
    feedLowCount,
    equipmentLowCount,
    loading,
    error,
    clearError,
    isBusy,
    restockItem,
    dismissAlert,
  } = useInventoryAlerts();

  if (loading || (lowStockAlerts.length === 0 && !error)) return null;

  const hasCritical = outOfStockCount > 0;
  const visibleAlerts = lowStockAlerts.slice(0, 4);
  const remainingCount = Math.max(0, lowStockAlerts.length - visibleAlerts.length);

  return (
    <section
      className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${
        hasCritical || error
          ? 'bg-rose-50/90 border-rose-200'
          : 'bg-amber-50/90 border-amber-200'
      }`}
    >
      {error && (
        <div className="px-3 py-2 rounded-xl bg-white border border-rose-200 flex items-center justify-between gap-2 text-xs text-rose-700 font-medium">
          <span className="truncate">{error}</span>
          <button
            type="button"
            onClick={clearError}
            aria-label="বন্ধ করুন"
            className="p-0.5 rounded hover:bg-rose-100 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {lowStockAlerts.length > 0 && (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  hasCritical ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'
                }`}
              >
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  লো-স্টক সতর্কতা নোটিফিকেশন ({toBn(lowStockAlerts.length)}টি আইটেম)
                </h2>
                <p className="text-xs text-slate-600">
                  {feedLowCount > 0 ? `পশুখাদ্য: ${toBn(feedLowCount)}টি` : ''}
                  {feedLowCount > 0 && equipmentLowCount > 0 ? ' • ' : ''}
                  {equipmentLowCount > 0 ? `ইকুইপমেন্ট: ${toBn(equipmentLowCount)}টি` : ''}
                  {outOfStockCount > 0 ? ` • ${toBn(outOfStockCount)}টি স্টক শেষ` : ''}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {feedLowCount > 0 && (
                <Link
                  href="/dashboard/feeds#inventory-stock"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition-colors"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  খাদ্য স্টক দেখুন
                </Link>
              )}
              {equipmentLowCount > 0 && (
                <Link
                  href="/dashboard/equipment#inventory-stock"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 transition-colors"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  যন্ত্রপাতি স্টক
                  <ArrowRight className="w-3 h-3" />
                </Link>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {visibleAlerts.map((item) => {
              const isOut = getStockSeverity(item) === 'out_of_stock';
              const busy = isBusy(item.id);
              const restockStep = item.type === 'feed' ? 5 : 2;
              return (
                <div
                  key={item.id}
                  className="bg-white rounded-xl p-3 border border-slate-200/80 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          isOut
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {isOut ? 'স্টক শেষ' : 'কম স্টক'}
                      </span>
                      <span className="text-[10px] font-semibold text-slate-500">
                        {item.type === 'feed' ? 'পশুখাদ্য' : 'ইকুইপমেন্ট'}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-slate-900 mt-1 truncate">{item.name}</p>
                    <p className="text-[11px] text-slate-500">
                      বর্তমান মজুত: {toBn(item.currentQty)} / সীমা {toBn(item.reorderLevel)} {item.unit}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void restockItem(item.id, restockStep)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold hover:bg-emerald-700 disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      <PackagePlus className="w-3 h-3" />
                      +{toBn(restockStep)}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void dismissAlert(item.id)}
                      title="নীরব করুন"
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                    >
                      <BellOff className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {remainingCount > 0 && (
            <p className="text-[11px] font-semibold text-slate-600">
              আরও {toBn(remainingCount)}টি সতর্কতা রয়েছে — উপরের ঘণ্টা আইকন অথবা খাদ্য/যন্ত্রপাতি পাতায় সবগুলো দেখুন।
            </p>
          )}
        </>
      )}
    </section>
  );
}
