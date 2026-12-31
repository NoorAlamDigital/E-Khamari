'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BellOff,
  BellRing,
  CheckCircle2,
  Minus,
  Package,
  PackagePlus,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  getStockSeverity,
  sortInventoryByUrgency,
  useInventoryAlerts,
} from '@/lib/inventory-context';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

function toBn(val: number | string): string {
  return String(val).replace(/\d/g, (ch) => BN_DIGITS[Number(ch)] ?? ch);
}

type StatusFilter = 'all' | 'low' | 'healthy';

interface InventoryStockPanelProps {
  scope: 'feed' | 'equipment';
  id?: string;
}

export function InventoryStockPanel({ scope, id = 'inventory-stock' }: InventoryStockPanelProps) {
  const {
    items,
    loading,
    error,
    clearError,
    isSignedIn,
    isBusy,
    addItem,
    adjustStock,
    restockItem,
    updateReorderLevel,
    dismissAlert,
    restoreAlert,
    removeItem,
    seedStarterInventory,
  } = useInventoryAlerts();

  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState(scope === 'feed' ? 'concentrate' : 'milking');
  const [currentQty, setCurrentQty] = useState('5');
  const [reorderLevel, setReorderLevel] = useState(scope === 'feed' ? '8' : '2');
  const [unit, setUnit] = useState(scope === 'feed' ? 'বস্তা' : 'পিস');
  const [supplierName, setSupplierName] = useState('');
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [editingThresholdId, setEditingThresholdId] = useState<string | null>(null);
  const [thresholdDraft, setThresholdDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [notice, setNotice] = useState('');
  const [localError, setLocalError] = useState('');
  const noticeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  function flashNotice(message: string) {
    setNotice(message);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => setNotice(''), 4000);
  }

  const scopedItems = useMemo(
    () => sortInventoryByUrgency(items.filter((item) => item.type === scope)),
    [items, scope]
  );

  const filteredItems = useMemo(() => {
    if (statusFilter === 'low') {
      return scopedItems.filter((item) => getStockSeverity(item) !== 'healthy');
    }
    if (statusFilter === 'healthy') {
      return scopedItems.filter((item) => getStockSeverity(item) === 'healthy');
    }
    return scopedItems;
  }, [scopedItems, statusFilter]);

  const activeAlerts = useMemo(
    () =>
      scopedItems.filter(
        (item) => getStockSeverity(item) !== 'healthy' && !item.alertDismissed
      ),
    [scopedItems]
  );

  const mutedAlerts = useMemo(
    () =>
      scopedItems.filter(
        (item) => getStockSeverity(item) !== 'healthy' && Boolean(item.alertDismissed)
      ),
    [scopedItems]
  );

  const lowCountAll = scopedItems.filter((i) => getStockSeverity(i) !== 'healthy').length;
  const healthyCountAll = scopedItems.length - lowCountAll;
  const outOfStockCount = activeAlerts.filter((i) => getStockSeverity(i) === 'out_of_stock').length;

  const isFeed = scope === 'feed';
  const restockStep = isFeed ? 5 : 2;
  const accentBtn = isFeed
    ? 'bg-emerald-600 hover:bg-emerald-700'
    : 'bg-teal-600 hover:bg-teal-700';

  const categoryOptions = isFeed
    ? [
        { value: 'concentrate', label: 'দানাদার খাদ্য' },
        { value: 'mineral', label: 'মিনারেল প্রিমিক্স' },
        { value: 'fodder', label: 'সাইলেজ / ঘাস' },
        { value: 'supplement', label: 'সাপ্লিমেন্ট' },
      ]
    : [
        { value: 'milking', label: 'মিল্কিং যন্ত্র ও পার্টস' },
        { value: 'chaff_cutter', label: 'চাফ কাটার ও ব্লেড' },
        { value: 'mat', label: 'ক্যাটল ম্যাট' },
        { value: 'pump', label: 'ওয়াটার পাম্প' },
        { value: 'other', label: 'অন্যান্য সরঞ্জাম' },
      ];

  const categoryLabelMap = Object.fromEntries(categoryOptions.map((c) => [c.value, c.label]));
  const displayError = localError || error;

  async function handleAddItem(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedUnit = unit.trim();
    if (!trimmedName || !trimmedUnit) {
      setLocalError('আইটেমের নাম ও একক পূরণ করুন।');
      return;
    }

    setLocalError('');
    setSaving(true);
    try {
      await addItem({
        type: scope,
        name: trimmedName,
        category,
        currentQty: Math.max(0, Number(currentQty) || 0),
        reorderLevel: Math.max(0, Number(reorderLevel) || 0),
        unit: trimmedUnit,
        ...(supplierName.trim() ? { supplierName: supplierName.trim() } : {}),
      });
      setName('');
      setSupplierName('');
      setCurrentQty('5');
      setShowAddForm(false);
      flashNotice(`"${trimmedName}" ইনভেন্টরিতে যুক্ত করা হয়েছে।`);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'আইটেম যুক্ত করতে সমস্যা হয়েছে।');
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveThreshold(itemId: string) {
    const parsed = Number(thresholdDraft);
    const val = Number.isFinite(parsed) ? Math.max(0, Number(parsed.toFixed(1))) : 0;
    const ok = await updateReorderLevel(itemId, val);
    if (ok) {
      setEditingThresholdId(null);
      flashNotice(`সতর্কতা সীমা ${toBn(val)} হিসেবে হালনাগাদ হয়েছে।`);
    }
  }

  async function handleDeleteItem(itemId: string, itemName: string) {
    const ok = await removeItem(itemId);
    if (ok) {
      setConfirmDeleteId(null);
      flashNotice(`"${itemName}" তালিকা থেকে মুছে ফেলা হয়েছে।`);
    }
  }

  async function handleLoadStarter() {
    setLocalError('');
    setSeeding(true);
    try {
      const count = await seedStarterInventory(scope);
      if (count > 0) {
        flashNotice(`${toBn(count)}টি প্রাথমিক নমুনা আইটেম যুক্ত হয়েছে।`);
      } else {
        flashNotice('নমুনা আইটেমগুলো ইতিমধ্যেই যুক্ত আছে।');
      }
    } finally {
      setSeeding(false);
    }
  }

  return (
    <section
      id={id}
      className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              isFeed ? 'bg-emerald-50 text-emerald-700' : 'bg-teal-50 text-teal-700'
            }`}
          >
            <Package className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {isFeed
                ? 'খামারের পশুখাদ্য মজুত ও লো-স্টক সতর্কতা'
                : 'খামারের যন্ত্রপাতি মজুত ও লো-স্টক সতর্কতা'}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              সতর্কতা সীমার নিচে স্টক নামলে স্বয়ংক্রিয়ভাবে নোটিফিকেশন বেল ও ব্যানারে সতর্ক করবে
              {isSignedIn ? ' (Firestore-এ সেভ হচ্ছে)' : ' (ব্রাউজার লোকাল স্টোরেজে সেভ হচ্ছে)'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setLocalError('');
            clearError();
            setShowAddForm((prev) => !prev);
          }}
          className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-white text-xs font-semibold transition-colors cursor-pointer shrink-0 ${accentBtn}`}
        >
          <Plus className="w-4 h-4" />
          {showAddForm ? 'ফর্ম বন্ধ করুন' : 'নতুন আইটেম যোগ'}
        </button>
      </div>

      {/* Error Banner */}
      {displayError && (
        <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800 flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
            {displayError}
          </span>
          <button
            type="button"
            onClick={() => {
              setLocalError('');
              clearError();
            }}
            aria-label="ত্রুটি বার্তা বন্ধ করুন"
            className="p-0.5 rounded hover:bg-rose-100 text-rose-600 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Active Low-Stock Alert Banner */}
      {activeAlerts.length > 0 && (
        <div
          className={`rounded-2xl border p-4 space-y-2.5 ${
            outOfStockCount > 0
              ? 'bg-rose-50 border-rose-200'
              : 'bg-amber-50 border-amber-200'
          }`}
        >
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <AlertTriangle
              className={`w-4 h-4 shrink-0 ${
                outOfStockCount > 0 ? 'text-rose-600' : 'text-amber-600'
              }`}
            />
            <span>
              {toBn(activeAlerts.length)}টি {isFeed ? 'পশুখাদ্য' : 'যন্ত্রপাতি/পার্টস'}-এর স্টক কম
              {outOfStockCount > 0 ? ` (${toBn(outOfStockCount)}টি স্টক শেষ!)` : ''}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {activeAlerts.map((item) => {
              const isOut = getStockSeverity(item) === 'out_of_stock';
              const busy = isBusy(item.id);
              return (
                <div
                  key={item.id}
                  className="bg-white rounded-xl p-3 border border-slate-200/80 flex items-center justify-between gap-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{item.name}</p>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      মজুত:{' '}
                      <strong className={isOut ? 'text-rose-600' : 'text-amber-700'}>
                        {toBn(item.currentQty)} {item.unit}
                      </strong>{' '}
                      (সীমা: {toBn(item.reorderLevel)} {item.unit})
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
                      title="সতর্কতা নীরব করুন"
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                    >
                      <BellOff className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {notice && (
        <div className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {notice}
        </div>
      )}

      {/* Add Inventory Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddItem}
          className="rounded-xl bg-slate-50 border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
        >
          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">আইটেমের নাম *</label>
            <input
              type="text"
              required
              placeholder={isFeed ? 'যেমন: গমের ভুসি (৩৫ কেজি)' : 'যেমন: মিল্ক ফিল্টার পেপার'}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">ধরন</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
            >
              {categoryOptions.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">বর্তমান মজুত</label>
            <input
              type="number"
              min={0}
              max={100000}
              step="0.1"
              value={currentQty}
              onChange={(e) => setCurrentQty(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">সতর্কতা সীমা</label>
            <input
              type="number"
              min={0}
              max={100000}
              step="0.1"
              value={reorderLevel}
              onChange={(e) => setReorderLevel(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">একক *</label>
            <input
              type="text"
              required
              placeholder={isFeed ? 'বস্তা / কেজি' : 'পিস / সেট'}
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-4">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              সরবরাহকারী (ঐচ্ছিক)
            </label>
            <input
              type="text"
              placeholder="সরবরাহকারী বা দোকানের নাম"
              value={supplierName}
              onChange={(e) => setSupplierName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className={`sm:col-span-2 lg:col-span-2 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-semibold disabled:opacity-50 cursor-pointer ${accentBtn}`}
          >
            <Plus className="w-3.5 h-3.5" />
            {saving ? 'সেভ হচ্ছে...' : 'স্টক তালিকায় যোগ করুন'}
          </button>
        </form>
      )}

      {/* Status Filter Tabs */}
      {!loading && scopedItems.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { key: 'all' as const, label: `সব (${toBn(scopedItems.length)})` },
            { key: 'low' as const, label: `কম/শেষ (${toBn(lowCountAll)})` },
            { key: 'healthy' as const, label: `পর্যাপ্ত (${toBn(healthyCountAll)})` },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                statusFilter === tab.key
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Inventory Items List */}
      {loading ? (
        <p className="text-xs text-slate-500">মজুত তথ্য লোড হচ্ছে...</p>
      ) : scopedItems.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-700">
            এখনো কোনো {isFeed ? 'পশুখাদ্য' : 'যন্ত্রপাতি'} স্টক আইটেম যুক্ত করা হয়নি।
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(true)}
              className={`px-3.5 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer ${accentBtn}`}
            >
              প্রথম আইটেম যোগ করুন
            </button>
            <button
              type="button"
              disabled={seeding}
              onClick={handleLoadStarter}
              className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
            >
              {seeding ? 'লোড হচ্ছে...' : 'নমুনা ইনভেন্টরি লোড করুন'}
            </button>
          </div>
        </div>
      ) : filteredItems.length === 0 ? (
        <p className="text-xs text-slate-500 py-4 text-center">
          এই ফিল্টারে কোনো আইটেম পাওয়া যায়নি।
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredItems.map((item) => {
            const severity = getStockSeverity(item);
            const isOut = severity === 'out_of_stock';
            const isLow = severity === 'low_stock';
            const busy = isBusy(item.id);
            const targetMax = Math.max(item.reorderLevel * 2, item.currentQty, 1);
            const pct = Math.min(100, Math.round((item.currentQty / targetMax) * 100));

            return (
              <div
                key={item.id}
                className={`rounded-xl border p-4 flex flex-col justify-between space-y-3 ${
                  isOut
                    ? 'border-rose-200 bg-rose-50/40'
                    : isLow
                    ? 'border-amber-200 bg-amber-50/40'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      {categoryLabelMap[item.category] ?? item.category}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        isOut
                          ? 'bg-rose-100 text-rose-700'
                          : isLow
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {isOut ? 'স্টক শেষ' : isLow ? 'কম স্টক' : 'পর্যাপ্ত'}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-slate-900 leading-snug">{item.name}</h3>
                    {item.supplierName && (
                      <p className="text-[11px] text-slate-500 mt-0.5">{item.supplierName}</p>
                    )}
                  </div>

                  {/* Stock Level Bar */}
                  <div className="space-y-1">
                    <div className="flex items-baseline justify-between text-xs gap-2">
                      <span
                        className={`font-extrabold text-base ${
                          isOut ? 'text-rose-600' : isLow ? 'text-amber-700' : 'text-slate-900'
                        }`}
                      >
                        {toBn(item.currentQty)} {item.unit}
                      </span>

                      {editingThresholdId === item.id ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={0}
                            max={100000}
                            step="0.1"
                            value={thresholdDraft}
                            onChange={(e) => setThresholdDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                void handleSaveThreshold(item.id);
                              } else if (e.key === 'Escape') {
                                setEditingThresholdId(null);
                              }
                            }}
                            autoFocus
                            className="w-16 rounded-md border border-slate-300 px-1.5 py-0.5 text-[11px] bg-white"
                          />
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleSaveThreshold(item.id)}
                            className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-900 text-white disabled:opacity-50 cursor-pointer"
                          >
                            সেভ
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingThresholdId(null)}
                            aria-label="বাতিল"
                            className="p-0.5 rounded text-slate-500 hover:bg-slate-200 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingThresholdId(item.id);
                            setThresholdDraft(String(item.reorderLevel));
                          }}
                          className="text-[11px] text-slate-500 hover:text-emerald-700 underline decoration-dotted cursor-pointer shrink-0"
                          title="সতর্কতা সীমা পরিবর্তন করুন"
                        >
                          সীমা: {toBn(item.reorderLevel)}
                        </button>
                      )}
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-200/70 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          isOut ? 'bg-rose-500' : isLow ? 'bg-amber-500' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Controls */}
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={busy || item.currentQty <= 0}
                      onClick={() => void adjustStock(item.id, -1)}
                      aria-label="স্টক কমান"
                      className="w-7 h-7 rounded-lg border border-slate-300 bg-white flex items-center justify-center text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void adjustStock(item.id, 1)}
                      aria-label="স্টক বাড়ান"
                      className="w-7 h-7 rounded-lg border border-slate-300 bg-white flex items-center justify-center text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void restockItem(item.id, restockStep)}
                      className="px-2 h-7 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold hover:bg-emerald-700 disabled:opacity-40 cursor-pointer"
                    >
                      +{toBn(restockStep)}
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    {severity !== 'healthy' && item.alertDismissed && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void restoreAlert(item.id)}
                        title="সতর্কতা পুনরায় চালু করুন"
                        className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-100 disabled:opacity-40 cursor-pointer"
                      >
                        <BellRing className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {confirmDeleteId === item.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDeleteItem(item.id, item.name)}
                          className="px-2 py-1 rounded-md bg-rose-600 text-white text-[10px] font-bold hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
                        >
                          মুছুন
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-1.5 py-1 rounded-md bg-slate-200 text-slate-700 text-[10px] font-semibold hover:bg-slate-300 cursor-pointer"
                        >
                          না
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setConfirmDeleteId(item.id)}
                        title="মুছে ফেলুন"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-40 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {mutedAlerts.length > 0 && (
        <p className="text-[11px] text-slate-500">
          নীরবকৃত কম স্টক সতর্কতা: {toBn(mutedAlerts.length)}টি (আইটেমে থাকা ঘণ্টা আইকনে ক্লিক করে
          পুনরায় চালু করতে পারেন)।
        </p>
      )}
    </section>
  );
}
