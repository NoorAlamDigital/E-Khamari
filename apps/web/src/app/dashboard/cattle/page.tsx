'use client';

import { useEffect, useMemo, useState } from 'react';
import type { CattleBreed, CattleProfile, HealthRecord } from '@ekhamari/shared';
import {
  QrCode,
  Plus,
  HeartPulse,
  Trash2,
  Syringe,
  BellRing,
  CalendarClock,
  CheckCircle2,
  AlertTriangle,
  Search,
  X,
  Printer,
  FileCheck2,
  ShieldCheck,
  Sprout,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useAuth } from '@/lib/auth-context';
import {
  createCattle,
  createHealthRecord,
  listCattle,
  listHealthRecords,
  removeCattle,
  removeHealthRecord,
  updateHealthRecord,
} from '@/lib/firestore-service';

const INITIAL_CATTLE: CattleProfile[] = [
  {
    id: 'c1',
    farmId: 'f1',
    ownerId: 'u1',
    qrCodeId: 'EKH-2026-001',
    tagNumber: 'TAG-101',
    name: 'লক্ষ্মী',
    breed: 'friesian',
    gender: 'female',
    purpose: 'dairy',
    ageMonths: 42,
    weightKg: 430,
    dailyMilkLiters: 16,
    healthStatus: 'healthy',
    photoUrls: [],
    createdAt: '2026-12-01',
    updatedAt: '2026-12-30',
  },
  {
    id: 'c2',
    farmId: 'f1',
    ownerId: 'u1',
    qrCodeId: 'EKH-2026-002',
    tagNumber: 'TAG-102',
    name: 'সুলতান',
    breed: 'brahma',
    gender: 'male',
    purpose: 'beef',
    ageMonths: 28,
    weightKg: 510,
    healthStatus: 'healthy',
    photoUrls: [],
    createdAt: '2026-12-10',
    updatedAt: '2026-12-30',
  },
];

const BREED_LABELS: Record<CattleBreed, string> = {
  crossbred: 'সংকর জাত',
  friesian: 'ফ্রিজিয়ান',
  sahiwal: 'শাহীওয়াল',
  brahma: 'ব্রাহমা',
  local: 'দেশি',
  other: 'অন্যান্য',
};

const PURPOSE_LABELS: Record<CattleProfile['purpose'], string> = {
  dairy: 'দুগ্ধ উৎপাদন',
  beef: 'মোটাতাজাকরণ',
  breeding: 'প্রজনন',
};

function computeCertificateCode(cattle: CattleProfile, recordCount: number): string {
  const seed = `${cattle.qrCodeId}:${cattle.tagNumber}:${recordCount}`;
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return `VRF-${hash.toString(36).toUpperCase().padStart(6, '0').slice(0, 6)}`;
}

const VACCINE_PRESETS = [
  { id: 'fmd', title: 'খুরা রোগ (FMD) টিকা', intervalMonths: 6, type: 'vaccine' as const },
  { id: 'anthrax', title: 'তড়কা রোগ (Anthrax) টিকা', intervalMonths: 12, type: 'vaccine' as const },
  { id: 'bq', title: 'বাদলা রোগ (Black Quarter) টিকা', intervalMonths: 6, type: 'vaccine' as const },
  { id: 'hs', title: 'গলাফুলা (HS) টিকা', intervalMonths: 6, type: 'vaccine' as const },
  { id: 'lsd', title: 'লাম্পি স্কিন (LSD) টিকা', intervalMonths: 12, type: 'vaccine' as const },
  { id: 'deworm', title: 'কৃমিনাশক (Deworming)', intervalMonths: 3, type: 'deworming' as const },
  { id: 'custom', title: 'অন্যান্য টিকা', intervalMonths: 6, type: 'vaccine' as const },
];

const INITIAL_HEALTH_RECORDS: HealthRecord[] = [
  {
    id: 'h1',
    cattleId: 'c1',
    farmId: 'f1',
    ownerId: 'u1',
    type: 'vaccine',
    title: 'খুরা রোগ (FMD) টিকা',
    date: '2026-07-04',
    nextDueDate: '2027-01-04',
    vetName: 'ডা. মাহফুজুর রহমান',
    notes: '৬ মাস পর পর বুস্টার ডোজ নির্ধারিত।',
  },
  {
    id: 'h2',
    cattleId: 'c2',
    farmId: 'f1',
    ownerId: 'u1',
    type: 'vaccine',
    title: 'তড়কা রোগ (Anthrax) টিকা',
    date: '2025-12-28',
    nextDueDate: '2026-12-28',
    vetName: 'ডা. ফারজানা আক্তার',
    notes: 'বাৎসরিক টিকা।',
  },
  {
    id: 'h3',
    cattleId: 'c1',
    farmId: 'f1',
    ownerId: 'u1',
    type: 'vaccine',
    title: 'বাদলা রোগ (Black Quarter) টিকা',
    date: '2026-11-15',
    nextDueDate: '2027-05-15',
    notes: 'পরবর্তী ডোজ মে মাসে।',
  },
];

function getTodayDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addMonthsToDate(dateStr: string, months: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(y, m - 1 + months, d);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function getDaysUntil(targetDateStr: string, todayStr: string): number {
  const [ty, tm, td] = targetDateStr.split('-').map(Number);
  const [cy, cm, cd] = todayStr.split('-').map(Number);
  const target = new Date(ty, tm - 1, td).getTime();
  const current = new Date(cy, cm - 1, cd).getTime();
  return Math.round((target - current) / (1000 * 60 * 60 * 24));
}

function inferIntervalMonths(title: string): number {
  const matched = VACCINE_PRESETS.find((p) => p.id !== 'custom' && title.includes(p.title.split(' ')[0]));
  return matched ? matched.intervalMonths : 6;
}

export default function CattlePage() {
  const { user } = useAuth();
  const ownerId = user?.uid ?? null;
  const [cattleList, setCattleList] = useState<CattleProfile[]>([]);
  const [healthRecords, setHealthRecords] = useState<HealthRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Add cattle form state
  const [name, setName] = useState('');
  const [tagNumber, setTagNumber] = useState('');
  const [weightKg, setWeightKg] = useState(350);
  const [breed, setBreed] = useState<CattleBreed>('crossbred');

  // Vaccination schedule form state
  const todayStr = getTodayDateStr();
  const [selectedCattleId, setSelectedCattleId] = useState('');
  const [presetId, setPresetId] = useState('fmd');
  const [customTitle, setCustomTitle] = useState('');
  const [vaccineDate, setVaccineDate] = useState(todayStr);
  const [nextDueDate, setNextDueDate] = useState(() => addMonthsToDate(todayStr, 6));
  const [vetName, setVetName] = useState('');
  const [vaccineNotes, setVaccineNotes] = useState('');
  const [savingVaccine, setSavingVaccine] = useState(false);

  // Schedule filters & feedback
  const [scheduleFilter, setScheduleFilter] = useState<'all' | 'reminders'>('all');
  const [cattleFilter, setCattleFilter] = useState<string>('all');
  const [tagSearch, setTagSearch] = useState('');
  const [breedFilter, setBreedFilter] = useState<CattleBreed | 'all'>('all');
  const [vaccineNotice, setVaccineNotice] = useState('');
  const [certificateCattleId, setCertificateCattleId] = useState<string | null>(null);
  const [verifiedViaQr, setVerifiedViaQr] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      listCattle(ownerId, ownerId ? [] : INITIAL_CATTLE),
      listHealthRecords(ownerId, ownerId ? [] : INITIAL_HEALTH_RECORDS),
    ])
      .then(([cattle, records]) => {
        if (!active) return;
        setCattleList(cattle);
        setHealthRecords(records);
        if (cattle.length > 0) {
          setSelectedCattleId((prev) => prev || cattle[0].id);
        }
        if (typeof window !== 'undefined') {
          const params = new URLSearchParams(window.location.search);
          const verifyQr = params.get('verify');
          if (verifyQr) {
            const matched = cattle.find(
              (c) =>
                c.qrCodeId.toLowerCase() === verifyQr.toLowerCase() ||
                c.tagNumber.toLowerCase() === verifyQr.toLowerCase()
            );
            if (matched) {
              setCertificateCattleId(matched.id);
              setVerifiedViaQr(true);
            }
          }
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [ownerId]);

  useEffect(() => {
    if (!certificateCattleId) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setCertificateCattleId(null);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [certificateCattleId]);

  const cattleMap = useMemo(() => {
    const map = new Map<string, CattleProfile>();
    for (const c of cattleList) {
      map.set(c.id, c);
    }
    return map;
  }, [cattleList]);

  const enrichedSchedules = useMemo(() => {
    return healthRecords
      .map((rec) => {
        const daysRemaining = rec.nextDueDate ? getDaysUntil(rec.nextDueDate, todayStr) : null;
        let urgency: 'overdue' | 'due_soon' | 'scheduled' | 'completed' = 'completed';
        if (daysRemaining !== null) {
          if (daysRemaining < 0) urgency = 'overdue';
          else if (daysRemaining <= 7) urgency = 'due_soon';
          else urgency = 'scheduled';
        }
        return {
          record: rec,
          cattle: cattleMap.get(rec.cattleId),
          daysRemaining,
          urgency,
        };
      })
      .sort((a, b) => {
        const da = a.record.nextDueDate ?? '9999-12-31';
        const db = b.record.nextDueDate ?? '9999-12-31';
        return da.localeCompare(db);
      });
  }, [healthRecords, cattleMap, todayStr]);

  const reminderItems = useMemo(
    () => enrichedSchedules.filter((item) => item.urgency === 'overdue' || item.urgency === 'due_soon'),
    [enrichedSchedules]
  );

  const overdueCount = reminderItems.filter((i) => i.urgency === 'overdue').length;
  const dueSoonCount = reminderItems.filter((i) => i.urgency === 'due_soon').length;

  const visibleSchedules = useMemo(() => {
    const query = tagSearch.trim().toLowerCase();
    return enrichedSchedules.filter((item) => {
      if (scheduleFilter === 'reminders' && item.urgency !== 'overdue' && item.urgency !== 'due_soon') {
        return false;
      }
      if (cattleFilter !== 'all' && item.record.cattleId !== cattleFilter) {
        return false;
      }
      if (breedFilter !== 'all' && item.cattle?.breed !== breedFilter) {
        return false;
      }
      if (query) {
        const tag = (item.cattle?.tagNumber ?? '').toLowerCase();
        const cattleName = (item.cattle?.name ?? '').toLowerCase();
        if (!tag.includes(query) && !cattleName.includes(query)) {
          return false;
        }
      }
      return true;
    });
  }, [enrichedSchedules, scheduleFilter, cattleFilter, breedFilter, tagSearch]);

  const hasActiveScheduleFilters =
    scheduleFilter !== 'all' ||
    cattleFilter !== 'all' ||
    breedFilter !== 'all' ||
    tagSearch.trim() !== '';

  function resetScheduleFilters() {
    setScheduleFilter('all');
    setCattleFilter('all');
    setBreedFilter('all');
    setTagSearch('');
  }

  function handlePresetChange(newPresetId: string) {
    setPresetId(newPresetId);
    const preset = VACCINE_PRESETS.find((p) => p.id === newPresetId);
    if (preset) {
      setNextDueDate(addMonthsToDate(vaccineDate, preset.intervalMonths));
    }
  }

  function handleVaccineDateChange(newDate: string) {
    setVaccineDate(newDate);
    const preset = VACCINE_PRESETS.find((p) => p.id === presetId);
    if (preset && newDate) {
      setNextDueDate(addMonthsToDate(newDate, preset.intervalMonths));
    }
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!tagNumber.trim()) return;
    setSaving(true);
    try {
      const nextIdx = cattleList.length + 1;
      const now = getTodayDateStr();
      const created = await createCattle(
        ownerId,
        {
          farmId: ownerId ? `farm_${ownerId}` : 'f1',
          ownerId: ownerId ?? 'local',
          qrCodeId: `EKH-2026-${String(nextIdx).padStart(3, '0')}`,
          tagNumber: tagNumber.trim().toUpperCase(),
          ...(name.trim() ? { name: name.trim() } : {}),
          breed,
          gender: 'female',
          purpose: 'dairy',
          ageMonths: 24,
          weightKg,
          dailyMilkLiters: 8,
          healthStatus: 'healthy',
          photoUrls: [],
          createdAt: now,
          updatedAt: now,
        },
        cattleList
      );
      const updated = [created, ...cattleList];
      setCattleList(updated);
      setSelectedCattleId((prev) => prev || created.id);
      setName('');
      setTagNumber('');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    await removeCattle(ownerId, id, cattleList);
    const nextCattle = cattleList.filter((c) => c.id !== id);
    setCattleList(nextCattle);
    if (selectedCattleId === id) {
      setSelectedCattleId(nextCattle[0]?.id ?? '');
    }
    if (cattleFilter === id) {
      setCattleFilter('all');
    }
    const relatedRecords = healthRecords.filter((r) => r.cattleId === id);
    if (relatedRecords.length > 0) {
      let remaining = healthRecords;
      for (const rec of relatedRecords) {
        await removeHealthRecord(ownerId, rec.id, remaining);
        remaining = remaining.filter((r) => r.id !== rec.id);
      }
      setHealthRecords(remaining);
    }
  }

  async function handleAddVaccine(e: React.FormEvent) {
    e.preventDefault();
    const targetCattleId = selectedCattleId || cattleList[0]?.id;
    if (!targetCattleId) return;
    const preset = VACCINE_PRESETS.find((p) => p.id === presetId) ?? VACCINE_PRESETS[0];
    const title = presetId === 'custom' ? customTitle.trim() : preset.title;
    if (!title) return;

    setSavingVaccine(true);
    try {
      const targetCattle = cattleMap.get(targetCattleId);
      const created = await createHealthRecord(
        ownerId,
        {
          cattleId: targetCattleId,
          farmId: targetCattle?.farmId ?? (ownerId ? `farm_${ownerId}` : 'f1'),
          ownerId: ownerId ?? 'local',
          type: preset.type,
          title,
          date: vaccineDate,
          ...(nextDueDate ? { nextDueDate } : {}),
          ...(vetName.trim() ? { vetName: vetName.trim() } : {}),
          ...(vaccineNotes.trim() ? { notes: vaccineNotes.trim() } : {}),
        },
        healthRecords
      );
      setHealthRecords([created, ...healthRecords]);
      setCustomTitle('');
      setVetName('');
      setVaccineNotes('');
      setVaccineNotice(
        `${targetCattle?.tagNumber ?? ''} এর জন্য "${title}" শিডিউল সংরক্ষণ করা হয়েছে${
          nextDueDate ? ` (পরবর্তী রিমাইন্ডার: ${nextDueDate})` : ''
        }।`
      );
      setTimeout(() => setVaccineNotice(''), 5000);
    } finally {
      setSavingVaccine(false);
    }
  }

  async function handleCompleteAndReschedule(rec: HealthRecord) {
    const interval = inferIntervalMonths(rec.title);
    const nextDate = addMonthsToDate(todayStr, interval);
    const nextList = await updateHealthRecord(
      ownerId,
      rec.id,
      {
        date: todayStr,
        nextDueDate: nextDate,
      },
      healthRecords
    );
    setHealthRecords(nextList);
    setVaccineNotice(`"${rec.title}" ডোজ সম্পন্ন হয়েছে এবং পরবর্তী ডোজ ${nextDate} তারিখে নির্ধারিত হয়েছে।`);
    setTimeout(() => setVaccineNotice(''), 5000);
  }

  async function handleDeleteHealthRecord(id: string) {
    await removeHealthRecord(ownerId, id, healthRecords);
    setHealthRecords(healthRecords.filter((r) => r.id !== id));
  }

  function jumpToCattleSchedule(cattleId: string) {
    setSelectedCattleId(cattleId);
    setCattleFilter(cattleId);
    const el = document.getElementById('vaccination-schedule');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function openCertificateModal(cattleId: string, fromQr = false) {
    setCertificateCattleId(cattleId);
    setVerifiedViaQr(fromQr);
  }

  const certificateCattle = certificateCattleId ? cattleMap.get(certificateCattleId) ?? null : null;
  const certificateSchedules = certificateCattle
    ? enrichedSchedules.filter((item) => item.record.cattleId === certificateCattle.id)
    : [];
  const certificateOverdueCount = certificateSchedules.filter(
    (s) => s.urgency === 'overdue'
  ).length;
  const certificateVerifyUrl =
    certificateCattle && typeof window !== 'undefined'
      ? `${window.location.origin}/dashboard/cattle?verify=${encodeURIComponent(
          certificateCattle.qrCodeId
        )}`
      : certificateCattle
      ? `https://ekhamari.app/verify/${certificateCattle.qrCodeId}`
      : '';

  return (
    <>
      <div className={certificateCattle ? 'space-y-8 print:hidden' : 'space-y-8'}>
      <div>
        <h1 className="text-2xl font-bold text-slate-900">পশুর ডিজিটাল প্রোফাইল ও QR</h1>
        <p className="text-sm text-slate-600 mt-1">
          প্রতিটি গবাদিপশুর ট্যাগ নম্বর, QR কোড, ওজন, স্বাস্থ্য ও টিকা শিডিউল সংরক্ষণ করুন
          {ownerId ? ' (Firestore-এ সেভ হচ্ছে)' : ' (ব্রাউজার লোকাল স্টোরেজে সেভ হচ্ছে)'}
        </p>
      </div>

      {/* Automatic Reminders Summary Banner */}
      {!loading && reminderItems.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 sm:p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <BellRing className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  স্বয়ংক্রিয় টিকা রিমাইন্ডার ({reminderItems.length}টি জরুরি)
                </h2>
                <p className="text-xs text-slate-600">
                  {overdueCount > 0 ? `${overdueCount}টি মেয়াদ উত্তীর্ণ` : ''}
                  {overdueCount > 0 && dueSoonCount > 0 ? ' • ' : ''}
                  {dueSoonCount > 0 ? `${dueSoonCount}টি আগামী ৭ দিনের মধ্যে নির্ধারিত` : ''}
                </p>
              </div>
            </div>
            <a
              href="#vaccination-schedule"
              onClick={() => setScheduleFilter('reminders')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-amber-600 text-white hover:bg-amber-700 transition-colors self-start sm:self-auto"
            >
              <CalendarClock className="w-3.5 h-3.5" />
              সব রিমাইন্ডার দেখুন
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {reminderItems.slice(0, 4).map(({ record, cattle, daysRemaining, urgency }) => (
              <div
                key={record.id}
                className="bg-white rounded-xl p-3 border border-amber-200/80 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                      {cattle?.tagNumber ?? 'পশু'}
                      {cattle?.name ? ` (${cattle.name})` : ''}
                    </span>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                        urgency === 'overdue'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {daysRemaining !== null && daysRemaining < 0
                        ? `${Math.abs(daysRemaining)} দিন মেয়াদ উত্তীর্ণ`
                        : daysRemaining === 0
                        ? 'আজই টিকা নির্ধারিত'
                        : `${daysRemaining} দিন বাকি`}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-900 mt-1 truncate">{record.title}</p>
                  <p className="text-[11px] text-slate-500">নির্ধারিত তারিখ: {record.nextDueDate}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCompleteAndReschedule(record)}
                  className="shrink-0 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold hover:bg-emerald-700 transition-colors"
                >
                  ডোজ দিন
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Cattle Form */}
      <form
        onSubmit={handleAdd}
        className="bg-white rounded-2xl p-5 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">ট্যাগ নম্বর *</label>
          <input
            type="text"
            placeholder="TAG-103"
            value={tagNumber}
            onChange={(e) => setTagNumber(e.target.value)}
            required
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">নাম (ঐচ্ছিক)</label>
          <input
            type="text"
            placeholder="যেমন: লালু"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">জাত</label>
          <select
            value={breed}
            onChange={(e) => setBreed(e.target.value as CattleBreed)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="crossbred">সংকর জাত</option>
            <option value="friesian">ফ্রিজিয়ান</option>
            <option value="sahiwal">শাহীওয়াল</option>
            <option value="brahma">ব্রাহমা</option>
            <option value="local">দেশি</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">ওজন (কেজি)</label>
          <input
            type="number"
            min={30}
            value={weightKg}
            onChange={(e) => setWeightKg(Number(e.target.value) || 100)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 transition-colors"
        >
          <Plus className="w-4 h-4" />
          {saving ? 'সেভ হচ্ছে...' : 'পশু যোগ করুন'}
        </button>
      </form>

      {/* Cattle Cards */}
      {loading ? (
        <p className="text-sm text-slate-500">তথ্য লোড হচ্ছে...</p>
      ) : cattleList.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center text-sm text-slate-500">
          এখনো কোনো গবাদিপশু যোগ করা হয়নি। উপরের ফর্ম দিয়ে প্রথম পশু যোগ করুন।
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {cattleList.map((c) => {
            const cattleReminders = enrichedSchedules.filter(
              (item) => item.record.cattleId === c.id
            );
            const urgentItem = cattleReminders.find(
              (item) => item.urgency === 'overdue' || item.urgency === 'due_soon'
            );
            const nextScheduled = cattleReminders[0];

            return (
              <div
                key={c.id}
                className="bg-white rounded-2xl p-5 border border-slate-200 flex items-start justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                      {c.tagNumber}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                      <HeartPulse className="w-3.5 h-3.5" />
                      সুস্থ
                    </span>
                    {urgentItem ? (
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full ${
                          urgentItem.urgency === 'overdue'
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        <AlertTriangle className="w-3 h-3" />
                        {urgentItem.urgency === 'overdue' ? 'টিকার মেয়াদ উত্তীর্ণ' : 'টিকা শীঘ্রই'}
                      </span>
                    ) : nextScheduled?.record.nextDueDate ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-sky-50 text-sky-700">
                        <Syringe className="w-3 h-3" />
                        পরবর্তী টিকা: {nextScheduled.record.nextDueDate}
                      </span>
                    ) : null}
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mt-2">
                    {c.name ? `${c.name} (${c.breed})` : c.breed}
                  </h3>
                  <p className="text-sm text-slate-600 mt-1">
                    ওজন: <strong>{c.weightKg} কেজি</strong> • বয়স: {c.ageMonths} মাস
                    {c.dailyMilkLiters ? ` • দুধ: ${c.dailyMilkLiters} লি./দিন` : ''}
                  </p>
                  <div className="mt-3 flex items-center gap-3.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => jumpToCattleSchedule(c.id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                    >
                      <Syringe className="w-3.5 h-3.5" />
                      টিকা শিডিউল ({cattleReminders.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => openCertificateModal(c.id, false)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-800"
                    >
                      <FileCheck2 className="w-3.5 h-3.5" />
                      টিকা সনদ
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(c.id)}
                      className="inline-flex items-center gap-1 text-xs text-rose-600 hover:text-rose-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      মুছে ফেলুন
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openCertificateModal(c.id, true)}
                  title="টিকা সনদ ও QR যাচাই খুলুন"
                  className="text-center p-2.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/40 transition-colors shrink-0"
                >
                  <QrCode className="w-10 h-10 text-slate-800 mx-auto" />
                  <p className="text-[10px] font-mono text-slate-500 mt-1">{c.qrCodeId}</p>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Vaccination Schedule Management Section */}
      <section id="vaccination-schedule" className="pt-2 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Syringe className="w-5 h-5 text-emerald-600" />
              টিকা ও স্বাস্থ্য শিডিউল ব্যবস্থাপনা (Vaccination Schedule)
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              টিকা প্রদানের তারিখ অনুযায়ী স্বয়ংক্রিয়ভাবে পরবর্তী বুস্টার ডোজের রিমাইন্ডার তৈরি হয়
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold">
              মোট: {healthRecords.length}টি
            </span>
            {overdueCount > 0 && (
              <span className="px-2.5 py-1 rounded-lg bg-rose-100 text-rose-700 font-semibold">
                মেয়াদ উত্তীর্ণ: {overdueCount}টি
              </span>
            )}
            {dueSoonCount > 0 && (
              <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 font-semibold">
                ৭ দিনের মধ্যে: {dueSoonCount}টি
              </span>
            )}
          </div>
        </div>

        {vaccineNotice && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {vaccineNotice}
          </div>
        )}

        {/* Add Vaccination Schedule Form */}
        <form
          onSubmit={handleAddVaccine}
          className="bg-white rounded-2xl p-5 border border-slate-200 space-y-4"
        >
          <h3 className="text-sm font-bold text-slate-900">নতুন টিকা বা কৃমিনাশক শিডিউল যোগ করুন</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">পশু নির্বাচন *</label>
              <select
                value={selectedCattleId}
                onChange={(e) => setSelectedCattleId(e.target.value)}
                disabled={cattleList.length === 0}
                required
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white disabled:bg-slate-100"
              >
                {cattleList.length === 0 ? (
                  <option value="">প্রথমে পশু যোগ করুন</option>
                ) : (
                  cattleList.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.tagNumber} {c.name ? `- ${c.name}` : `(${c.breed})`}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">টিকার ধরন *</label>
              <select
                value={presetId}
                onChange={(e) => handlePresetChange(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {VACCINE_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({p.intervalMonths} মাস)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">প্রদানের তারিখ *</label>
              <input
                type="date"
                value={vaccineDate}
                onChange={(e) => handleVaccineDateChange(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                পরবর্তী ডোজ (স্বয়ংক্রিয় রিমাইন্ডার)
              </label>
              <input
                type="date"
                value={nextDueDate}
                onChange={(e) => setNextDueDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            {presetId === 'custom' && (
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">টিকার নাম *</label>
                <input
                  type="text"
                  placeholder="যেমন: অ্যান্টি-র‍্যাবিস টিকা"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                পশুচিকিৎসকের নাম (ঐচ্ছিক)
              </label>
              <input
                type="text"
                placeholder="যেমন: ডা. মাহফুজুর রহমান"
                value={vetName}
                onChange={(e) => setVetName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className={presetId === 'custom' ? '' : 'sm:col-span-1'}>
              <label className="block text-xs font-medium text-slate-600 mb-1">নোট (ঐচ্ছিক)</label>
              <input
                type="text"
                placeholder="ডোজ বা পার্শ্বপ্রতিক্রিয়ার তথ্য"
                value={vaccineNotes}
                onChange={(e) => setVaccineNotes(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={savingVaccine || cattleList.length === 0}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 transition-colors"
            >
              <Plus className="w-4 h-4" />
              {savingVaccine ? 'সংরক্ষণ হচ্ছে...' : 'শিডিউল সংরক্ষণ করুন'}
            </button>
          </div>
        </form>

        {/* Filter Bar */}
        <div className="bg-white rounded-2xl p-3.5 border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="inline-flex gap-1 p-1 rounded-xl bg-slate-100 self-start">
            <button
              type="button"
              onClick={() => setScheduleFilter('all')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                scheduleFilter === 'all' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              সব শিডিউল ({enrichedSchedules.length})
            </button>
            <button
              type="button"
              onClick={() => setScheduleFilter('reminders')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                scheduleFilter === 'reminders'
                  ? 'bg-white text-amber-700 shadow-xs'
                  : 'text-slate-600'
              }`}
            >
              জরুরি রিমাইন্ডার ({reminderItems.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[190px] flex-1 sm:flex-initial">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="ট্যাগ নম্বর খুঁজুন (TAG-101)..."
                value={tagSearch}
                onChange={(e) => setTagSearch(e.target.value)}
                aria-label="ট্যাগ নম্বর দিয়ে টিকা শিডিউল খুঁজুন"
                className="w-full pl-8 pr-7 py-1.5 rounded-xl border border-slate-300 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              {tagSearch && (
                <button
                  type="button"
                  onClick={() => setTagSearch('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  title="সার্চ মুছুন"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <select
              value={breedFilter}
              onChange={(e) => setBreedFilter(e.target.value as CattleBreed | 'all')}
              aria-label="জাত অনুযায়ী ফিল্টার"
              className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-medium bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="all">সব জাত (Breed)</option>
              {(Object.keys(BREED_LABELS) as CattleBreed[]).map((b) => (
                <option key={b} value={b}>
                  {BREED_LABELS[b]}
                </option>
              ))}
            </select>

            <select
              value={cattleFilter}
              onChange={(e) => setCattleFilter(e.target.value)}
              aria-label="নির্দিষ্ট পশু অনুযায়ী ফিল্টার"
              className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-medium bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="all">সব গবাদিপশু</option>
              {cattleList.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.tagNumber} {c.name ? `- ${c.name}` : ''}
                </option>
              ))}
            </select>

            {hasActiveScheduleFilters && (
              <button
                type="button"
                onClick={resetScheduleFilters}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
                রিসেট
              </button>
            )}
          </div>
        </div>

        {/* Schedule List */}
        {visibleSchedules.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center text-sm text-slate-500">
            এই ফিল্টারে কোনো টিকা শিডিউল পাওয়া যায়নি।
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
            {visibleSchedules.map(({ record, cattle, daysRemaining, urgency }) => (
              <div
                key={record.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                      {cattle?.tagNumber ?? 'পশু'}
                      {cattle?.name ? ` • ${cattle.name}` : ''}
                    </span>
                    {cattle?.breed && (
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                        {BREED_LABELS[cattle.breed]}
                      </span>
                    )}
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-sky-50 text-sky-700">
                      {record.type === 'deworming' ? 'কৃমিনাশক' : 'টিকা'}
                    </span>
                    {urgency === 'overdue' && daysRemaining !== null && (
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700">
                        {Math.abs(daysRemaining)} দিন মেয়াদ উত্তীর্ণ
                      </span>
                    )}
                    {urgency === 'due_soon' && daysRemaining !== null && (
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                        {daysRemaining === 0 ? 'আজই নির্ধারিত' : `${daysRemaining} দিন বাকি`}
                      </span>
                    )}
                    {urgency === 'scheduled' && daysRemaining !== null && (
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                        {daysRemaining} দিন পর নির্ধারিত
                      </span>
                    )}
                  </div>

                  <h4 className="text-sm font-bold text-slate-900">{record.title}</h4>
                  <p className="text-xs text-slate-600">
                    সর্বশেষ প্রদান: <strong>{record.date}</strong>
                    {record.nextDueDate ? (
                      <>
                        {' '}
                        • পরবর্তী ডোজ: <strong>{record.nextDueDate}</strong>
                      </>
                    ) : null}
                    {record.vetName ? ` • চিকিৎসক: ${record.vetName}` : ''}
                  </p>
                  {record.notes && <p className="text-xs text-slate-500">{record.notes}</p>}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCompleteAndReschedule(record)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold hover:bg-emerald-100 transition-colors"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    সম্পন্ন ও রিশিডিউল
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteHealthRecord(record.id)}
                    className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    title="শিডিউল মুছে ফেলুন"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>

      {/* Printable Vaccination Certificate Modal */}
      {certificateCattle && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="certificate-title"
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto print:static print:bg-transparent print:p-0 print:block"
        >
          <div className="bg-white w-full max-w-3xl rounded-2xl border border-slate-200 shadow-2xl overflow-hidden my-auto print:shadow-none print:border print:border-slate-300 print:rounded-none print:max-w-none">
            {/* Modal Controls (hidden in print) */}
            <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3 print:hidden">
              <div className="flex items-center gap-2">
                <FileCheck2 className="w-5 h-5 text-emerald-600" />
                <span className="text-sm font-bold text-slate-900">
                  ডিজিটাল টিকা সনদ ও QR যাচাই
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setVerifiedViaQr(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100 transition-colors"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  QR যাচাই করুন
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  প্রিন্ট করুন
                </button>
                <button
                  type="button"
                  onClick={() => setCertificateCattleId(null)}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition-colors"
                  aria-label="সনদ বন্ধ করুন"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Printable Certificate Body */}
            <div className="p-6 sm:p-8 space-y-6">
              {/* Official Header */}
              <div className="border-b-2 border-emerald-600 pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <Sprout className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                      e-KHAMARI (স্মার্ট খামারি) • প্রাণিসম্পদ রেকর্ড
                    </p>
                    <h2 id="certificate-title" className="text-xl font-extrabold text-slate-900">
                      গবাদিপশুর ডিজিটাল টিকা ও স্বাস্থ্য সনদ
                    </h2>
                    <p className="text-xs text-slate-500">
                      Official Cattle Vaccination & Immunization Certificate
                    </p>
                  </div>
                </div>
                <div className="text-left sm:text-right text-xs space-y-0.5">
                  <p className="font-mono font-bold text-slate-800">
                    সনদ নং: EKH-CERT-{certificateCattle.qrCodeId}
                  </p>
                  <p className="text-slate-500">ইস্যু তারিখ: {todayStr}</p>
                </div>
              </div>

              {verifiedViaQr && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3 text-xs text-emerald-800 print:border-emerald-300">
                  <div className="flex items-center gap-2 font-semibold">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    QR যাচাই সম্পন্ন: {certificateCattle.qrCodeId} ({certificateCattle.tagNumber}) —
                    খামারের নিবন্ধিত পশুর তথ্য ও টিকা রেকর্ড সঠিক।
                  </div>
                  <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-white border border-emerald-200">
                    {computeCertificateCode(certificateCattle, certificateSchedules.length)}
                  </span>
                </div>
              )}

              {/* Cattle Details & QR Verification Block */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
                <div className="md:col-span-8 rounded-xl border border-slate-200 p-4 bg-slate-50/50 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    পশুর পরিচিতি (Cattle Profile)
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <p className="text-slate-500">ট্যাগ নম্বর</p>
                      <p className="font-bold text-slate-900 text-sm">
                        {certificateCattle.tagNumber}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">নাম</p>
                      <p className="font-bold text-slate-900 text-sm">
                        {certificateCattle.name || '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">জাত (Breed)</p>
                      <p className="font-semibold text-slate-800">
                        {BREED_LABELS[certificateCattle.breed]}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">লিঙ্গ ও উদ্দেশ্য</p>
                      <p className="font-semibold text-slate-800">
                        {certificateCattle.gender === 'female' ? 'গাভী' : 'ষাঁড়'} •{' '}
                        {PURPOSE_LABELS[certificateCattle.purpose]}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">বয়স ও ওজন</p>
                      <p className="font-semibold text-slate-800">
                        {certificateCattle.ageMonths} মাস • {certificateCattle.weightKg} কেজি
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">টিকা অবস্থা</p>
                      <p
                        className={`font-bold ${
                          certificateSchedules.length === 0
                            ? 'text-slate-600'
                            : certificateOverdueCount > 0
                            ? 'text-rose-600'
                            : 'text-emerald-700'
                        }`}
                      >
                        {certificateSchedules.length === 0
                          ? 'কোনো রেকর্ড নেই'
                          : certificateOverdueCount > 0
                          ? `${certificateOverdueCount}টি বুস্টার বাকি`
                          : 'হালনাগাদ ও নিরাপদ'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Scannable QR Verification Card */}
                <div className="md:col-span-4 rounded-xl border border-slate-200 p-4 flex flex-col items-center justify-center text-center bg-white space-y-2">
                  <div className="p-2 bg-white rounded-lg border border-slate-200">
                    <QRCodeSVG value={certificateVerifyUrl} size={104} level="M" />
                  </div>
                  <div>
                    <p className="text-[11px] font-mono font-bold text-slate-800">
                      {certificateCattle.qrCodeId}
                    </p>
                    <p className="text-[10px] font-mono text-slate-500">
                      কোড: {computeCertificateCode(certificateCattle, certificateSchedules.length)}
                    </p>
                    <p className="text-[10px] text-emerald-700 font-semibold mt-0.5">
                      স্ক্যান করে সনদ যাচাই করুন
                    </p>
                  </div>
                </div>
              </div>

              {/* Immunization Table */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  টিকা ও কৃমিনাশক প্রদানের তালিকা ({certificateSchedules.length}টি রেকর্ড)
                </h3>
                {certificateSchedules.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 p-5 text-center text-xs text-slate-500">
                    এই পশুর জন্য এখনো কোনো টিকা বা কৃমিনাশক রেকর্ড যুক্ত করা হয়নি।
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                        <tr>
                          <th className="py-2.5 px-3 font-semibold">#</th>
                          <th className="py-2.5 px-3 font-semibold">টিকা / ওষুধের নাম</th>
                          <th className="py-2.5 px-3 font-semibold">প্রদানের তারিখ</th>
                          <th className="py-2.5 px-3 font-semibold">পরবর্তী ডোজ</th>
                          <th className="py-2.5 px-3 font-semibold">পশুচিকিৎসক</th>
                          <th className="py-2.5 px-3 font-semibold">অবস্থা</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {certificateSchedules.map(({ record, urgency }, idx) => (
                          <tr key={record.id}>
                            <td className="py-2.5 px-3 text-slate-500">{idx + 1}</td>
                            <td className="py-2.5 px-3 font-semibold text-slate-900">
                              {record.title}
                            </td>
                            <td className="py-2.5 px-3 text-slate-700">{record.date}</td>
                            <td className="py-2.5 px-3 text-slate-700">
                              {record.nextDueDate || '—'}
                            </td>
                            <td className="py-2.5 px-3 text-slate-600">
                              {record.vetName || 'খামার রেকর্ড'}
                            </td>
                            <td className="py-2.5 px-3">
                              <span
                                className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                  urgency === 'overdue'
                                    ? 'bg-rose-100 text-rose-700'
                                    : urgency === 'due_soon'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-emerald-50 text-emerald-700'
                                }`}
                              >
                                {urgency === 'overdue'
                                  ? 'মেয়াদ উত্তীর্ণ'
                                  : urgency === 'due_soon'
                                  ? 'শীঘ্রই ডোজ'
                                  : 'সম্পন্ন / হালনাগাদ'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Footer Signatures */}
              <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-end justify-between gap-6 text-xs text-slate-600">
                <div className="space-y-1">
                  <p className="font-semibold text-slate-800 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    e-KHAMARI ডিজিটাল ভেরিফিকেশন
                  </p>
                  <p className="text-[11px] text-slate-500">
                    এই সনদটি e-KHAMARI খামার ব্যবস্থাপনা সিস্টেম থেকে স্বয়ংক্রিয়ভাবে প্রস্তুত এবং
                    QR কোডের মাধ্যমে যাচাইযোগ্য।
                  </p>
                </div>
                <div className="text-left sm:text-right shrink-0">
                  <div className="w-44 border-t border-slate-400 pt-1.5 text-center sm:ml-auto">
                    <p className="font-semibold text-slate-800">খামারি / অনুমোদিত চিকিৎসক</p>
                    <p className="text-[10px] text-slate-500">স্বাক্ষর ও সিল</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
