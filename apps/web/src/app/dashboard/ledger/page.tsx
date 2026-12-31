'use client';

import { useEffect, useMemo, useState } from 'react';
import type { LedgerEntry } from '@ekhamari/shared';
import {
  Wallet,
  ArrowUpCircle,
  ArrowDownCircle,
  Trash2,
  BarChart3,
  PieChart as PieChartIcon,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useAuth } from '@/lib/auth-context';
import { createLedgerEntry, listLedger, removeLedgerEntry } from '@/lib/firestore-service';
import { useTheme } from '@/lib/theme-context';

const INITIAL_ENTRIES: LedgerEntry[] = [
  {
    id: 'l1',
    farmId: 'f1',
    ownerId: 'u1',
    type: 'income',
    category: 'milk_sale',
    amountBdt: 52000,
    description: 'ডিসেম্বর মাসের দুধ বিক্রি',
    date: '2026-12-30',
  },
  {
    id: 'l2',
    farmId: 'f1',
    ownerId: 'u1',
    type: 'expense',
    category: 'feed',
    amountBdt: 31500,
    description: 'দানাদার খাদ্য ও খড় ক্রয়',
    date: '2026-12-28',
  },
  {
    id: 'l3',
    farmId: 'f1',
    ownerId: 'u1',
    type: 'income',
    category: 'milk_sale',
    amountBdt: 48500,
    description: 'নভেম্বর মাসের দুধ বিক্রি',
    date: '2026-11-25',
  },
  {
    id: 'l4',
    farmId: 'f1',
    ownerId: 'u1',
    type: 'expense',
    category: 'feed',
    amountBdt: 28000,
    description: 'পশুখাদ্য ও চিকিৎসা খরচ',
    date: '2026-11-18',
  },
  {
    id: 'l5',
    farmId: 'f1',
    ownerId: 'u1',
    type: 'income',
    category: 'cattle_sale',
    amountBdt: 64000,
    description: 'বকনা বাছুর ও দুধ বিক্রি',
    date: '2026-10-22',
  },
  {
    id: 'l6',
    farmId: 'f1',
    ownerId: 'u1',
    type: 'expense',
    category: 'labor',
    amountBdt: 34000,
    description: 'খাদ্য ও রাখাল বেতন',
    date: '2026-10-15',
  },
];

const BN_MONTHS = [
  'জানু',
  'ফেব্রু',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টে',
  'অক্টো',
  'নভে',
  'ডিসে',
];

const CATEGORY_LABELS: Record<LedgerEntry['category'], string> = {
  milk_sale: 'দুধ বিক্রি',
  cattle_sale: 'পশু বিক্রি',
  feed: 'পশুখাদ্য',
  medicine: 'ওষুধ ও চিকিৎসা',
  labor: 'শ্রমিক / রাখাল',
  equipment: 'যন্ত্রপাতি',
  other: 'অন্যান্য',
};

function formatMonthLabel(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split('-');
  const monthIdx = Number(monthStr) - 1;
  const bnMonth = BN_MONTHS[monthIdx] ?? monthStr;
  return `${bnMonth} ${yearStr?.slice(-2) ?? ''}`;
}

interface ChartTooltipPayloadItem {
  name?: string;
  value?: number;
  color?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: ChartTooltipPayloadItem[];
  label?: string;
}

function LedgerChartTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-md px-3.5 py-2.5 text-xs space-y-1">
      {label && <p className="font-bold text-slate-900 mb-1">{label}</p>}
      {payload.map((entry, idx) => (
        <div key={idx} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-600">
            <span
              className="w-2.5 h-2.5 rounded-full inline-block"
              style={{ backgroundColor: entry.color || '#64748b' }}
            />
            {entry.name}
          </span>
          <span className="font-bold text-slate-900">
            ৳ {Number(entry.value ?? 0).toLocaleString()}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function LedgerPage() {
  const { user } = useAuth();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const ownerId = user?.uid ?? null;
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [mounted, setMounted] = useState(false);

  const [type, setType] = useState<'income' | 'expense'>('income');
  const [category, setCategory] = useState<LedgerEntry['category']>('milk_sale');
  const [amountBdt, setAmountBdt] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [chartView, setChartView] = useState<'bar' | 'pie'>('bar');
  const [selectedMonth, setSelectedMonth] = useState<string>('all');

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    listLedger(ownerId, ownerId ? [] : INITIAL_ENTRIES)
      .then((items) => {
        if (active) setEntries(items);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [ownerId]);

  const totalIncome = entries
    .filter((e) => e.type === 'income')
    .reduce((sum, e) => sum + e.amountBdt, 0);
  const totalExpense = entries
    .filter((e) => e.type === 'expense')
    .reduce((sum, e) => sum + e.amountBdt, 0);

  const monthlyData = useMemo(() => {
    const grouped = new Map<string, { monthKey: string; month: string; income: number; expense: number }>();

    for (const item of entries) {
      const monthKey = item.date.slice(0, 7);
      if (!monthKey) continue;
      const existing = grouped.get(monthKey) ?? {
        monthKey,
        month: formatMonthLabel(monthKey),
        income: 0,
        expense: 0,
      };
      if (item.type === 'income') {
        existing.income += item.amountBdt;
      } else {
        existing.expense += item.amountBdt;
      }
      grouped.set(monthKey, existing);
    }

    return Array.from(grouped.values()).sort((a, b) => a.monthKey.localeCompare(b.monthKey));
  }, [entries]);

  const pieData = useMemo(() => {
    const filtered =
      selectedMonth === 'all'
        ? entries
        : entries.filter((e) => e.date.slice(0, 7) === selectedMonth);

    const incomeSum = filtered
      .filter((e) => e.type === 'income')
      .reduce((sum, e) => sum + e.amountBdt, 0);
    const expenseSum = filtered
      .filter((e) => e.type === 'expense')
      .reduce((sum, e) => sum + e.amountBdt, 0);

    return [
      { name: 'মোট আয়', value: incomeSum, color: '#059669' },
      { name: 'মোট ব্যয়', value: expenseSum, color: '#e11d48' },
    ].filter((d) => d.value > 0);
  }, [entries, selectedMonth]);

  function handleTypeChange(nextType: 'income' | 'expense') {
    setType(nextType);
    setCategory(nextType === 'income' ? 'milk_sale' : 'feed');
  }

  async function addEntry(e: React.FormEvent) {
    e.preventDefault();
    const amount = Number(amountBdt);
    if (!amount || amount <= 0 || !description.trim()) return;
    setSaving(true);
    try {
      const created = await createLedgerEntry(
        ownerId,
        {
          farmId: ownerId ? `farm_${ownerId}` : 'f1',
          ownerId: ownerId ?? 'local',
          type,
          category,
          amountBdt: amount,
          description: description.trim(),
          date: date || new Date().toISOString().slice(0, 10),
        },
        entries
      );
      setEntries([created, ...entries]);
      setAmountBdt('');
      setDescription('');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    await removeLedgerEntry(ownerId, id, entries);
    setEntries(entries.filter((e) => e.id !== id));
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Wallet className="w-6 h-6 text-indigo-600" />
          আয়-ব্যয়ের খাতা (Farm Ledger)
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          খামারের প্রতিদিনের আয় ও খরচের হিসাব এবং মাসিক তুলনামূলক চার্ট
          {ownerId ? ' (Firestore-এ সেভ হচ্ছে)' : ' (ব্রাউজার লোকাল স্টোরেজে সেভ হচ্ছে)'}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-slate-200">
          <p className="text-xs text-slate-500">মোট আয়</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1">
            ৳ {totalIncome.toLocaleString()}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200">
          <p className="text-xs text-slate-500">মোট ব্যয়</p>
          <p className="text-2xl font-bold text-rose-600 mt-1">
            ৳ {totalExpense.toLocaleString()}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200">
          <p className="text-xs text-slate-500">নিট ব্যালেন্স</p>
          <p
            className={`text-2xl font-bold mt-1 ${
              totalIncome - totalExpense >= 0 ? 'text-slate-900' : 'text-rose-600'
            }`}
          >
            ৳ {(totalIncome - totalExpense).toLocaleString()}
          </p>
        </div>
      </div>

      {/* Monthly Income vs Expense Recharts Visualization */}
      {!loading && entries.length > 0 && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-slate-900 flex items-center gap-2">
                {chartView === 'bar' ? (
                  <BarChart3 className="w-5 h-5 text-indigo-600" />
                ) : (
                  <PieChartIcon className="w-5 h-5 text-indigo-600" />
                )}
                মাসিক আয় বনাম ব্যয় তুলনা
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {chartView === 'bar'
                  ? 'প্রতি মাসের মোট আয় ও খরচের বার চার্ট'
                  : 'নির্বাচিত সময়ের আয় ও ব্যয়ের অনুপাত (পাই চার্ট)'}
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {chartView === 'pie' && monthlyData.length > 0 && (
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-medium bg-white"
                >
                  <option value="all">সর্বমোট (সব মাস)</option>
                  {monthlyData.map((m) => (
                    <option key={m.monthKey} value={m.monthKey}>
                      {m.month}
                    </option>
                  ))}
                </select>
              )}

              <div className="inline-flex gap-1 p-1 rounded-xl bg-slate-100">
                <button
                  type="button"
                  onClick={() => setChartView('bar')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    chartView === 'bar'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  বার চার্ট
                </button>
                <button
                  type="button"
                  onClick={() => setChartView('pie')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    chartView === 'pie'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <PieChartIcon className="w-3.5 h-3.5" />
                  পাই চার্ট
                </button>
              </div>
            </div>
          </div>

          <div className="h-72 w-full">
            {mounted && chartView === 'bar' && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData} margin={{ top: 10, right: 16, left: 4, bottom: 5 }}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={isDark ? '#334155' : '#e2e8f0'}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="month"
                    tick={{ fill: isDark ? '#94a3b8' : '#475569', fontSize: 12 }}
                    axisLine={{ stroke: isDark ? '#475569' : '#cbd5e1' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: isDark ? '#94a3b8' : '#475569', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v: number) => `৳${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`}
                  />
                  <Tooltip content={<LedgerChartTooltip />} />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                  <Bar
                    dataKey="income"
                    name="আয় (Income)"
                    fill="#059669"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={48}
                  />
                  <Bar
                    dataKey="expense"
                    name="ব্যয় (Expense)"
                    fill="#e11d48"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={48}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}

            {mounted && chartView === 'pie' && (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={95}
                    paddingAngle={4}
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<LedgerChartTooltip />} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      )}

      <form
        onSubmit={addEntry}
        className="bg-white rounded-2xl p-4 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-center"
      >
        <select
          value={type}
          onChange={(e) => handleTypeChange(e.target.value as 'income' | 'expense')}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          <option value="income">আয় (Income)</option>
          <option value="expense">ব্যয় (Expense)</option>
        </select>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as LedgerEntry['category'])}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          {type === 'income' ? (
            <>
              <option value="milk_sale">দুধ বিক্রি</option>
              <option value="cattle_sale">পশু বিক্রি</option>
              <option value="other">অন্যান্য আয়</option>
            </>
          ) : (
            <>
              <option value="feed">পশুখাদ্য</option>
              <option value="medicine">ওষুধ ও চিকিৎসা</option>
              <option value="labor">শ্রমিক / রাখাল</option>
              <option value="equipment">যন্ত্রপাতি</option>
              <option value="other">অন্যান্য ব্যয়</option>
            </>
          )}
        </select>
        <input
          type="text"
          placeholder="বিবরণ (যেমন: দুধ বিক্রি / খাদ্য ক্রয়)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
          className="lg:col-span-2 rounded-xl border border-slate-300 px-3 py-2 text-sm"
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={1}
            placeholder="পরিমাণ (৳)"
            value={amountBdt}
            onChange={(e) => setAmountBdt(e.target.value)}
            required
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            className="rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50"
        >
          {saving ? 'সেভ হচ্ছে...' : 'হিসাব যোগ করুন'}
        </button>
      </form>

      {loading ? (
        <p className="text-sm text-slate-500">তথ্য লোড হচ্ছে...</p>
      ) : entries.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center text-sm text-slate-500">
          এখনো কোনো আয়-ব্যয়ের হিসাব যোগ করা হয়নি।
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
          {entries.map((item) => (
            <div key={item.id} className="p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {item.type === 'income' ? (
                  <ArrowUpCircle className="w-5 h-5 text-emerald-600" />
                ) : (
                  <ArrowDownCircle className="w-5 h-5 text-rose-600" />
                )}
                <div>
                  <p className="font-semibold text-sm text-slate-900">{item.description}</p>
                  <p className="text-xs text-slate-500">
                    {item.date} • {CATEGORY_LABELS[item.category]}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <p
                  className={`font-bold text-sm ${
                    item.type === 'income' ? 'text-emerald-700' : 'text-rose-600'
                  }`}
                >
                  {item.type === 'income' ? '+' : '-'} ৳ {item.amountBdt.toLocaleString()}
                </p>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  className="text-slate-400 hover:text-rose-600"
                  title="মুছে ফেলুন"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
