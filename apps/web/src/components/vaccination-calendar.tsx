'use client';

import { useMemo, useState } from 'react';
import type { CattleBreed, CattleProfile, HealthRecord } from '@ekhamari/shared';
import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileCheck2,
  MessageSquareText,
  Trash2,
} from 'lucide-react';
import { SMS_PHONE_REGEX } from '@/lib/firestore-service';

export interface CalendarScheduleItem {
  record: HealthRecord;
  cattle?: CattleProfile;
  daysRemaining: number | null;
  urgency: 'overdue' | 'due_soon' | 'scheduled' | 'completed';
}

interface VaccinationCalendarProps {
  schedules: CalendarScheduleItem[];
  todayStr: string;
  breedLabels: Record<CattleBreed, string>;
  smsSentKeySet: Set<string>;
  smsPhone: string;
  smsSendingId: string | null;
  onSendTestSms: (record: HealthRecord, cattle?: CattleProfile) => void;
  onCompleteAndReschedule: (record: HealthRecord) => void;
  onOpenCertificate: (cattleId: string) => void;
  onDeleteRecord: (id: string) => void;
  selectedIds?: string[];
  onToggleSelect?: (id: string) => void;
  onBatchComplete?: () => void;
  batchCompleting?: boolean;
}

const WEEKDAYS_BN = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'];

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

