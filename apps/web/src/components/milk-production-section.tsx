'use client';

import { useEffect, useMemo, useState } from 'react';
import type { CattleProfile } from '@ekhamari/shared';
import {
  Droplets,
  Plus,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  createMilkLog,
  removeMilkLog,
  type MilkProductionLog,
} from '@/lib/firestore-service';
import { useTheme } from '@/lib/theme-context';

export function buildInitialMilkLogs(todayStr: string): MilkProductionLog[] {
  const [y, m, d] = todayStr.split('-').map(Number);
  const baseDate = y && m && d ? new Date(y, m - 1, d) : new Date();

  const samples: Array<{ morning: number; evening: number; daysAgo: number }> = [
    { daysAgo: 13, morning: 8.2, evening: 6.4 },
    { daysAgo: 12, morning: 8.5, evening: 6.2 },
    { daysAgo: 11, morning: 8.8, evening: 6.6 },
    { daysAgo: 10, morning: 8.4, evening: 6.5 },
    { daysAgo: 9, morning: 9.0, evening: 6.8 },
    { daysAgo: 8, morning: 9.1, evening: 6.7 },
    { daysAgo: 7, morning: 8.9, evening: 6.9 },
    { daysAgo: 6, morning: 9.3, evening: 7.0 },
    { daysAgo: 5, morning: 9.5, evening: 7.1 },
    { daysAgo: 4, morning: 9.2, evening: 6.8 },
    { daysAgo: 3, morning: 9.6, evening: 7.3 },
    { daysAgo: 2, morning: 9.8, evening: 7.2 },
    { daysAgo: 1, morning: 9.4, evening: 7.4 },
    { daysAgo: 0, morning: 10.0, evening: 7.6 },
  ];

  return samples
    .map((s) => {
      const dt = new Date(
        baseDate.getFullYear(),
        baseDate.getMonth(),
        baseDate.getDate() - s.daysAgo
      );
      const yy = dt.getFullYear();
      const mm = String(dt.getMonth() + 1).padStart(2, '0');
      const dd = String(dt.getDate()).padStart(2, '0');
      const date = `${yy}-${mm}-${dd}`;
      return {
        id: `demo_milk_${date}`,
        ownerId: 'u1',
        cattleId: 'c1',
        cattleTag: 'TAG-101',
        cattleName: 'লক্ষ্মী',
        date,
        morningLiters: s.morning,
        eveningLiters: s.evening,
        totalLiters: Number((s.morning + s.evening).toFixed(1)),
      };
    })
    .sort((a, b) => (b.date > a.date ? 1 : -1));
}

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

function toBn(val: number | string): string {
  return String(val).replace(/\d/g, (ch) => BN_DIGITS[Number(ch)] ?? ch);
}

function formatShortDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(y, m - 1, d);
  try {
    return new Intl.DateTimeFormat('bn-BD', {
      day: 'numeric',
      month: 'short',
    }).format(dt);
  } catch {
    return dateStr.slice(5);
  }
}

interface MilkTooltipPayloadItem {
  name?: string;
  value?: number;
  color?: string;
  dataKey?: string;
}

interface MilkTooltipProps {
  active?: boolean;
  payload?: MilkTooltipPayloadItem[];
  label?: string;
}

function MilkChartTooltip({ active, payload, label }: MilkTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-md px-3.5 py-2.5 text-xs space-y-1">
      {label && <p className="font-bold text-slate-900 mb-1">{label}</p>}
      {payload.map((entry, idx) => (
        <div key={idx} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-600">
            <span
              className="w-2.5 h-2.5 rounded-full inline-block"
              style={{ backgroundColor: entry.color || '#0284c7' }}
            />
            {entry.name}
          </span>
          <span className="font-bold text-slate-900">
            {toBn(Number(entry.value ?? 0).toFixed(1))} লি.
          </span>
        </div>
      ))}
    </div>
  );
}

interface MilkProductionSectionProps {
  ownerId: string | null;
  milkLogs: MilkProductionLog[];
  onMilkLogsChange: (next: MilkProductionLog[]) => void;
  cattleList: CattleProfile[];
  todayStr: string;
  title?: string;
  subtitle?: string;
  selectedCattleId?: string;
  onSelectedCattleIdChange?: (cattleId: string) => void;
  showRecentTable?: boolean;
  id?: string;
}

