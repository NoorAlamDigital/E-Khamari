'use client';

import { useEffect, useRef, useState } from 'react';
import type { FeedCategory, FeedProduct } from '@ekhamari/shared';
import { ShoppingBag, Users, MapPin, CheckCircle2, Search } from 'lucide-react';
import { GroupBuyCalculator } from '@/components/group-buy-calculator';
import { InventoryStockPanel } from '@/components/inventory-stock-panel';
import { useInventoryAlerts } from '@/lib/inventory-context';
import { useAuth } from '@/lib/auth-context';
import {
  createGroupBuyBooking,
  listGroupBuyBookings,
  type GroupBuyBooking,
} from '@/lib/firestore-service';

const INITIAL_FEEDS: FeedProduct[] = [
  {
    id: 'f1',
    name: 'প্রিমিয়াম ডেইরি ফিড (২৫ কেজি বস্তা)',
    category: 'concentrate',
    supplierName: 'সুবাহ এগ্রো ফিডস',
    supplierLocation: 'মানিকগঞ্জ',
    unit: 'বস্তা (২৫ কেজি)',
    regularPriceBdt: 1350,
    groupBuyPriceBdt: 1180,
    minGroupQty: 50,
    joinedQty: 38,
    deadline: '২০২৭-০১-০৫',
    inStock: true,
  },
  {
    id: 'f2',
    name: 'বিফ ফ্যাটেনিং দানাদার ফিড (৫০ কেজি)',
    category: 'concentrate',
    supplierName: 'নূরানি ক্যাটল নিউট্রিশন',
    supplierLocation: 'সিরাজগঞ্জ',
    unit: 'বস্তা (৫০ কেজি)',
    regularPriceBdt: 2550,
    groupBuyPriceBdt: 2290,
    minGroupQty: 40,
    joinedQty: 27,
    deadline: '২০২৭-০১-০৭',
    inStock: true,
  },
  {
    id: 'f3',
    name: 'ক্যালসিয়াম ও মিনারেল প্রিমিক্স (৫ কেজি)',
    category: 'mineral',
    supplierName: 'SFAS Agro Products',
    supplierLocation: 'ঢাকা',
    unit: 'প্যাকেট (৫ কেজি)',
    regularPriceBdt: 850,
    groupBuyPriceBdt: 720,
    minGroupQty: 30,
    joinedQty: 22,
    deadline: '২০২৭-০১-০৪',
    inStock: true,
  },
  {
    id: 'f4',
    name: 'উন্নত সাইলেজ বেল (৪০ কেজি)',
    category: 'fodder',
    supplierName: 'গ্রিন ভ্যালি ফডার',
    supplierLocation: 'পাবনা',
    unit: 'বেল (৪০ কেজি)',
    regularPriceBdt: 480,
    groupBuyPriceBdt: 390,
    minGroupQty: 100,
    joinedQty: 74,
    deadline: '২০২৭-০১-০৬',
    inStock: true,
  },
];

const CATEGORY_LABELS: Record<FeedCategory | 'all', string> = {
  all: 'সবগুলো',
  concentrate: 'দানাদার খাদ্য',
  mineral: 'মিনারেল প্রিমিক্স',
  fodder: 'সাইলেজ / কাঁচা ঘাস',
  supplement: 'সাপ্লিমেন্ট',
};

