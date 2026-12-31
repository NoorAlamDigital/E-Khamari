'use client';

import { useEffect, useMemo, useState } from 'react';
import type { CattleProfile } from '@ekhamari/shared';
import {
  CalendarRange,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { MilkProductionLog } from '@/lib/firestore-service';
import { useTheme } from '@/lib/theme-context';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

function toBn(val: number | string): string {
  return String(val).replace(/\d/g, (ch) => BN_DIGITS[Number(ch)] ?? ch);
}

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  const dt = new Date(y, m - 1, 1);
  try {
    return new Intl.DateTimeFormat('bn-BD', {
      month: 'short',
      year: '2-digit',
    }).format(dt);
  } catch {
    return monthKey;
  }
}

function buildMonthKeys(todayStr: string, monthCount: number): string[] {
  const [ty, tm] = todayStr.split('-').map(Number);
  const anchor = ty && tm ? new Date(ty, tm - 1, 1) : new Date();
  const keys: string[] = [];
  for (let i = monthCount - 1; i >= 0; i -= 1) {
    const dt = new Date(anchor.getFullYear(), anchor.getMonth() - i, 1);
    const yy = dt.getFullYear();
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    keys.push(`${yy}-${mm}`);
  }
  return keys;
}

/**
 * Generates multi-month demo dairy milk logs ONLY for signed-out local preview
 * when no user history exists yet. Signed-in Firestore users always see real DB data.
 */
export function buildInitialMonthlyDemoLogs(todayStr: string): MilkProductionLog[] {
  const [ty, tm] = todayStr.split('-').map(Number);
  const anchor = ty && tm ? new Date(ty, tm - 1, 1) : new Date();

  const cows = [
    { id: 'c1', tag: 'TAG-101', name: 'লক্ষ্মী', baseMorning: 9.2, baseEvening: 7.0 },
    { id: 'c3', tag: 'TAG-103', name: 'চামেলী', baseMorning: 7.8, baseEvening: 5.9 },
    { id: 'c4', tag: 'TAG-104', name: 'গৌরী', baseMorning: 6.9, baseEvening: 5.2 },
  ];

  // Seasonal gentle curve over the previous 5 full months
  const monthlyFactors = [0.84, 0.88, 0.92, 0.95, 0.98];
  const sampleDays = [5, 15, 25];
  const logs: MilkProductionLog[] = [];

  for (let mOffset = 5; mOffset >= 1; mOffset -= 1) {
    const dt = new Date(anchor.getFullYear(), anchor.getMonth() - mOffset, 1);
    const yy = dt.getFullYear();
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const factor = monthlyFactors[5 - mOffset] ?? 0.9;

    for (const day of sampleDays) {
      const dd = String(day).padStart(2, '0');
      const date = `${yy}-${mm}-${dd}`;
      for (const cow of cows) {
        const wobble = ((day + mOffset) % 3) * 0.2;
        const morning = Number((cow.baseMorning * factor + wobble).toFixed(1));
        const evening = Number((cow.baseEvening * factor + wobble * 0.6).toFixed(1));
        logs.push({
          id: `demo_hist_${cow.id}_${date}`,
          ownerId: 'u1',
          cattleId: cow.id,
          cattleTag: cow.tag,
          cattleName: cow.name,
          date,
          morningLiters: morning,
          eveningLiters: evening,
          totalLiters: Number((morning + evening).toFixed(1)),
        });
      }
    }
  }

  return logs;
}

interface MonthlyPoint {
  monthKey: string;
  label: string;
  herdDailyAvg: number;
  perCowDailyAvg: number;
  activeCows: number;
  recordedDays: number;
  monthlyTotal: number;
  hasData: boolean;
}

interface MonthlyTooltipPayloadItem {
  name?: string;
  value?: number;
  dataKey?: string;
  payload?: MonthlyPoint;
}

interface MonthlyTooltipProps {
  active?: boolean;
  payload?: MonthlyTooltipPayloadItem[];
  label?: string;
}