function toBengaliNumber(value: number | string): string {
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

function formatDateKey(year: number, monthIndex: number, day: number): string {
  const mm = String(monthIndex + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

function parseDateParts(dateStr: string): { year: number; month: number; day: number } {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth(), day: now.getDate() };
  }
  return { year: y, month: m - 1, day: d };
}

function formatMonthYearBn(year: number, monthIndex: number): string {
  const dt = new Date(year, monthIndex, 1);
  try {
    return new Intl.DateTimeFormat('bn-BD', {
      month: 'long',
      year: 'numeric',
    }).format(dt);
  } catch {
    return `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
  }
}

function formatFullDateBn(dateStr: string): string {
  const { year, month, day } = parseDateParts(dateStr);
  const dt = new Date(year, month, day);
  try {
    return new Intl.DateTimeFormat('bn-BD', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(dt);
  } catch {
    return dateStr;
  }
}

function getToneClasses(item: CalendarScheduleItem) {
  if (item.urgency === 'overdue') {
    return {
      chip: 'bg-rose-100 text-rose-800 border-rose-200 hover:bg-rose-200/70',
      dot: 'bg-rose-500',
      badge: 'bg-rose-100 text-rose-700',
    };
  }
  if (item.daysRemaining === 1) {
    return {
      chip: 'bg-sky-100 text-sky-900 border-sky-200 hover:bg-sky-200/70',
      dot: 'bg-sky-500',
      badge: 'bg-sky-100 text-sky-800',
    };
  }
  if (item.urgency === 'due_soon') {
    return {
      chip: 'bg-amber-100 text-amber-900 border-amber-200 hover:bg-amber-200/70',
      dot: 'bg-amber-500',
      badge: 'bg-amber-100 text-amber-800',
    };
  }
  return {
    chip: 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100',
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-50 text-emerald-700',
  };
}

function shortVaccineTitle(title: string): string {
  const parenIdx = title.indexOf('(');
  if (parenIdx > 0) {
    const inside = title.slice(parenIdx + 1, title.indexOf(')') > parenIdx ? title.indexOf(')') : undefined);
    if (inside && inside.length <= 14) return inside;
  }
  return title.length > 14 ? `${title.slice(0, 14)}…` : title;
}

export function VaccinationCalendar({
  schedules,
  todayStr,
  breedLabels,
  smsSentKeySet,
  smsPhone,
  smsSendingId,
  onSendTestSms,
  onCompleteAndReschedule,
  onOpenCertificate,
  onDeleteRecord,
  selectedIds = [],
  onToggleSelect,
  onBatchComplete,
  batchCompleting = false,
}: VaccinationCalendarProps) {
  const todayParts = useMemo(() => parseDateParts(todayStr), [todayStr]);
  const [viewYear, setViewYear] = useState(todayParts.year);
  const [viewMonth, setViewMonth] = useState(todayParts.month);
  const [selectedDate, setSelectedDate] = useState(todayStr);

  // Map YYYY-MM-DD -> scheduled items
  const schedulesByDate = useMemo(() => {
    const map = new Map<string, CalendarScheduleItem[]>();
    for (const item of schedules) {
      if (!item.record.nextDueDate) continue;
      const key = item.record.nextDueDate;
      const list = map.get(key);
      if (list) list.push(item);
      else map.set(key, [item]);
    }
    return map;
  }, [schedules]);

  // Build calendar cells (Sun–Sat rows covering full month)
  const calendarCells = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const startWeekday = firstOfMonth.getDay(); // 0 = Sunday
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const totalCells = Math.ceil((startWeekday + daysInMonth) / 7) * 7;

    const cells: Array<{
      dateKey: string;
      day: number;
      inCurrentMonth: boolean;
      items: CalendarScheduleItem[];
    }> = [];

    for (let i = 0; i < totalCells; i += 1) {
      const dt = new Date(viewYear, viewMonth, 1 - startWeekday + i);
      const key = formatDateKey(dt.getFullYear(), dt.getMonth(), dt.getDate());
      cells.push({
        dateKey: key,
        day: dt.getDate(),
        inCurrentMonth: dt.getMonth() === viewMonth && dt.getFullYear() === viewYear,
        items: schedulesByDate.get(key) ?? [],
      });
    }
    return cells;
  }, [viewYear, viewMonth, schedulesByDate]);

  // Summary counts for the visible month only
  const monthSummary = useMemo(() => {
    const prefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-`;
    let total = 0;
    let overdue = 0;
    let dueSoon = 0;
    let upcoming = 0;
    for (const item of schedules) {
      const due = item.record.nextDueDate;
      if (!due || !due.startsWith(prefix)) continue;
      total += 1;
      if (item.urgency === 'overdue') overdue += 1;
      else if (item.urgency === 'due_soon') dueSoon += 1;
      else upcoming += 1;
    }
    return { total, overdue, dueSoon, upcoming };
  }, [schedules, viewYear, viewMonth]);

  // Nearest month with a scheduled vaccination (for empty-month quick jump)
  const nearestScheduledDate = useMemo(() => {
    const dated = schedules
      .map((s) => s.record.nextDueDate)
      .filter((d): d is string => Boolean(d))
      .sort();
    if (dated.length === 0) return null;
    const futureOrToday = dated.find((d) => d >= todayStr);
    return futureOrToday ?? dated[0];
  }, [schedules, todayStr]);

  const selectedDayItems = schedulesByDate.get(selectedDate) ?? [];
  const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const selectedDayCheckedCount = selectedDayItems.filter((item) =>
    selectedIdSet.has(item.record.id)
  ).length;
  const isPhoneValid = SMS_PHONE_REGEX.test(smsPhone.trim());

  function goToPrevMonth() {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function goToNextMonth() {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  function goToToday() {
    setViewYear(todayParts.year);
    setViewMonth(todayParts.month);
    setSelectedDate(todayStr);
  }

  function handleSelectCell(dateKey: string, inCurrentMonth: boolean) {
    setSelectedDate(dateKey);
    if (!inCurrentMonth) {
      const parts = parseDateParts(dateKey);
      setViewYear(parts.year);
      setViewMonth(parts.month);
    }
  }

  function jumpToDate(dateStr: string) {
    const parts = parseDateParts(dateStr);
    setViewYear(parts.year);
    setViewMonth(parts.month);
    setSelectedDate(dateStr);
  }

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        {/* Calendar Header Controls */}
        <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={goToPrevMonth}
                aria-label="আগের মাস"
                className="p-1.5 rounded-lg text-slate-700 hover:bg-white hover:shadow-xs transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={goToToday}
                className="px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-700 hover:bg-white hover:shadow-xs transition-colors"
              >
                এই মাস
              </button>
              <button
                type="button"
                onClick={goToNextMonth}
                aria-label="পরবর্তী মাস"
                className="p-1.5 rounded-lg text-slate-700 hover:bg-white hover:shadow-xs transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900">
                {formatMonthYearBn(viewYear, viewMonth)}
              </h3>
              <p className="text-[11px] text-slate-500">
                এই মাসে নির্ধারিত টিকা: {toBengaliNumber(monthSummary.total)}টি
                {monthSummary.overdue > 0 ? ` • মেয়াদ উত্তীর্ণ: ${toBengaliNumber(monthSummary.overdue)}টি` : ''}
                {monthSummary.dueSoon > 0 ? ` • শীঘ্রই: ${toBengaliNumber(monthSummary.dueSoon)}টি` : ''}
              </p>
            </div>
          </div>

          {/* Color Legend */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              মেয়াদ উত্তীর্ণ
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
              ২৪ ঘণ্টা বাকি
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              ৭ দিনের মধ্যে
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              নির্ধারিত
            </span>
          </div>
        </div>

        {/* Empty-month jump helper */}
        {monthSummary.total === 0 && nearestScheduledDate && (
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600">
            <span>এই মাসে কোনো টিকার নির্ধারিত তারিখ নেই।</span>
            <button
              type="button"
              onClick={() => jumpToDate(nearestScheduledDate)}
              className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 hover:text-emerald-800 self-start sm:self-auto"
            >
              <CalendarDays className="w-3.5 h-3.5" />
              নিকটতম টিকার তারিখে যান ({nearestScheduledDate})
            </button>
          </div>
        )}

        {/* Weekday Header */}
        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/70">
          {WEEKDAYS_BN.map((dayName) => (
            <div
              key={dayName}
              className="py-2.5 text-center text-[11px] sm:text-xs font-bold text-slate-600"
            >
              {dayName}
            </div>
          ))}
        </div>

        {/* Full Month Grid */}
        <div className="grid grid-cols-7 divide-x divide-y divide-slate-100 border-b border-slate-100">
          {calendarCells.map(({ dateKey, day, inCurrentMonth, items }) => {
            const isToday = dateKey === todayStr;
            const isSelected = dateKey === selectedDate;
            const overflowCount = Math.max(0, items.length - 2);

            return (
              <button
                key={dateKey}
                type="button"
                onClick={() => handleSelectCell(dateKey, inCurrentMonth)}
                aria-label={`${dateKey}${items.length > 0 ? `, ${items.length}টি টিকা` : ''}`}
                className={`group text-left min-h-[68px] sm:min-h-[104px] p-1.5 sm:p-2 flex flex-col gap-1 transition-colors focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-500 ${
                  isSelected
                    ? 'bg-emerald-50/80 ring-2 ring-inset ring-emerald-500 z-10'
                    : inCurrentMonth
                    ? 'bg-white hover:bg-slate-50'
                    : 'bg-slate-50/50 hover:bg-slate-100/70'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span
                    className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${
                      isToday
                        ? 'bg-emerald-600 text-white'
                        : inCurrentMonth
                        ? 'text-slate-800'
                        : 'text-slate-400'
                    }`}
                  >
                    {toBengaliNumber(day)}
                  </span>
                  {items.length > 0 && (
                    <span className="hidden sm:inline-block text-[10px] font-bold text-slate-500">
                      {toBengaliNumber(items.length)}টি
                    </span>
                  )}
                </div>

                {/* Desktop / Tablet Event Chips */}
                {items.length > 0 && (
                  <div className="hidden sm:flex flex-col gap-1 w-full">
                    {items.slice(0, 2).map((item) => {
                      const tone = getToneClasses(item);
                      return (
                        <div
                          key={item.record.id}
                          className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md border truncate ${tone.chip}`}
                          title={`${item.cattle?.tagNumber ?? 'পশু'} — ${item.record.title}`}
                        >
                          {item.cattle?.tagNumber ?? 'পশু'}: {shortVaccineTitle(item.record.title)}
                        </div>
                      );
                    })}
                    {overflowCount > 0 && (
                      <span className="text-[10px] font-semibold text-slate-500 pl-1">
                        +{toBengaliNumber(overflowCount)}টি আরও
                      </span>
                    )}
                  </div>
                )}

                {/* Mobile Indicator Dots */}
                {items.length > 0 && (
                  <div className="flex sm:hidden flex-wrap items-center gap-1 mt-auto pt-1">
                    {items.slice(0, 4).map((item) => {
                      const tone = getToneClasses(item);
                      return (
                        <span
                          key={item.record.id}
                          className={`w-2 h-2 rounded-full ${tone.dot}`}
                        />
                      );
                    })}
                    {items.length > 4 && (
                      <span className="text-[9px] font-bold text-slate-500 leading-none">
                        +{toBengaliNumber(items.length - 4)}
                      </span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Day Agenda Panel */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-emerald-600 shrink-0" />
            <h4 className="text-sm font-bold text-slate-900">
              নির্বাচিত তারিখ: {formatFullDateBn(selectedDate)}
              {selectedDate === todayStr && (
                <span className="ml-2 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                  আজ
                </span>
              )}
            </h4>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {onBatchComplete && selectedDayCheckedCount > 0 && (
              <button
                type="button"
                disabled={batchCompleting}
                onClick={onBatchComplete}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                নির্বাচিত {toBengaliNumber(selectedDayCheckedCount)}টি সম্পন্ন
              </button>
            )}
            <span className="text-xs font-medium text-slate-500">
              {toBengaliNumber(selectedDayItems.length)}টি টিকা নির্ধারিত
            </span>
          </div>
        </div>

        {selectedDayItems.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 p-5 text-center text-xs text-slate-500">
            এই তারিখে কোনো টিকা বা কৃমিনাশকের নির্ধারিত ডোজ নেই। অন্য একটি তারিখ নির্বাচন করুন।
          </div>
        ) : (
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
            {selectedDayItems.map((item) => {
              const { record, cattle, daysRemaining, urgency } = item;
              const tone = getToneClasses(item);
              const smsSent = smsSentKeySet.has(`${record.id}__${record.nextDueDate ?? ''}`);
              const isRowChecked = selectedIdSet.has(record.id);

              return (
                <div
                  key={record.id}
                  className={`p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
                    isRowChecked ? 'bg-emerald-50/40' : 'bg-white'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    {onToggleSelect && (
                      <input
                        type="checkbox"
                        checked={isRowChecked}
                        onChange={() => onToggleSelect(record.id)}
                        aria-label={`${cattle?.tagNumber ?? 'পশু'} • ${record.title} নির্বাচন করুন`}
                        className="mt-1 w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 shrink-0 cursor-pointer"
                      />
                    )}
                    <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        {cattle?.tagNumber ?? 'পশু'}
                        {cattle?.name ? ` • ${cattle.name}` : ''}
                      </span>
                      {cattle?.breed && (
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                          {breedLabels[cattle.breed]}
                        </span>
                      )}
                      <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${tone.badge}`}>
                        {urgency === 'overdue' && daysRemaining !== null
                          ? `${Math.abs(daysRemaining)} দিন মেয়াদ উত্তীর্ণ`
                          : daysRemaining === 0
                          ? 'আজই নির্ধারিত'
                          : daysRemaining === 1
                          ? '২৪ ঘণ্টা বাকি (আগামীকাল)'
                          : daysRemaining !== null
                          ? `${daysRemaining} দিন বাকি`
                          : 'নির্ধারিত'}
                      </span>
                      {daysRemaining === 1 && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800">
                          <MessageSquareText className="w-3 h-3" />
                          {smsSent ? 'SMS পাঠানো হয়েছে' : 'SMS নির্ধারিত'}
                        </span>
                      )}
                    </div>

                    <p className="text-sm font-bold text-slate-900">{record.title}</p>
                    <p className="text-xs text-slate-600">
                      সর্বশেষ প্রদান: <strong>{record.date}</strong>
                      {record.vetName ? ` • চিকিৎসক: ${record.vetName}` : ''}
                    </p>
                    {record.notes && <p className="text-xs text-slate-500">{record.notes}</p>}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    <button
                      type="button"
                      disabled={!isPhoneValid || smsSendingId !== null}
                      onClick={() => onSendTestSms(record, cattle)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-sky-50 text-sky-700 border border-sky-200 text-xs font-semibold hover:bg-sky-100 disabled:opacity-50 transition-colors"
                    >
                      <MessageSquareText className="w-3.5 h-3.5" />
                      টেস্ট SMS
                    </button>
                    {cattle && (
                      <button
                        type="button"
                        onClick={() => onOpenCertificate(cattle.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold hover:bg-indigo-100 transition-colors"
                      >
                        <FileCheck2 className="w-3.5 h-3.5" />
                        টিকা সনদ
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onCompleteAndReschedule(record)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold hover:bg-emerald-100 transition-colors"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      সম্পন্ন ও রিশিডিউল
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteRecord(record.id)}
                      className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      title="শিডিউল মুছে ফেলুন"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