export function MilkProductionSection({
  ownerId,
  milkLogs,
  onMilkLogsChange,
  cattleList,
  todayStr,
  title = 'দৈনিক দুধ উৎপাদনের ধারা (Milk Production Trends)',
  subtitle = 'তারিখ অনুযায়ী সকাল, বিকাল ও মোট দুধ উৎপাদনের পরিবর্তন লাইন চার্টে পর্যবেক্ষণ করুন',
  selectedCattleId: controlledCattleId,
  onSelectedCattleIdChange,
  showRecentTable = true,
  id,
}: MilkProductionSectionProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const [mounted, setMounted] = useState(false);
  const [rangeDays, setRangeDays] = useState<7 | 14 | 30>(14);
  const [showBreakdown, setShowBreakdown] = useState(true);
  const [internalCattleId, setInternalCattleId] = useState<string>('all');

  // Quick-add form state
  const [logDate, setLogDate] = useState(todayStr);
  const [formCattleId, setFormCattleId] = useState('');
  const [morningLiters, setMorningLiters] = useState('9.5');
  const [eveningLiters, setEveningLiters] = useState('7.0');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

  const activeCattleFilter = controlledCattleId ?? internalCattleId;
  const setActiveCattleFilter = (next: string) => {
    if (onSelectedCattleIdChange) onSelectedCattleIdChange(next);
    else setInternalCattleId(next);
  };

  useEffect(() => {
    setMounted(true);
  }, []);

  // Derive selectable cattle (prefer dairy/female cattle first, fallback to cattle present in logs)
  const dairyOptions = useMemo(() => {
    const dairy = cattleList.filter((c) => c.purpose === 'dairy' || c.gender === 'female');
    if (dairy.length > 0) return dairy;
    if (cattleList.length > 0) return cattleList;
    const seen = new Map<string, { id: string; tagNumber: string; name?: string }>();
    for (const log of milkLogs) {
      if (!seen.has(log.cattleId)) {
        seen.set(log.cattleId, {
          id: log.cattleId,
          tagNumber: log.cattleTag,
          name: log.cattleName,
        });
      }
    }
    return Array.from(seen.values());
  }, [cattleList, milkLogs]);

  useEffect(() => {
    if (activeCattleFilter !== 'all') {
      setFormCattleId(activeCattleFilter);
    } else if (!formCattleId && dairyOptions.length > 0) {
      setFormCattleId(dairyOptions[0].id);
    }
  }, [activeCattleFilter, dairyOptions, formCattleId]);

  const filteredLogs = useMemo(() => {
    if (activeCattleFilter === 'all') return milkLogs;
    return milkLogs.filter((l) => l.cattleId === activeCattleFilter);
  }, [milkLogs, activeCattleFilter]);

  // Aggregate daily totals across the selected range
  const chartData = useMemo(() => {
    const [ty, tm, td] = todayStr.split('-').map(Number);
    const endDate = ty && tm && td ? new Date(ty, tm - 1, td) : new Date();
    const startDate = new Date(
      endDate.getFullYear(),
      endDate.getMonth(),
      endDate.getDate() - (rangeDays - 1)
    );
    const startKey = `${startDate.getFullYear()}-${String(startDate.getMonth() + 1).padStart(
      2,
      '0'
    )}-${String(startDate.getDate()).padStart(2, '0')}`;

    const byDate = new Map<
      string,
      { date: string; morning: number; evening: number; total: number }
    >();

    for (const log of filteredLogs) {
      if (log.date < startKey) continue;
      const existing = byDate.get(log.date) ?? {
        date: log.date,
        morning: 0,
        evening: 0,
        total: 0,
      };
      existing.morning = Number((existing.morning + log.morningLiters).toFixed(1));
      existing.evening = Number((existing.evening + log.eveningLiters).toFixed(1));
      existing.total = Number((existing.total + log.totalLiters).toFixed(1));
      byDate.set(log.date, existing);
    }

    return Array.from(byDate.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((item) => ({
        ...item,
        label: formatShortDate(item.date),
      }));
  }, [filteredLogs, rangeDays, todayStr]);

  const stats = useMemo(() => {
    if (chartData.length === 0) {
      return { latest: 0, delta: 0, avg: 0, peak: 0, total: 0 };
    }
    const latest = chartData[chartData.length - 1].total;
    const prev = chartData.length > 1 ? chartData[chartData.length - 2].total : latest;
    const sum = chartData.reduce((acc, d) => acc + d.total, 0);
    const peak = Math.max(...chartData.map((d) => d.total));
    return {
      latest: Number(latest.toFixed(1)),
      delta: Number((latest - prev).toFixed(1)),
      avg: Number((sum / chartData.length).toFixed(1)),
      peak: Number(peak.toFixed(1)),
      total: Number(sum.toFixed(1)),
    };
  }, [chartData]);

  async function handleAddMilkLog(e: React.FormEvent) {
    e.preventDefault();
    const morning = Number(morningLiters);
    const evening = Number(eveningLiters);
    if (Number.isNaN(morning) || Number.isNaN(evening) || morning < 0 || evening < 0) return;
    if (morning + evening <= 0) return;

    const targetCattle =
      dairyOptions.find((c) => c.id === formCattleId) ??
      cattleList.find((c) => c.id === formCattleId) ??
      dairyOptions[0];
    if (!targetCattle) return;

    setSaving(true);
    try {
      const created = await createMilkLog(
        ownerId,
        {
          ownerId: ownerId ?? 'local',
          cattleId: targetCattle.id,
          cattleTag: targetCattle.tagNumber,
          ...(targetCattle.name ? { cattleName: targetCattle.name } : {}),
          date: logDate,
          morningLiters: morning,
          eveningLiters: evening,
          totalLiters: Number((morning + evening).toFixed(1)),
        },
        milkLogs
      );
      const next = [created, ...milkLogs].sort((a, b) =>
        b.date > a.date ? 1 : b.date < a.date ? -1 : 0
      );
      onMilkLogsChange(next);
      setNotice(
        `${targetCattle.tagNumber} এর জন্য ${logDate} তারিখে ${toBn(
          created.totalLiters.toFixed(1)
        )} লিটার দুধ সংরক্ষিত হয়েছে।`
      );
      setTimeout(() => setNotice(''), 4000);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(logId: string) {
    await removeMilkLog(ownerId, logId, milkLogs);
    onMilkLogsChange(milkLogs.filter((l) => l.id !== logId));
  }

  const filterChoices = useMemo(() => {
    const map = new Map<string, { id: string; tagNumber: string; name?: string }>();
    for (const c of dairyOptions) {
      map.set(c.id, { id: c.id, tagNumber: c.tagNumber, name: c.name });
    }
    for (const l of milkLogs) {
      if (!map.has(l.cattleId)) {
        map.set(l.cattleId, { id: l.cattleId, tagNumber: l.cattleTag, name: l.cattleName });
      }
    }
    return Array.from(map.values());
  }, [dairyOptions, milkLogs]);

  return (
    <section
      id={id}
      className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5"
    >
      {/* Header + Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
            <Droplets className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">{title}</h2>
            <p className="text-xs text-slate-600 mt-0.5">{subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {filterChoices.length > 0 && (
            <select
              value={activeCattleFilter}
              onChange={(e) => setActiveCattleFilter(e.target.value)}
              aria-label="গাভী নির্বাচন করুন"
              className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-medium bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="all">সব দুগ্ধবতী পশু</option>
              {filterChoices.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.tagNumber} {c.name ? `- ${c.name}` : ''}
                </option>
              ))}
            </select>
          )}

          <div className="inline-flex gap-1 p-1 rounded-xl bg-slate-100">
            {([7, 14, 30] as const).map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => setRangeDays(days)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  rangeDays === days
                    ? 'bg-white text-sky-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {toBn(days)} দিন
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowBreakdown((prev) => !prev)}
            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
              showBreakdown
                ? 'bg-sky-50 text-sky-700 border-sky-200'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            সকাল/বিকাল
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl bg-sky-50/70 border border-sky-100 p-3.5">
          <p className="text-[11px] font-medium text-sky-800">সর্বশেষ দিনের উৎপাদন</p>
          <p className="text-xl font-extrabold text-slate-900 mt-1">
            {toBn(stats.latest.toFixed(1))} লি.
          </p>
          <p
            className={`text-[11px] font-semibold mt-0.5 inline-flex items-center gap-1 ${
              stats.delta >= 0 ? 'text-emerald-700' : 'text-rose-600'
            }`}
          >
            {stats.delta >= 0 ? (
              <TrendingUp className="w-3 h-3" />
            ) : (
              <TrendingDown className="w-3 h-3" />
            )}
            {stats.delta >= 0 ? '+' : ''}
            {toBn(stats.delta.toFixed(1))} লি. আগের দিনের চেয়ে
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5">
          <p className="text-[11px] font-medium text-slate-600">দৈনিক গড় উৎপাদন</p>
          <p className="text-xl font-extrabold text-slate-900 mt-1">
            {toBn(stats.avg.toFixed(1))} লি.
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            গত {toBn(rangeDays)} দিনের গড়
          </p>
        </div>

        <div className="rounded-xl bg-emerald-50/60 border border-emerald-100 p-3.5">
          <p className="text-[11px] font-medium text-emerald-800">সর্বোচ্চ দৈনিক</p>
          <p className="text-xl font-extrabold text-slate-900 mt-1">
            {toBn(stats.peak.toFixed(1))} লি.
          </p>
          <p className="text-[11px] text-emerald-700 mt-0.5">এই সময়ের পিক</p>
        </div>

        <div className="rounded-xl bg-indigo-50/60 border border-indigo-100 p-3.5">
          <p className="text-[11px] font-medium text-indigo-800">মোট উৎপাদন</p>
          <p className="text-xl font-extrabold text-slate-900 mt-1">
            {toBn(stats.total.toFixed(1))} লি.
          </p>
          <p className="text-[11px] text-indigo-700 mt-0.5">
            {toBn(chartData.length)} দিনের রেকর্ড
          </p>
        </div>
      </div>

      {/* Recharts Line Chart */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/40 p-3 sm:p-4">
        {!mounted ? (
          <div className="h-[260px] flex items-center justify-center text-xs text-slate-500">
            চার্ট লোড হচ্ছে...
          </div>
        ) : chartData.length === 0 ? (
          <div className="h-[260px] flex items-center justify-center text-xs text-slate-500 text-center px-4">
            নির্বাচিত সময় ও পশুর জন্য এখনো কোনো দুধ উৎপাদনের রেকর্ড নেই। নিচের ফর্ম দিয়ে আজকের উৎপাদন
            যোগ করুন।
          </div>
        ) : (
          <div className="w-full h-[270px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={isDark ? '#334155' : '#e2e8f0'}
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }}
                  axisLine={{ stroke: isDark ? '#475569' : '#cbd5e1' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  unit="L"
                />
                <Tooltip content={<MilkChartTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                <Line
                  type="monotone"
                  dataKey="total"
                  name="মোট দুধ (লিটার)"
                  stroke="#0284c7"
                  strokeWidth={2.8}
                  dot={{ r: 3.5, fill: '#0284c7', strokeWidth: 0 }}
                  activeDot={{ r: 6, fill: '#0284c7' }}
                />
                {showBreakdown && (
                  <>
                    <Line
                      type="monotone"
                      dataKey="morning"
                      name="সকাল (লিটার)"
                      stroke="#d97706"
                      strokeWidth={1.8}
                      strokeDasharray="4 4"
                      dot={{ r: 2.5, fill: '#d97706', strokeWidth: 0 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="evening"
                      name="বিকাল (লিটার)"
                      stroke="#059669"
                      strokeWidth={1.8}
                      strokeDasharray="4 4"
                      dot={{ r: 2.5, fill: '#059669', strokeWidth: 0 }}
                    />
                  </>
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Quick Log Form */}
      {dairyOptions.length > 0 && (
        <form
          onSubmit={handleAddMilkLog}
          className="rounded-xl bg-slate-50 border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">তারিখ</label>
            <input
              type="date"
              value={logDate}
              onChange={(e) => setLogDate(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">পশু</label>
            <select
              value={formCattleId}
              onChange={(e) => setFormCattleId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
            >
              {dairyOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.tagNumber} {c.name ? `- ${c.name}` : ''}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">সকাল (লিটার)</label>
            <input
              type="number"
              min={0}
              max={100}
              step={0.1}
              value={morningLiters}
              onChange={(e) => setMorningLiters(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">বিকাল (লিটার)</label>
            <input
              type="number"
              min={0}
              max={100}
              step={0.1}
              value={eveningLiters}
              onChange={(e) => setEveningLiters(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 disabled:opacity-50 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            {saving ? 'সেভ হচ্ছে...' : 'দুধ রেকর্ড যোগ করুন'}
          </button>
        </form>
      )}

      {notice && (
        <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2">
          {notice}
        </p>
      )}

      {/* Optional Recent Logs List */}
      {showRecentTable && filteredLogs.length > 0 && (
        <div className="space-y-2 pt-1 border-t border-slate-100">
          <h3 className="text-xs font-bold text-slate-700">সাম্প্রতিক দুধ উৎপাদনের রেকর্ড</h3>
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="py-2 px-3 font-semibold">তারিখ</th>
                  <th className="py-2 px-3 font-semibold">পশু</th>
                  <th className="py-2 px-3 font-semibold">সকাল</th>
                  <th className="py-2 px-3 font-semibold">বিকাল</th>
                  <th className="py-2 px-3 font-semibold">মোট</th>
                  <th className="py-2 px-3 text-right font-semibold">মুছুন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLogs.slice(0, 6).map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="py-2 px-3 text-slate-700 font-medium">{log.date}</td>
                    <td className="py-2 px-3 text-slate-800 font-semibold">
                      {log.cattleTag}
                      {log.cattleName ? ` (${log.cattleName})` : ''}
                    </td>
                    <td className="py-2 px-3 text-slate-600">
                      {toBn(log.morningLiters.toFixed(1))} লি.
                    </td>
                    <td className="py-2 px-3 text-slate-600">
                      {toBn(log.eveningLiters.toFixed(1))} লি.
                    </td>
                    <td className="py-2 px-3 font-bold text-sky-700">
                      {toBn(log.totalLiters.toFixed(1))} লি.
                    </td>
                    <td className="py-2 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(log.id)}
                        className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        title="রেকর্ড মুছে ফেলুন"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