function MonthlyMilkTooltip({ active, payload, label }: MonthlyTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point || !point.hasData) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-md px-3.5 py-2.5 text-xs text-slate-500">
        {label ? <p className="font-bold text-slate-800 mb-0.5">{label}</p> : null}
        <p>এই মাসে কোনো দুধ রেকর্ড নেই</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-md px-3.5 py-2.5 text-xs space-y-1.5 min-w-[190px]">
      {label && <p className="font-bold text-slate-900 border-b border-slate-100 pb-1">{label}</p>}
      <div className="flex items-center justify-between gap-4">
        <span className="flex items-center gap-1.5 text-slate-600">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
          খামার দৈনিক গড়
        </span>
        <span className="font-bold text-emerald-700">
          {toBn(point.herdDailyAvg.toFixed(1))} লি.
        </span>
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="flex items-center gap-1.5 text-slate-600">
          <span className="w-2.5 h-2.5 rounded-full bg-sky-600 inline-block" />
          পশুপ্রতি দৈনিক গড়
        </span>
        <span className="font-bold text-sky-700">
          {toBn(point.perCowDailyAvg.toFixed(1))} লি.
        </span>
      </div>
      <div className="pt-1 border-t border-slate-100 text-[11px] text-slate-500 space-y-0.5">
        <div className="flex items-center justify-between">
          <span>দুগ্ধবতী পশু</span>
          <span className="font-semibold text-slate-700">{toBn(point.activeCows)}টি</span>
        </div>
        <div className="flex items-center justify-between">
          <span>রেকর্ডকৃত দিন</span>
          <span className="font-semibold text-slate-700">{toBn(point.recordedDays)} দিন</span>
        </div>
        <div className="flex items-center justify-between">
          <span>মাসিক নথিভুক্ত মোট</span>
          <span className="font-semibold text-slate-700">
            {toBn(point.monthlyTotal.toFixed(1))} লি.
          </span>
        </div>
      </div>
    </div>
  );
}

interface MonthlyMilkAverageChartProps {
  milkLogs: MilkProductionLog[];
  cattleList: CattleProfile[];
  todayStr: string;
  isSignedIn: boolean;
}

