'use client';

import { useEffect, useMemo, useState } from 'react';
import type { CattleBreed, CattleProfile } from '@ekhamari/shared';
import {
  CheckCircle2,
  Droplets,
  History,
  Loader2,
  Minus,
  Moon,
  Plus,
  Sun,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import type { MilkProductionLog } from '@/lib/firestore-service';
import {
  computeMilkTotal,
  findMilkLogForCattleDate,
  getDairyCattleChoices,
  getLatestMilkLogForCattle,
  roundLiters,
  shiftDateByDays,
  validateMilkLogDraft,
} from '@/lib/milk-log-utils';

const BREED_LABELS: Record<CattleBreed, string> = {
  crossbred: 'সংকর জাত',
  friesian: 'ফ্রিজিয়ান',
  sahiwal: 'শাহীওয়াল',
  brahma: 'ব্রাহমা',
  local: 'দেশি',
  other: 'অন্যান্য',
};

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

function toBn(val: number | string): string {
  return String(val).replace(/\d/g, (ch) => BN_DIGITS[Number(ch)] ?? ch);
}

export interface QuickMilkLogSavePayload {
  cattle: CattleProfile;
  date: string;
  morningLiters: number;
  eveningLiters: number;
  totalLiters: number;
  notes?: string;
  existingLogId?: string;
}

interface QuickMilkLogModalProps {
  cattleList: CattleProfile[];
  milkLogs: MilkProductionLog[];
  initialCattleId: string;
  todayStr: string;
  onClose: () => void;
  onSave: (payload: QuickMilkLogSavePayload) => Promise<void>;
}

export function QuickMilkLogModal({
  cattleList,
  milkLogs,
  initialCattleId,
  todayStr,
  onClose,
  onSave,
}: QuickMilkLogModalProps) {
  const dairyPreferred = useMemo(() => getDairyCattleChoices(cattleList), [cattleList]);
  const orderedCattle = useMemo(() => {
    const dairyIds = new Set(dairyPreferred.map((c) => c.id));
    const rest = cattleList.filter((c) => !dairyIds.has(c.id));
    return [...dairyPreferred, ...rest];
  }, [cattleList, dairyPreferred]);

  const [selectedCattleId, setSelectedCattleId] = useState<string>(() => {
    if (initialCattleId && cattleList.some((c) => c.id === initialCattleId)) {
      return initialCattleId;
    }
    return orderedCattle[0]?.id ?? '';
  });
  const [date, setDate] = useState(todayStr);
  const [morningInput, setMorningInput] = useState('');
  const [eveningInput, setEveningInput] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const selectedCattle = useMemo(
    () => cattleList.find((c) => c.id === selectedCattleId) ?? null,
    [cattleList, selectedCattleId]
  );

  const existingLog = useMemo(
    () => findMilkLogForCattleDate(milkLogs, selectedCattleId, date),
    [milkLogs, selectedCattleId, date]
  );

  const previousLog = useMemo(
    () => getLatestMilkLogForCattle(milkLogs, selectedCattleId, date),
    [milkLogs, selectedCattleId, date]
  );

  const yesterdayStr = useMemo(() => shiftDateByDays(todayStr, -1), [todayStr]);

  // Populate morning/evening fields when an existing record is found for (cattleId, date)
  useEffect(() => {
    setError('');
    if (existingLog) {
      setMorningInput(String(existingLog.morningLiters));
      setEveningInput(String(existingLog.eveningLiters));
      setNotes(existingLog.notes ?? '');
    } else {
      setMorningInput('');
      setEveningInput('');
      setNotes('');
    }
  }, [existingLog]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !saving) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, saving]);

  const numericMorning = morningInput.trim() === '' ? 0 : Number(morningInput);
  const numericEvening = eveningInput.trim() === '' ? 0 : Number(eveningInput);
  const liveTotal = computeMilkTotal(
    Number.isNaN(numericMorning) ? 0 : numericMorning,
    Number.isNaN(numericEvening) ? 0 : numericEvening
  );
  const deltaVsPrev =
    previousLog && liveTotal > 0 ? roundLiters(liveTotal - previousLog.totalLiters) : null;

  function adjustShift(field: 'morning' | 'evening', delta: number) {
    setError('');
    if (field === 'morning') {
      const base = Number.isNaN(numericMorning) ? 0 : numericMorning;
      const next = Math.max(0, Math.min(100, roundLiters(base + delta)));
      setMorningInput(String(next));
    } else {
      const base = Number.isNaN(numericEvening) ? 0 : numericEvening;
      const next = Math.max(0, Math.min(100, roundLiters(base + delta)));
      setEveningInput(String(next));
    }
  }

  function applyPreviousRecord() {
    if (!previousLog) return;
    setError('');
    setMorningInput(String(previousLog.morningLiters));
    setEveningInput(String(previousLog.eveningLiters));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCattle) {
      setError('অনুগ্রহ করে একটি গবাদিপশু নির্বাচন করুন।');
      return;
    }

    const validation = validateMilkLogDraft({
      cattleId: selectedCattleId,
      date,
      morningInput,
      eveningInput,
    });
    if (!validation.valid) {
      setError(validation.error);
      return;
    }

    setError('');
    setSaving(true);
    try {
      await onSave({
        cattle: selectedCattle,
        date,
        morningLiters: validation.morningLiters,
        eveningLiters: validation.eveningLiters,
        totalLiters: validation.totalLiters,
        notes: notes.trim() || undefined,
        existingLogId: existingLog?.id,
      });
    } catch {
      setError('দুধের রেকর্ড সংরক্ষণ করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।');
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-milk-modal-title"
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl my-auto"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
              <Droplets className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="quick-milk-modal-title"
                className="text-base font-bold text-slate-900 truncate"
              >
                দৈনিক দুধের হিসাব লগ করুন
              </h2>
              <p className="text-xs text-slate-500 truncate">
                সকাল ও বিকালের দুধের পরিমাণ দ্রুত সংরক্ষণ করুন
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="মোডাল বন্ধ করুন"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Cattle & Date Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="quick-milk-cattle"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                পশু নির্বাচন *
              </label>
              <select
                id="quick-milk-cattle"
                value={selectedCattleId}
                onChange={(e) => setSelectedCattleId(e.target.value)}
                disabled={orderedCattle.length === 0 || saving}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                {orderedCattle.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.tagNumber} {c.name ? `- ${c.name}` : ''} ({BREED_LABELS[c.breed]})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="quick-milk-date"
                  className="text-xs font-semibold text-slate-700"
                >
                  তারিখ *
                </label>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setDate(todayStr)}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                      date === todayStr
                        ? 'bg-sky-100 text-sky-800'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    আজ
                  </button>
                  <button
                    type="button"
                    onClick={() => setDate(yesterdayStr)}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                      date === yesterdayStr
                        ? 'bg-sky-100 text-sky-800'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    গতকাল
                  </button>
                </div>
              </div>
              <input
                id="quick-milk-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                disabled={saving}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          {/* Existing Record Indicator OR Copy Previous Helper */}
          {existingLog ? (
            <div className="rounded-xl bg-sky-50 border border-sky-200 px-3.5 py-2.5 text-xs text-sky-800 flex items-center justify-between gap-2">
              <span className="font-medium">
                এই তারিখে আগের রেকর্ড পাওয়া গেছে (মোট {toBn(existingLog.totalLiters.toFixed(1))}{' '}
                লি.) — সংরক্ষণ করলে আপডেট হবে।
              </span>
            </div>
          ) : previousLog ? (
            <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2 text-xs text-slate-600 flex items-center justify-between gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-slate-500" />
                সর্বশেষ ({previousLog.date}): সকাল {toBn(previousLog.morningLiters)} লি. • বিকাল{' '}
                {toBn(previousLog.eveningLiters)} লি.
              </span>
              <button
                type="button"
                onClick={applyPreviousRecord}
                className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-[11px] font-semibold text-sky-700 hover:bg-sky-50 transition-colors cursor-pointer"
              >
                আগের মতো বসান
              </button>
            </div>
          ) : null}

          {/* Morning & Evening Milk Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-3.5 space-y-2">
              <label
                htmlFor="quick-milk-morning"
                className="flex items-center gap-1.5 text-xs font-bold text-amber-800"
              >
                <Sun className="w-4 h-4 text-amber-600" />
                সকালের দুধ (লিটার)
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => adjustShift('morning', -0.5)}
                  aria-label="সকালের দুধ ০.৫ লিটার কমান"
                  className="w-9 h-9 rounded-lg border border-slate-300 bg-white text-slate-700 flex items-center justify-center hover:bg-slate-100 shrink-0 cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <input
                  id="quick-milk-morning"
                  type="number"
                  min={0}
                  max={100}
                  step={0.1}
                  placeholder={previousLog ? String(previousLog.morningLiters) : '0.0'}
                  value={morningInput}
                  onChange={(e) => {
                    setError('');
                    setMorningInput(e.target.value);
                  }}
                  disabled={saving}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-center text-base font-bold bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                <button
                  type="button"
                  onClick={() => adjustShift('morning', 0.5)}
                  aria-label="সকালের দুধ ০.৫ লিটার বাড়ান"
                  className="w-9 h-9 rounded-lg border border-slate-300 bg-white text-slate-700 flex items-center justify-center hover:bg-slate-100 shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5 space-y-2">
              <label
                htmlFor="quick-milk-evening"
                className="flex items-center gap-1.5 text-xs font-bold text-emerald-800"
              >
                <Moon className="w-4 h-4 text-emerald-600" />
                বিকালের দুধ (লিটার)
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => adjustShift('evening', -0.5)}
                  aria-label="বিকালের দুধ ০.৫ লিটার কমান"
                  className="w-9 h-9 rounded-lg border border-slate-300 bg-white text-slate-700 flex items-center justify-center hover:bg-slate-100 shrink-0 cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <input
                  id="quick-milk-evening"
                  type="number"
                  min={0}
                  max={100}
                  step={0.1}
                  placeholder={previousLog ? String(previousLog.eveningLiters) : '0.0'}
                  value={eveningInput}
                  onChange={(e) => {
                    setError('');
                    setEveningInput(e.target.value);
                  }}
                  disabled={saving}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-center text-base font-bold bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <button
                  type="button"
                  onClick={() => adjustShift('evening', 0.5)}
                  aria-label="বিকালের দুধ ০.৫ লিটার বাড়ান"
                  className="w-9 h-9 rounded-lg border border-slate-300 bg-white text-slate-700 flex items-center justify-center hover:bg-slate-100 shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Live Daily Total Summary */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-medium text-slate-500">দৈনিক মোট উৎপাদন</p>
              <p className="text-xl font-extrabold text-sky-700">
                {toBn(liveTotal.toFixed(1))} লিটার
              </p>
            </div>
            {deltaVsPrev !== null && (
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                  deltaVsPrev >= 0
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-rose-50 text-rose-700'
                }`}
              >
                {deltaVsPrev >= 0 ? (
                  <TrendingUp className="w-3.5 h-3.5" />
                ) : (
                  <TrendingDown className="w-3.5 h-3.5" />
                )}
                {deltaVsPrev >= 0 ? '+' : ''}
                {toBn(deltaVsPrev.toFixed(1))} লি. (আগের চেয়ে)
              </span>
            )}
          </div>

          {/* Optional Note */}
          <div>
            <label
              htmlFor="quick-milk-notes"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              মন্তব্য / নোট (ঐচ্ছিক)
            </label>
            <input
              id="quick-milk-notes"
              type="text"
              maxLength={300}
              placeholder="যেমন: দানাদার খাদ্য বাড়ানো হয়েছে বা সুস্থ আছে"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={saving}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2"
            >
              {error}
            </p>
          )}

          {/* Actions */}
          <div className="pt-1 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs sm:text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={saving || orderedCattle.length === 0}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 text-white text-xs sm:text-sm font-semibold hover:bg-sky-700 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              {saving
                ? 'সংরক্ষণ হচ্ছে...'
                : existingLog
                ? 'রেকর্ড আপডেট করুন'
                : 'দুধ রেকর্ড সংরক্ষণ করুন'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
