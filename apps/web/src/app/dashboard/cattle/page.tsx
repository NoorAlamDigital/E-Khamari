'use client';

import { useEffect, useState } from 'react';
import type { CattleBreed, CattleProfile } from '@ekhamari/shared';
import { QrCode, Plus, HeartPulse, Trash2 } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { createCattle, listCattle, removeCattle } from '@/lib/firestore-service';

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

export default function CattlePage() {
  const { user } = useAuth();
  const ownerId = user?.uid ?? null;
  const [cattleList, setCattleList] = useState<CattleProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [tagNumber, setTagNumber] = useState('');
  const [weightKg, setWeightKg] = useState(350);
  const [breed, setBreed] = useState<CattleBreed>('crossbred');

  useEffect(() => {
    let active = true;
    setLoading(true);
    listCattle(ownerId, ownerId ? [] : INITIAL_CATTLE)
      .then((items) => {
        if (active) setCattleList(items);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [ownerId]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!tagNumber.trim()) return;
    setSaving(true);
    try {
      const nextIdx = cattleList.length + 1;
      const now = new Date().toISOString().slice(0, 10);
      const created = await createCattle(
        ownerId,
        {
          farmId: ownerId ? `farm_${ownerId}` : 'f1',
          ownerId: ownerId ?? 'local',
          qrCodeId: `EKH-2026-${String(nextIdx).padStart(3, '0')}`,
          tagNumber: tagNumber.trim().toUpperCase(),
          name: name.trim() || undefined,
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
      setCattleList([created, ...cattleList]);
      setName('');
      setTagNumber('');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    await removeCattle(ownerId, id, cattleList);
    setCattleList(cattleList.filter((c) => c.id !== id));
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">পশুর ডিজিটাল প্রোফাইল ও QR</h1>
        <p className="text-sm text-slate-600 mt-1">
          প্রতিটি গবাদিপশুর ট্যাগ নম্বর, QR কোড, ওজন ও স্বাস্থ্য অবস্থা সংরক্ষণ করুন
          {ownerId ? ' (Firestore-এ সেভ হচ্ছে)' : ' (ব্রাউজার লোকাল স্টোরেজে সেভ হচ্ছে)'}
        </p>
      </div>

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
          {cattleList.map((c) => (
            <div
              key={c.id}
              className="bg-white rounded-2xl p-5 border border-slate-200 flex items-start justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    {c.tagNumber}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                    <HeartPulse className="w-3.5 h-3.5" />
                    সুস্থ
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 mt-2">
                  {c.name ? `${c.name} (${c.breed})` : c.breed}
                </h3>
                <p className="text-sm text-slate-600 mt-1">
                  ওজন: <strong>{c.weightKg} কেজি</strong> • বয়স: {c.ageMonths} মাস
                  {c.dailyMilkLiters ? ` • দুধ: ${c.dailyMilkLiters} লি./দিন` : ''}
                </p>
                <button
                  type="button"
                  onClick={() => handleDelete(c.id)}
                  className="mt-3 inline-flex items-center gap-1 text-xs text-rose-600 hover:text-rose-700"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  মুছে ফেলুন
                </button>
              </div>
              <div className="text-center p-2.5 rounded-xl bg-slate-50 border border-slate-200 shrink-0">
                <QrCode className="w-10 h-10 text-slate-800 mx-auto" />
                <p className="text-[10px] font-mono text-slate-500 mt-1">{c.qrCodeId}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