export function MonthlyMilkAverageChart({
  milkLogs,
  cattleList,
  todayStr,
  isSignedIn,
}: MonthlyMilkAverageChartProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const [mounted, setMounted] = useState(false);
  const [monthRange, setMonthRange] = useState<6 | 12>(6);
  const [metricView, setMetricView] = useState<'both' | 'herd' | 'perCow'>('both');

  useEffect(() => {
    setMounted(true);
  }, []);

  // Identify non-dairy cattle (beef/breeding males) so only dairy cattle contribute
  const excludedNonDairyIds = useMemo(() => {
    const excluded = new Set<string>();
    for (const c of cattleList) {
      if (c.purpose !== 'dairy' && c.gender === 'male') {
        excluded.add(c.id);
      }
    }
    return excluded;
  }, [cattleList]);

  const dairyLogs = useMemo(
    () => milkLogs.filter((l) => !excludedNonDairyIds.has(l.cattleId)),
    [milkLogs, excludedNonDairyIds]
  );

  const totalDairyCattleCount = useMemo(() => {
    const ids = new Set<string>();
    for (const c of cattleList) {
      if (c.purpose === 'dairy' || c.gender === 'female') {
        ids.add(c.id);
      }
    }
    for (const log of dairyLogs) {
      ids.add(log.cattleId);
    }
    return ids.size;
  }, [cattleList, dairyLogs]);

  const chartData = useMemo<MonthlyPoint[]>(() => {
    const monthKeys = buildMonthKeys(todayStr, monthRange);
    const byMonth = new Map<
      string,
      {
        dayTotals: Map<string, number>;
        cattleIds: Set<string>;
        recordCount: number;
        totalSum: number;
      }
    >();

    for (const log of dairyLogs) {
      const mKey = log.date.slice(0, 7);
      if (!monthKeys.includes(mKey)) continue;
      const bucket = byMonth.get(mKey) ?? {
        dayTotals: new Map<string, number>(),
        cattleIds: new Set<string>(),
        recordCount: 0,
        totalSum: 0,
      };
      bucket.dayTotals.set(
        log.date,
        Number(((bucket.dayTotals.get(log.date) ?? 0) + log.totalLiters).toFixed(2))
      );
      bucket.cattleIds.add(log.cattleId);
      bucket.recordCount += 1;
      bucket.totalSum += log.totalLiters;
      byMonth.set(mKey, bucket);
    }

    return monthKeys.map((monthKey) => {
      const bucket = byMonth.get(monthKey);
      if (!bucket || bucket.dayTotals.size === 0) {
        return {
          monthKey,
          label: formatMonthLabel(monthKey),
          herdDailyAvg: 0,
          perCowDailyAvg: 0,
          activeCows: 0,
          recordedDays: 0,
          monthlyTotal: 0,
          hasData: false,
        };
      }

      const recordedDays = bucket.dayTotals.size;
      const herdDailyAvg = Number((bucket.totalSum / recordedDays).toFixed(1));
      const perCowDailyAvg = Number((bucket.totalSum / bucket.recordCount).toFixed(1));

      return {
        monthKey,
        label: formatMonthLabel(monthKey),
        herdDailyAvg,
        perCowDailyAvg,
        activeCows: bucket.cattleIds.size,
        recordedDays,
        monthlyTotal: Number(bucket.totalSum.toFixed(1)),
        hasData: true,
      };
    });
  }, [dairyLogs, todayStr, monthRange]);

  const activeMonths = useMemo(() => chartData.filter((d) => d.hasData), [chartData]);

  const stats = useMemo(() => {
    if (activeMonths.length === 0) {
      return {
        currentAvg: 0,
        currentPerCow: 0,
        delta: 0,
        bestLabel: '—',
        bestAvg: 0,
        overallAvg: 0,
      };
    }

    const latest = activeMonths[activeMonths.length - 1];
    const prev = activeMonths.length > 1 ? activeMonths[activeMonths.length - 2] : latest;
    const best = activeMonths.reduce(
      (acc, cur) => (cur.herdDailyAvg > acc.herdDailyAvg ? cur : acc),
      activeMonths[0]
    );
    const overallSum = activeMonths.reduce((acc, cur) => acc + cur.herdDailyAvg, 0);

    return {
      currentAvg: latest.herdDailyAvg,
      currentPerCow: latest.perCowDailyAvg,
      delta: Number((latest.herdDailyAvg - prev.herdDailyAvg).toFixed(1)),
      bestLabel: best.label,
      bestAvg: best.herdDailyAvg,
      overallAvg: Number((overallSum / activeMonths.length).toFixed(1)),
    };
  }, [activeMonths]);

  // Show only months that have data when plotting line so zero-months don't drop the curve
  const plottedPoints = activeMonths;

  return (
    <section
      id="monthly-milk-average-trends"
      className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5"
    >
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <CalendarRange className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              মাসিক গড় দুধ উৎপাদনের ধারা (Monthly Average Trends)
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              সকল দুগ্ধবতী পশুর মাসভিত্তিক দৈনিক গড় ও পশুপ্রতি গড় দুধ উৎপাদনের তুলনামূলক লাইন চার্ট
              {isSignedIn ? ' (Firestore ডেটা)' : ' (ডেমো ও লোকাল ডেটা)'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex gap-1 p-1 rounded-xl bg-slate-100">
            {(
              [
                { id: 'both', label: 'উভয়ই' },
                { id: 'herd', label: 'খামার গড়' },
                { id: 'perCow', label: 'পশুপ্রতি গড়' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMetricView(opt.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  metricView === opt.id
                    ? 'bg-white text-emerald-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="inline-flex gap-1 p-1 rounded-xl bg-slate-100">
            {([6, 12] as const).map((months) => (
              <button
                key={months}
                type="button"
                onClick={() => setMonthRange(months)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  monthRange === months
                    ? 'bg-white text-emerald-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {toBn(months)} মাস
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Summary KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl bg-emerald-50/70 border border-emerald-100 p-3.5">
          <p className="text-[11px] font-medium text-emerald-800">চলতি মাসের দৈনিক গড়</p>
          <p className="text-xl font-extrabold text-slate-900 mt-1">
            {toBn(stats.currentAvg.toFixed(1))} লি.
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
            {toBn(stats.delta.toFixed(1))} লি. গত মাসের চেয়ে
          </p>
        </div>

        <div className="rounded-xl bg-sky-50/70 border border-sky-100 p-3.5">
          <p className="text-[11px] font-medium text-sky-800">পশুপ্রতি দৈনিক গড়</p>
          <p className="text-xl font-extrabold text-slate-900 mt-1">
            {toBn(stats.currentPerCow.toFixed(1))} লি.
          </p>
          <p className="text-[11px] text-sky-700 mt-0.5">সর্বশেষ সক্রিয় মাসে</p>
        </div>

        <div className="rounded-xl bg-amber-50/70 border border-amber-100 p-3.5">
          <p className="text-[11px] font-medium text-amber-800">সেরা মাসিক গড়</p>
          <p className="text-xl font-extrabold text-slate-900 mt-1">
            {toBn(stats.bestAvg.toFixed(1))} লি.
          </p>
          <p className="text-[11px] text-amber-700 mt-0.5">{stats.bestLabel}</p>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5">
          <p className="text-[11px] font-medium text-slate-600">
            {toBn(monthRange)} মাসের সামগ্রিক গড়
          </p>
          <p className="text-xl font-extrabold text-slate-900 mt-1">
            {toBn(stats.overallAvg.toFixed(1))} লি.
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {toBn(totalDairyCattleCount)}টি দুগ্ধবতী পশু • {toBn(activeMonths.length)} মাস
          </p>
        </div>
      </div>

      {/* Recharts Line Chart */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/40 p-3 sm:p-4">
        {!mounted ? (
          <div className="h-[270px] flex items-center justify-center text-xs text-slate-500">
            চার্ট লোড হচ্ছে...
          </div>
        ) : plottedPoints.length === 0 ? (
          <div className="h-[270px] flex items-center justify-center text-xs text-slate-500 text-center px-4">
            মাসিক গড় হিসাব দেখানোর জন্য এখনো পর্যাপ্ত দুধ উৎপাদনের রেকর্ড নেই। উপরের ফর্ম থেকে দৈনিক
            দুধের রেকর্ড যোগ করুন।
          </div>
        ) : (
          <div className="w-full h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={plottedPoints} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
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
                <Tooltip content={<MonthlyMilkTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                {(metricView === 'both' || metricView === 'herd') && (
                  <Line
                    type="monotone"
                    dataKey="herdDailyAvg"
                    name="খামার দৈনিক গড় (লি./দিন)"
                    stroke="#059669"
                    strokeWidth={3}
                    dot={{ r: 4, fill: '#059669', strokeWidth: 0 }}
                    activeDot={{ r: 6.5, fill: '#059669' }}
                  />
                )}
                {(metricView === 'both' || metricView === 'perCow') && (
                  <Line
                    type="monotone"
                    dataKey="perCowDailyAvg"
                    name="পশুপ্রতি দৈনিক গড় (লি./গাভী)"
                    stroke="#0284c7"
                    strokeWidth={2.4}
                    strokeDasharray="5 4"
                    dot={{ r: 3.5, fill: '#0284c7', strokeWidth: 0 }}
                    activeDot={{ r: 6, fill: '#0284c7' }}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </section>
  );
}
