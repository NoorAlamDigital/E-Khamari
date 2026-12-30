'use client';

import { useEffect, useState } from 'react';
import type { LedgerEntry } from '@ekhamari/shared';
import { Wallet, ArrowUpCircle, ArrowDownCircle, Trash2 } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { createLedgerEntry, listLedger, removeLedgerEntry } from '@/lib/firestore-service';

const INITIAL_ENTRIES: LedgerEntry[] = [
  {
    id: 'l1',
    farmId: 'f1',
    ownerId: 'u1',
    type: 'income',
    category: 'milk_sale',
    amountBdt: 5200,
    description: 'দৈনিক দুধ বিক্রি (৮০ লিটার)',
    date: '2026-12-30',
  },
  {
    id: 'l2',
    farmId: 'f1',
    ownerId: 'u1',
    type: 'expense',
    category: 'feed',
    amountBdt: 3400,
    description: 'দানাদার খাদ্য ও খড় ক্রয়',
    date: '2026-12-30',
  },
];

export default function LedgerPage() {
  const { user } = useAuth();
  const ownerId = user?.uid ?? null;
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [type, setType] = useState<'income' | 'expense'>('income');
  const [amountBdt, setAmountBdt] = useState('');
  const [description, setDescription] = useState('');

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
          category: type === 'income' ? 'milk_sale' : 'feed',
          amountBdt: amount,
          description: description.trim(),
          date: new Date().toISOString().slice(0, 10),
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
          খামারের প্রতিদিনের আয় ও খরচের হিসাব
          {ownerId ? ' (Firestore-এ সেভ হচ্ছে)' : ' (ব্রাউজার লোকাল স্টোরেজে সেভ হচ্ছে)'}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-slate-200">
          <p className="text-xs text-slate-500">মোট আয়</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1">৳ {totalIncome}</p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200">
          <p className="text-xs text-slate-500">মোট ব্যয়</p>
          <p className="text-2xl font-bold text-rose-600 mt-1">৳ {totalExpense}</p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200">
          <p className="text-xs text-slate-500">নিট ব্যালেন্স</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">৳ {totalIncome - totalExpense}</p>
        </div>
      </div>

      <form
        onSubmit={addEntry}
        className="bg-white rounded-2xl p-4 border border-slate-200 flex flex-col sm:flex-row gap-3"
      >
        <select
          value={type}
          onChange={(e) => setType(e.target.value as 'income' | 'expense')}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          <option value="income">আয় (Income)</option>
          <option value="expense">ব্যয় (Expense)</option>
        </select>
        <input
          type="text"
          placeholder="বিবরণ (যেমন: দুধ বিক্রি / খাদ্য ক্রয়)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
          className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          type="number"
          min={1}
          placeholder="টাকার পরিমাণ"
          value={amountBdt}
          onChange={(e) => setAmountBdt(e.target.value)}
          required
          className="w-full sm:w-40 rounded-xl border border-slate-300 px-3 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50"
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
                  <p className="text-xs text-slate-500">{item.date}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <p
                  className={`font-bold text-sm ${
                    item.type === 'income' ? 'text-emerald-700' : 'text-rose-600'
                  }`}
                >
                  {item.type === 'income' ? '+' : '-'} ৳ {item.amountBdt}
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
