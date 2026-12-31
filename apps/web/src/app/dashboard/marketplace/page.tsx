'use client';

import { useEffect, useState } from 'react';
import type { CattleBreed, CattlePurpose } from '@ekhamari/shared';
import { QrCode, MapPin, ShieldCheck, Phone, Search, Plus, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import {
  createCattleListing,
  listCattleListings,
  type CattleListingRecord,
} from '@/lib/firestore-service';

const INITIAL_LISTINGS: CattleListingRecord[] = [
  {
    id: 'm1',
    ownerId: 'seed',
    qrCodeId: 'EKH-HAAT-101',
    title: 'শুদ্ধ হলস্টেইন ফ্রিজিয়ান দুধেল গাভী',
    breed: 'friesian',
    purpose: 'dairy',
    ageMonths: 40,
    weightKg: 460,
    priceBdt: 195000,
    location: 'সাটুরিয়া, মানিকগঞ্জ',
    sellerName: 'মোল্লা ডেইরি ফার্ম',
    sellerPhone: '01711-000111',
    vaccinated: true,
    dailyMilkLiters: 18,
    createdAt: '2026-12-28',
  },
  {
    id: 'm2',
    ownerId: 'seed',
    qrCodeId: 'EKH-HAAT-102',
    title: 'ব্রাহমা ক্রস কোরবানি ষাঁড়',
    breed: 'brahma',
    purpose: 'beef',
    ageMonths: 30,
    weightKg: 540,
    priceBdt: 285000,
    location: 'শাহজাদপুর, সিরাজগঞ্জ',
    sellerName: 'পদ্মা এগ্রো ফার্ম',
    sellerPhone: '01812-222333',
    vaccinated: true,
    createdAt: '2026-12-29',
  },
  {
    id: 'm3',
    ownerId: 'seed',
    qrCodeId: 'EKH-HAAT-103',
    title: 'শাহীওয়াল সংকর বকনা বাছুর',
    breed: 'sahiwal',
    purpose: 'breeding',
    ageMonths: 18,
    weightKg: 245,
    priceBdt: 92000,
    location: 'ঈশ্বরদী, পাবনা',
    sellerName: 'রহমান ক্যাটল হাউজ',
    sellerPhone: '01915-444555',
    vaccinated: true,
    createdAt: '2026-12-30',
  },
];

const PURPOSE_LABELS: Record<CattlePurpose | 'all', string> = {
  all: 'সবগুলো',
  dairy: 'দুগ্ধ গাভী',
  beef: 'মোটাতাজা ষাঁড়',
  breeding: 'প্রজনন / বকনা',
};

export default function MarketplacePage() {
  const { user, profile } = useAuth();
  const ownerId = user?.uid ?? null;
  const [listings, setListings] = useState<CattleListingRecord[]>(INITIAL_LISTINGS);
  const [purpose, setPurpose] = useState<CattlePurpose | 'all'>('all');
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    void listCattleListings(ownerId, INITIAL_LISTINGS).then((loaded) => {
      if (active) setListings(loaded);
    });
    return () => {
      active = false;
    };
  }, [ownerId]);

  // New listing form state
  const [title, setTitle] = useState('');
  const [breed, setBreed] = useState<CattleBreed>('crossbred');
  const [newPurpose, setNewPurpose] = useState<CattlePurpose>('beef');
  const [weightKg, setWeightKg] = useState(350);
  const [priceBdt, setPriceBdt] = useState(145000);
  const [location, setLocation] = useState('');

  const filtered = listings.filter((item) => {
    const matchPurpose = purpose === 'all' || item.purpose === purpose;
    const matchSearch =
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.location.toLowerCase().includes(search.toLowerCase()) ||
      item.qrCodeId.toLowerCase().includes(search.toLowerCase());
    return matchPurpose && matchSearch;
  });

  async function handleAddListing(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !location.trim()) return;
    const nextNum = 100 + listings.length + 1;
    const created = await createCattleListing(
      ownerId,
      {
        ownerId: ownerId ?? 'local',
        qrCodeId: `EKH-HAAT-${nextNum}`,
        title: title.trim(),
        breed,
        purpose: newPurpose,
        ageMonths: 24,
        weightKg,
        priceBdt,
        location: location.trim(),
        sellerName: profile?.name || user?.displayName || 'আমার খামার',
        sellerPhone: profile?.phone || '01700-000000',
        vaccinated: true,
        createdAt: new Date().toISOString().slice(0, 10),
      },
      listings
    );
    setListings([created, ...listings]);
    setTitle('');
    setLocation('');
    setShowForm(false);
    setNotice(`"${created.title}" ডিজিটাল গরুর হাটে যুক্ত হয়েছে (QR: ${created.qrCodeId})।`);
    setTimeout(() => setNotice(''), 4000);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <QrCode className="w-6 h-6 text-indigo-600" />
            Digital Cattle Marketplace (ডিজিটাল গরুর হাট)
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            QR আইডি ও স্বাস্থ্য তথ্য যাচাইকৃত গবাদিপশু সরাসরি ক্রয়-বিক্রয় করুন
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors self-start"
        >
          <Plus className="w-4 h-4" />
          পশু বিক্রির বিজ্ঞাপন দিন
        </button>
      </div>

      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {notice}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleAddListing}
          className="bg-white rounded-2xl p-5 border border-indigo-200 grid grid-cols-1 sm:grid-cols-3 gap-3"
        >
          <input
            type="text"
            required
            placeholder="বিজ্ঞাপনের শিরোনাম (যেমন: দেশি ষাঁড়)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="sm:col-span-2 rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="text"
            required
            placeholder="অবস্থান (যেমন: মানিকগঞ্জ)"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <select
            value={breed}
            onChange={(e) => setBreed(e.target.value as CattleBreed)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="crossbred">সংকর জাত</option>
            <option value="friesian">ফ্রিজিয়ান</option>
            <option value="brahma">ব্রাহমা</option>
            <option value="sahiwal">শাহীওয়াল</option>
            <option value="local">দেশি</option>
          </select>
          <select
            value={newPurpose}
            onChange={(e) => setNewPurpose(e.target.value as CattlePurpose)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="beef">মোটাতাজা ষাঁড়</option>
            <option value="dairy">দুগ্ধ গাভী</option>
            <option value="breeding">প্রজনন / বকনা</option>
          </select>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min={50}
              value={weightKg}
              onChange={(e) => setWeightKg(Number(e.target.value) || 200)}
              placeholder="ওজন (কেজি)"
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="number"
              min={10000}
              value={priceBdt}
              onChange={(e) => setPriceBdt(Number(e.target.value) || 100000)}
              placeholder="দাম (টাকা)"
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="sm:col-span-3 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
          >
            বিজ্ঞাপন প্রকাশ করুন
          </button>
        </form>
      )}

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="QR আইডি, অবস্থান বা নাম দিয়ে খুঁজুন..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {(Object.keys(PURPOSE_LABELS) as (CattlePurpose | 'all')[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPurpose(p)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                purpose === p
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {PURPOSE_LABELS[p]}
            </button>
          ))}
        </div>
      </div>

      {/* Listings */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="bg-white rounded-2xl p-5 border border-slate-200 flex flex-col justify-between space-y-4"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                  {item.qrCodeId}
                </span>
                {item.vaccinated && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    টিকা সম্পন্ন
                  </span>
                )}
              </div>

              <h3 className="text-base font-bold text-slate-900 mt-3">{item.title}</h3>
              <p className="text-xs text-slate-600 mt-1">
                ওজন: <strong>{item.weightKg} কেজি</strong> • বয়স: {item.ageMonths} মাস
                {item.dailyMilkLiters ? ` • দুধ: ${item.dailyMilkLiters} লি./দিন` : ''}
              </p>
              <p className="text-xs text-slate-500 mt-2 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" />
                {item.sellerName} • {item.location}
              </p>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
              <p className="text-xl font-extrabold text-indigo-700">
                ৳ {item.priceBdt.toLocaleString()}
              </p>
              <a
                href={`tel:${item.sellerPhone}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
              >
                <Phone className="w-3.5 h-3.5" />
                যোগাযোগ
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