export default function FeedsPage() {
  const { user } = useAuth();
  const ownerId = user?.uid ?? null;
  const { restockMatchingName, restockMatchingBatch } = useInventoryAlerts();
  const [feeds, setFeeds] = useState<FeedProduct[]>(INITIAL_FEEDS);
  const [bookings, setBookings] = useState<GroupBuyBooking[]>([]);
  const [category, setCategory] = useState<FeedCategory | 'all'>('all');
  const [search, setSearch] = useState('');
  const [joinedIds, setJoinedIds] = useState<Record<string, number>>({});
  const [notice, setNotice] = useState('');
  const noticeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    void listGroupBuyBookings(ownerId).then((loaded) => {
      if (!active) return;
      setBookings(loaded);
      const counts: Record<string, number> = {};
      for (const b of loaded) {
        counts[b.feedId] = (counts[b.feedId] ?? 0) + b.quantity;
      }
      setJoinedIds(counts);
      setFeeds(
        INITIAL_FEEDS.map((f) => ({
          ...f,
          joinedQty: f.joinedQty + (counts[f.id] ?? 0),
        }))
      );
    });
    return () => {
      active = false;
    };
  }, [ownerId]);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  function flashNotice(message: string, ms = 4500) {
    setNotice(message);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => setNotice(''), ms);
  }

  const filtered = feeds.filter((f) => {
    const matchCat = category === 'all' || f.category === category;
    const matchSearch =
      f.name.toLowerCase().includes(search.toLowerCase()) ||
      f.supplierName.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  function joinGroupBuy(id: string, qty = 2) {
    setFeeds((prev) =>
      prev.map((f) =>
        f.id === id ? { ...f, joinedQty: f.joinedQty + qty } : f
      )
    );
    setJoinedIds((prev) => ({ ...prev, [id]: (prev[id] ?? 0) + qty }));
    const item = feeds.find((f) => f.id === id);
    if (item) {
      void createGroupBuyBooking(
        ownerId,
        {
          ownerId: ownerId ?? 'local',
          feedId: item.id,
          feedName: item.name,
          unit: item.unit,
          quantity: qty,
          unitPriceBdt: item.groupBuyPriceBdt,
          totalBdt: item.groupBuyPriceBdt * qty,
          bookedAt: new Date().toISOString().slice(0, 10),
        },
        bookings
      ).then((created) => setBookings((prev) => [created, ...prev]));
      void restockMatchingName('feed', item.name, qty).then((restocked) => {
        flashNotice(
          restocked
            ? `"${item.name}"-এর যৌথ ক্রয়ে ${qty} ${item.unit} বুকিং যুক্ত ও ইনভেন্টরি স্টক আপডেট হয়েছে।`
            : `"${item.name}"-এর যৌথ ক্রয়ে ${qty} ${item.unit} বুকিং যুক্ত হয়েছে।`,
          4000
        );
      });
    }
  }

  function applyCalculatedOrder(lines: Array<{ feedId: string; qty: number }>) {
    if (lines.length === 0) return;
    const qtyById = new Map(lines.map((l) => [l.feedId, l.qty]));
    const batchEntries: Array<{ name: string; qty: number }> = [];
    for (const line of lines) {
      const feed = feeds.find((f) => f.id === line.feedId);
      if (feed && line.qty > 0) {
        batchEntries.push({ name: feed.name, qty: line.qty });
      }
    }

    setFeeds((prev) =>
      prev.map((f) => {
        const addQty = qtyById.get(f.id);
        return addQty ? { ...f, joinedQty: f.joinedQty + addQty } : f;
      })
    );
    setJoinedIds((prev) => {
      const next = { ...prev };
      for (const line of lines) {
        next[line.feedId] = (next[line.feedId] ?? 0) + line.qty;
      }
      return next;
    });
    const totalUnits = lines.reduce((sum, l) => sum + l.qty, 0);
    for (const line of lines) {
      const feed = feeds.find((f) => f.id === line.feedId);
      if (feed && line.qty > 0) {
        void createGroupBuyBooking(
          ownerId,
          {
            ownerId: ownerId ?? 'local',
            feedId: feed.id,
            feedName: feed.name,
            unit: feed.unit,
            quantity: line.qty,
            unitPriceBdt: feed.groupBuyPriceBdt,
            totalBdt: feed.groupBuyPriceBdt * line.qty,
            bookedAt: new Date().toISOString().slice(0, 10),
          },
          bookings
        ).then((created) => setBookings((prev) => [created, ...prev]));
      }
    }
    void restockMatchingBatch('feed', batchEntries).then(({ matchedCount }) => {
      flashNotice(
        matchedCount > 0
          ? `ক্যালকুলেটরের হিসাব অনুযায়ী ${lines.length}টি পণ্যের মোট ${totalUnits} ইউনিট যৌথ ক্রয়ে যুক্ত ও ${matchedCount}টি ইনভেন্টরি আইটেমের স্টক আপডেট হয়েছে।`
          : `ক্যালকুলেটরের হিসাব অনুযায়ী ${lines.length}টি পণ্যের মোট ${totalUnits} ইউনিট যৌথ ক্রয়ে যুক্ত হয়েছে।`,
        5000
      );
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <ShoppingBag className="w-6 h-6 text-emerald-600" />
          Animal Feed & Group Buying (পশুখাদ্য ও যৌথ ক্রয়)
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          খামারিরা একসাথে অর্ডার করে পাইকারি দামে মানসম্মত পশুখাদ্য সংগ্রহ করুন
        </p>
      </div>

      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {notice}
        </div>
      )}

      {/* Feed Inventory & Low Stock Alerts */}
      <InventoryStockPanel scope="feed" id="inventory-stock" />

      {/* Interactive Group Buying Cost Calculator */}
      <GroupBuyCalculator feeds={feeds} onApplyOrder={applyCalculatedOrder} />

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="খাদ্য বা সরবরাহকারীর নাম খুঁজুন..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {(Object.keys(CATEGORY_LABELS) as (FeedCategory | 'all')[]).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                category === cat
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>
      </div>

      {/* Feed Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filtered.map((item) => {
          const progress = Math.min(100, Math.round((item.joinedQty / item.minGroupQty) * 100));
          const savings = item.regularPriceBdt - item.groupBuyPriceBdt;
          const myQty = joinedIds[item.id] ?? 0;

          return (
            <div
              key={item.id}
              className="bg-white rounded-2xl p-5 border border-slate-200 flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                      {CATEGORY_LABELS[item.category]}
                    </span>
                    <h3 className="text-base font-bold text-slate-900 mt-2">{item.name}</h3>
                  </div>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 shrink-0">
                    সাশ্রয় ৳{savings}
                  </span>
                </div>

                <p className="text-xs text-slate-500 mt-1.5 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {item.supplierName} • {item.supplierLocation}
                </p>

                <div className="mt-4 flex items-baseline gap-3">
                  <span className="text-2xl font-extrabold text-emerald-700">
                    ৳ {item.groupBuyPriceBdt}
                  </span>
                  <span className="text-sm text-slate-400 line-through">
                    ৳ {item.regularPriceBdt}
                  </span>
                  <span className="text-xs text-slate-500">/ {item.unit}</span>
                </div>

                {/* Group Buy Progress */}
                <div className="mt-4 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700 flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-emerald-600" />
                      বুক হয়েছে: {item.joinedQty} / {item.minGroupQty}
                    </span>
                    <span className="text-slate-500">শেষ তারিখ: {item.deadline}</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full transition-all"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <span className="text-xs text-slate-600">
                  {myQty > 0 ? `আপনার বুকিং: ${myQty}টি` : 'সর্বনিম্ন ২ ইউনিট বুকিং'}
                </span>
                <button
                  type="button"
                  onClick={() => joinGroupBuy(item.id, 2)}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition-colors"
                >
                  যৌথ ক্রয়ে যোগ দিন (+২)
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
