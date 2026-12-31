'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Droplets,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  User,
  Wheat,
  X,
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import {
  createFarmTask,
  listFarmTasks,
  removeFarmTask,
  updateFarmTask,
  type FarmTask,
  type FarmTaskCategory,
  type FarmTaskTimeSlot,
} from '@/lib/firestore-service';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

function toBn(val: number | string): string {
  return String(val).replace(/\d/g, (ch) => BN_DIGITS[Number(ch)] ?? ch);
}

function getTodayStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatTodayBn(): string {
  try {
    return new Intl.DateTimeFormat('bn-BD', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date());
  } catch {
    return getTodayStr();
  }
}

function formatTimeHm(iso?: string): string {
  if (!iso || !iso.includes('T')) return '';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  const h = String(dt.getHours()).padStart(2, '0');
  const m = String(dt.getMinutes()).padStart(2, '0');
  return toBn(`${h}:${m}`);
}

function normalizeTitle(title: string): string {
  return title.trim().replace(/\s+/g, ' ').toLowerCase();
}

const CATEGORY_META: Record<
  FarmTaskCategory,
  {
    label: string;
    badgeClass: string;
    iconClass: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  feeding: {
    label: 'খাদ্য দেওয়া',
    badgeClass: 'bg-amber-100 text-amber-800',
    iconClass: 'text-amber-600',
    icon: Wheat,
  },
  cleaning: {
    label: 'পরিষ্কার-পরিচ্ছন্নতা',
    badgeClass: 'bg-teal-100 text-teal-800',
    iconClass: 'text-teal-600',
    icon: Sparkles,
  },
  milking: {
    label: 'দুধ দোহন',
    badgeClass: 'bg-sky-100 text-sky-800',
    iconClass: 'text-sky-600',
    icon: Droplets,
  },
  other: {
    label: 'অন্যান্য',
    badgeClass: 'bg-slate-100 text-slate-700',
    iconClass: 'text-slate-600',
    icon: ClipboardCheck,
  },
};

const TIME_SLOT_META: Record<FarmTaskTimeSlot, { label: string; rank: number }> = {
  morning: { label: 'সকাল', rank: 0 },
  afternoon: { label: 'দুপুর', rank: 1 },
  evening: { label: 'বিকাল/সন্ধ্যা', rank: 2 },
  anytime: { label: 'যেকোনো সময়', rank: 3 },
};

export function buildStarterTasks(ownerId: string): Omit<FarmTask, 'id'>[] {
  const today = getTodayStr();
  return [
    {
      ownerId,
      title: 'সকালের দুধ দোহন ও লিটার হিসাব এন্ট্রি',
      category: 'milking',
      timeSlot: 'morning',
      scheduledTime: '06:00',
      assignedTo: 'রাখাল',
      createdAt: today,
    },
    {
      ownerId,
      title: 'গোয়ালঘর পরিষ্কার, মল-মূত্র অপসারণ ও জীবাণুনাশক স্প্রে',
      category: 'cleaning',
      timeSlot: 'morning',
      scheduledTime: '07:00',
      assignedTo: 'রাখাল',
      createdAt: today,
    },
    {
      ownerId,
      title: 'সকালের দানাদার খাদ্য ও বিশুদ্ধ পানি দেওয়া',
      category: 'feeding',
      timeSlot: 'morning',
      scheduledTime: '07:30',
      assignedTo: 'রাখাল',
      createdAt: today,
    },
    {
      ownerId,
      title: 'দুপুরে কাঁচা ঘাস / সাইলেজ ও মিনারেল মিক্স দেওয়া',
      category: 'feeding',
      timeSlot: 'afternoon',
      scheduledTime: '13:00',
      createdAt: today,
    },
    {
      ownerId,
      title: 'পানির পাত্র ও ফিড ট্রাফ ধুয়ে পরিষ্কার করা',
      category: 'cleaning',
      timeSlot: 'afternoon',
      scheduledTime: '15:30',
      createdAt: today,
    },
    {
      ownerId,
      title: 'বিকালের দুধ দোহন ও মিল্ক ক্যান জীবাণুমুক্ত করা',
      category: 'milking',
      timeSlot: 'evening',
      scheduledTime: '17:30',
      assignedTo: 'রাখাল',
      createdAt: today,
    },
    {
      ownerId,
      title: 'রাতের খড়/দানাদার খাদ্য দেওয়া ও শেড নিরাপত্তা যাচাই',
      category: 'feeding',
      timeSlot: 'evening',
      scheduledTime: '19:00',
      createdAt: today,
    },
  ];
}

const LOCAL_STARTER_TASKS: FarmTask[] = buildStarterTasks('local').map((t, idx) => ({
  ...t,
  id: `task_demo_${idx + 1}`,
  // Pre-check the first two morning chores in offline preview for clarity
  ...(idx < 2 ? { lastCompletedDate: getTodayStr(), completedAt: new Date().toISOString() } : {}),
}));

function sortTasks(list: FarmTask[], todayStr: string): FarmTask[] {
  return [...list].sort((a, b) => {
    const aDone = a.lastCompletedDate === todayStr ? 1 : 0;
    const bDone = b.lastCompletedDate === todayStr ? 1 : 0;
    if (aDone !== bDone) return aDone - bDone;

    const slotDiff = TIME_SLOT_META[a.timeSlot].rank - TIME_SLOT_META[b.timeSlot].rank;
    if (slotDiff !== 0) return slotDiff;

    const timeA = a.scheduledTime || '99:99';
    const timeB = b.scheduledTime || '99:99';
    if (timeA !== timeB) return timeA.localeCompare(timeB);

    return a.title.localeCompare(b.title);
  });
}

function getFriendlyError(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message.trim()) {
    if (err.message.includes('permission') || err.message.includes('PERMISSION_DENIED')) {
      return 'ডাটাবেসে কাজের তথ্য সংরক্ষণের অনুমতি নেই। অনুগ্রহ করে পুনরায় লগইন করুন।';
    }
    return err.message;
  }
  return fallback;
}

export function DailyFarmTasks() {
  const { user } = useAuth();
  const ownerId = user?.uid ?? null;
  const todayStr = getTodayStr();

  const [tasks, setTasks] = useState<FarmTask[]>([]);
  const tasksRef = useRef<FarmTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyIds, setBusyIds] = useState<Set<string>>(() => new Set());
  const busyRef = useRef<Set<string>>(new Set());

  const [activeCategory, setActiveCategory] = useState<FarmTaskCategory | 'all'>('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<FarmTaskCategory>('feeding');
  const [timeSlot, setTimeSlot] = useState<FarmTaskTimeSlot>('morning');
  const [scheduledTime, setScheduledTime] = useState('07:00');
  const [assignedTo, setAssignedTo] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);

  const noticeTimerRef = useRef<number | null>(null);

  const commitTasks = useCallback((next: FarmTask[]) => {
    tasksRef.current = next;
    setTasks(next);
  }, []);

  const setTaskBusy = useCallback((id: string, busy: boolean) => {
    const next = new Set(busyRef.current);
    if (busy) next.add(id);
    else next.delete(id);
    busyRef.current = next;
    setBusyIds(next);
  }, []);

  function flashNotice(message: string) {
    setNotice(message);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => setNotice(''), 3500);
  }

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    listFarmTasks(ownerId, ownerId ? [] : LOCAL_STARTER_TASKS)
      .then((loaded) => {
        if (!active) return;
        commitTasks(loaded);
      })
      .catch((err) => {
        if (!active) return;
        setError(getFriendlyError(err, 'দৈনিক কাজের তালিকা লোড করতে সমস্যা হয়েছে।'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [ownerId, commitTasks]);

  const sortedTasks = useMemo(() => sortTasks(tasks, todayStr), [tasks, todayStr]);

  const filteredTasks = useMemo(() => {
    if (activeCategory === 'all') return sortedTasks;
    return sortedTasks.filter((t) => t.category === activeCategory);
  }, [sortedTasks, activeCategory]);

  const totalCount = tasks.length;
  const completedCount = useMemo(
    () => tasks.filter((t) => t.lastCompletedDate === todayStr).length,
    [tasks, todayStr]
  );
  const progressPct = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);

  const categoryStats = useMemo(() => {
    const stats: Record<FarmTaskCategory, { total: number; done: number }> = {
      feeding: { total: 0, done: 0 },
      cleaning: { total: 0, done: 0 },
      milking: { total: 0, done: 0 },
      other: { total: 0, done: 0 },
    };
    for (const task of tasks) {
      stats[task.category].total += 1;
      if (task.lastCompletedDate === todayStr) {
        stats[task.category].done += 1;
      }
    }
    return stats;
  }, [tasks, todayStr]);

  async function handleToggleTask(task: FarmTask) {
    if (busyRef.current.has(task.id)) return;
    const isDoneToday = task.lastCompletedDate === todayStr;
    const updates = isDoneToday
      ? { lastCompletedDate: '', completedAt: '' }
      : { lastCompletedDate: todayStr, completedAt: new Date().toISOString() };

    setError('');
    setTaskBusy(task.id, true);
    try {
      const next = await updateFarmTask(ownerId, task.id, updates, tasksRef.current);
      commitTasks(next);
    } catch (err) {
      setError(getFriendlyError(err, 'কাজের অবস্থা পরিবর্তন করতে সমস্যা হয়েছে।'));
    } finally {
      setTaskBusy(task.id, false);
    }
  }

  async function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError('কাজের নাম লিখুন।');
      return;
    }

    const duplicate = tasksRef.current.some(
      (t) =>
        t.timeSlot === timeSlot &&
        t.category === category &&
        normalizeTitle(t.title) === normalizeTitle(trimmed)
    );
    if (duplicate) {
      setError('একই সময় ও ক্যাটাগরিতে এই কাজটি ইতিমধ্যেই তালিকায় রয়েছে।');
      return;
    }

    setError('');
    setSaving(true);
    try {
      const created = await createFarmTask(
        ownerId,
        {
          ownerId: ownerId ?? 'local',
          title: trimmed,
          category,
          timeSlot,
          ...(scheduledTime.trim() ? { scheduledTime: scheduledTime.trim() } : {}),
          ...(assignedTo.trim() ? { assignedTo: assignedTo.trim() } : {}),
          ...(notes.trim() ? { notes: notes.trim() } : {}),
          createdAt: todayStr,
        },
        tasksRef.current
      );
      commitTasks([...tasksRef.current, created]);
      setTitle('');
      setAssignedTo('');
      setNotes('');
      setShowAddForm(false);
      flashNotice(`"${trimmed}" দৈনিক তালিকায় যুক্ত হয়েছে।`);
    } catch (err) {
      setError(getFriendlyError(err, 'নতুন কাজ সংরক্ষণ করতে সমস্যা হয়েছে।'));
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteTask(task: FarmTask) {
    if (busyRef.current.has(task.id)) return;
    setError('');
    setTaskBusy(task.id, true);
    try {
      await removeFarmTask(ownerId, task.id, tasksRef.current);
      commitTasks(tasksRef.current.filter((t) => t.id !== task.id));
      setConfirmDeleteId(null);
      flashNotice(`"${task.title}" মুছে ফেলা হয়েছে।`);
    } catch (err) {
      setError(getFriendlyError(err, 'কাজটি মুছে ফেলতে সমস্যা হয়েছে।'));
    } finally {
      setTaskBusy(task.id, false);
    }
  }

  async function handleResetToday() {
    const completedToday = tasksRef.current.filter((t) => t.lastCompletedDate === todayStr);
    if (completedToday.length === 0) {
      setConfirmReset(false);
      return;
    }

    setError('');
    setResetting(true);
    try {
      for (const task of completedToday) {
        const next = await updateFarmTask(
          ownerId,
          task.id,
          { lastCompletedDate: '', completedAt: '' },
          tasksRef.current
        );
        commitTasks(next);
      }
      setConfirmReset(false);
      flashNotice('আজকের সব কাজের টিক রিসেট করা হয়েছে।');
    } catch (err) {
      setError(getFriendlyError(err, 'রিসেট করতে সমস্যা হয়েছে।'));
    } finally {
      setResetting(false);
    }
  }

  async function handleLoadStarterTasks() {
    setError('');
    setSeeding(true);
    try {
      const existingKeys = new Set(
        tasksRef.current.map((t) => `${t.category}::${t.timeSlot}::${normalizeTitle(t.title)}`)
      );
      const drafts = buildStarterTasks(ownerId ?? 'local').filter(
        (d) => !existingKeys.has(`${d.category}::${d.timeSlot}::${normalizeTitle(d.title)}`)
      );
      let added = 0;
      for (const draft of drafts) {
        const created = await createFarmTask(ownerId, draft, tasksRef.current);
        commitTasks([...tasksRef.current, created]);
        added += 1;
      }
      if (added > 0) {
        flashNotice(`${toBn(added)}টি নমুনা দৈনিক কাজ যুক্ত হয়েছে।`);
      }
    } catch (err) {
      setError(getFriendlyError(err, 'নমুনা কাজের তালিকা লোড করতে সমস্যা হয়েছে।'));
    } finally {
      setSeeding(false);
    }
  }

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <ClipboardCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              দৈনিক খামার কাজের চেকলিস্ট (Daily Chores)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {formatTodayBn()} • খাদ্য, পরিষ্কার-পরিচ্ছন্নতা ও দুধ দোহনের প্রতিদিনের রুটিন
              {ownerId ? ' (Firestore-এ সেভ হচ্ছে)' : ' (লোকাল সেভ মোড)'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {completedCount > 0 &&
            (confirmReset ? (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-xs">
                <span className="font-medium text-amber-900">সব রিসেট করবেন?</span>
                <button
                  type="button"
                  disabled={resetting}
                  onClick={() => void handleResetToday()}
                  className="px-2 py-0.5 rounded-md bg-amber-600 text-white font-semibold hover:bg-amber-700 disabled:opacity-50 cursor-pointer"
                >
                  {resetting ? 'হচ্ছে...' : 'হ্যাঁ'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2 py-0.5 rounded-md bg-white border border-slate-300 text-slate-700 font-semibold hover:bg-slate-100 cursor-pointer"
                >
                  না
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                রিসেট
              </button>
            ))}

          <button
            type="button"
            onClick={() => {
              setError('');
              setShowAddForm((prev) => !prev);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {showAddForm ? 'ফর্ম বন্ধ করুন' : 'নতুন কাজ যোগ'}
          </button>
        </div>
      </div>

      {/* Progress Strip */}
      {!loading && totalCount > 0 && (
        <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-bold text-slate-800">
              আজকের অগ্রগতি: {toBn(completedCount)} / {toBn(totalCount)}টি কাজ সম্পন্ন
            </span>
            <span
              className={`font-extrabold ${
                progressPct === 100 ? 'text-emerald-700' : 'text-slate-700'
              }`}
            >
              {toBn(progressPct)}%
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-slate-200/80 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          {progressPct === 100 && (
            <p className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              দারুণ! আজকের সব খামার কাজ সফলভাবে সম্পন্ন হয়েছে।
            </p>
          )}
        </div>
      )}

      {/* Error & Notice Banners */}
      {error && (
        <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800 flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
            {error}
          </span>
          <button
            type="button"
            onClick={() => setError('')}
            aria-label="বন্ধ করুন"
            className="p-0.5 rounded hover:bg-rose-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {notice && (
        <div className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {notice}
        </div>
      )}

      {/* Add New Task Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddTask}
          className="rounded-xl bg-slate-50 border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
        >
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block text-xs font-medium text-slate-600 mb-1">কাজের বিবরণ *</label>
            <input
              type="text"
              required
              maxLength={140}
              placeholder="যেমন: বাছুরকে হালকা গরম পানি ও দুধ খাওয়ানো"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">ক্যাটাগরি</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as FarmTaskCategory)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
            >
              {(Object.keys(CATEGORY_META) as FarmTaskCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_META[cat].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">সময়কাল</label>
            <select
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value as FarmTaskTimeSlot)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
            >
              {(Object.keys(TIME_SLOT_META) as FarmTaskTimeSlot[]).map((slot) => (
                <option key={slot} value={slot}>
                  {TIME_SLOT_META[slot].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">নির্ধারিত সময়</label>
            <input
              type="time"
              value={scheduledTime}
              onChange={(e) => setScheduledTime(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
            />
          </div>

          <div className="sm:col-span-1 lg:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              দায়িত্বপ্রাপ্ত ব্যক্তি (ঐচ্ছিক)
            </label>
            <input
              type="text"
              maxLength={80}
              placeholder="যেমন: করিম / রাখাল"
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
            />
          </div>

          <div className="sm:col-span-1 lg:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">নোট (ঐচ্ছিক)</label>
            <input
              type="text"
              maxLength={240}
              placeholder="অতিরিক্ত নির্দেশনা থাকলে লিখুন"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="sm:col-span-2 lg:col-span-2 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {saving ? 'সেভ হচ্ছে...' : 'তালিকায় যোগ করুন'}
          </button>
        </form>
      )}

      {/* Category Filter Tabs */}
      {!loading && totalCount > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
              activeCategory === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            সব ({toBn(completedCount)}/{toBn(totalCount)})
          </button>
          {(['feeding', 'cleaning', 'milking', 'other'] as FarmTaskCategory[]).map((cat) => {
            const stat = categoryStats[cat];
            if (cat === 'other' && stat.total === 0) return null;
            const meta = CATEGORY_META[cat];
            const Icon = meta.icon;
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-white' : meta.iconClass}`} />
                {meta.label} ({toBn(stat.done)}/{toBn(stat.total)})
              </button>
            );
          })}
        </div>
      )}

      {/* Task List */}
      {loading ? (
        <p className="text-xs text-slate-500">দৈনিক কাজের তালিকা লোড হচ্ছে...</p>
      ) : totalCount === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-700">
            এখনো কোনো দৈনিক খামার কাজ যুক্ত করা হয়নি।
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(true)}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer"
            >
              প্রথম কাজ যোগ করুন
            </button>
            <button
              type="button"
              disabled={seeding}
              onClick={() => void handleLoadStarterTasks()}
              className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
            >
              {seeding ? 'লোড হচ্ছে...' : 'নমুনা দৈনিক তালিকা লোড করুন'}
            </button>
          </div>
        </div>
      ) : filteredTasks.length === 0 ? (
        <p className="text-xs text-slate-500 py-4 text-center">
          এই ক্যাটাগরিতে এখনো কোনো কাজ নেই।
        </p>
      ) : (
        <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
          {filteredTasks.map((task) => {
            const done = task.lastCompletedDate === todayStr;
            const busy = busyIds.has(task.id);
            const meta = CATEGORY_META[task.category];
            const Icon = meta.icon;
            const doneTime = done ? formatTimeHm(task.completedAt) : '';

            return (
              <div
                key={task.id}
                className={`p-3.5 sm:px-4 flex items-start sm:items-center justify-between gap-3 transition-colors ${
                  done ? 'bg-emerald-50/40' : 'bg-white hover:bg-slate-50/70'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleToggleTask(task)}
                    aria-label={done ? `"${task.title}" অসম্পন্ন হিসেবে চিহ্নিত করুন` : `"${task.title}" সম্পন্ন হিসেবে চিহ্নিত করুন`}
                    aria-pressed={done}
                    className={`mt-0.5 w-6 h-6 rounded-lg border-2 flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:opacity-50 ${
                      done
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'bg-white border-slate-300 hover:border-emerald-500 text-transparent'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </button>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${meta.badgeClass}`}
                      >
                        <Icon className="w-3 h-3" />
                        {meta.label}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                        <Clock className="w-2.5 h-2.5" />
                        {TIME_SLOT_META[task.timeSlot].label}
                        {task.scheduledTime ? ` • ${toBn(task.scheduledTime)}` : ''}
                      </span>
                      {task.assignedTo && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-600">
                          <User className="w-2.5 h-2.5" />
                          {task.assignedTo}
                        </span>
                      )}
                      {done && doneTime && (
                        <span className="text-[10px] font-semibold text-emerald-700">
                          • সম্পন্ন {doneTime}
                        </span>
                      )}
                    </div>

                    <p
                      className={`text-sm font-semibold leading-snug ${
                        done ? 'text-slate-400 line-through' : 'text-slate-900'
                      }`}
                    >
                      {task.title}
                    </p>

                    {task.notes && (
                      <p className="text-[11px] text-slate-500">{task.notes}</p>
                    )}
                  </div>
                </div>

                <div className="shrink-0">
                  {confirmDeleteId === task.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleDeleteTask(task)}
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
                      onClick={() => setConfirmDeleteId(task.id)}
                      title="মুছে ফেলুন"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-40 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
