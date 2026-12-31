'use client';

import { useEffect, useRef, useState } from 'react';
import type { EquipmentCategory, EquipmentItem } from '@ekhamari/shared';
import { Wrench, MapPin, ShieldCheck, Search, ShoppingCart, CheckCircle2 } from 'lucide-react';
import { InventoryStockPanel } from '@/components/inventory-stock-panel';
import { useInventoryAlerts } from '@/lib/inventory-context';
import { useAuth } from '@/lib/auth-context';
import {
  createEquipmentOrder,
  listEquipmentOrders,
  type EquipmentOrderRecord,
} from '@/lib/firestore-service';

const INITIAL_EQUIPMENT: EquipmentItem[] = [
  {
    id: 'eq1',
    name: 'ইলেকট্রিক সিঙ্গেল বাকেট মিল্কিং মেশিন',
    category: 'milking',
    sellerName: 'অ্যাগ্রো টেক বাংলাদেশ',
    location: 'ঢাকা',
    priceBdt: 38500,
    warrantyMonths: 12,
    inStock: true,
    description: 'দৈনিক ১০–১৫টি গাভী দোহনের উপযোগী, স্টেইনলেস স্টিল ক্যান ও কম শব্দযুক্ত মোটর।',
  },
  {
    id: 'eq2',
    name: 'হেভি ডিউটি চাফ কাটার মেশিন (৩ HP)',
    category: 'chaff_cutter',
    sellerName: 'কৃষি যন্ত্র ভান্ডার',
    location: 'বগুড়া',
    priceBdt: 24500,
    warrantyMonths: 12,
    inStock: true,
    description: 'কাঁচা ঘাস ও শুকনো খড় দ্রুত কাটার জন্য ৪-ব্লেড হাই-কার্বন স্টিল কাটার।',
  },
  {
    id: 'eq3',
    name: 'রাবার ক্যাটল ম্যাট (৬ × ৪ ফুট)',
    category: 'mat',
    sellerName: 'সেফ ফার্ম সাপ্লাই',
    location: 'মানিকগঞ্জ',
    priceBdt: 2650,
    warrantyMonths: 24,
    inStock: true,
    description: 'অ্যান্টি-স্লিপ ওয়াটারপ্রুফ ম্যাট, গবাদিপশুর পায়ের সুরক্ষা ও আরামের জন্য।',
  },
  {
    id: 'eq4',
    name: 'সোলার ওয়াটার পাম্প সেট (১ HP)',
    category: 'pump',
    sellerName: 'গ্রিন এনার্জি সলিউশন',
    location: 'যশোর',
    priceBdt: 32000,
    warrantyMonths: 18,
    inStock: true,
    description: 'খামারে নিরবচ্ছিন্ন পরিষ্কার পানি সরবরাহের জন্য বিদ্যুৎ-সাশ্রয়ী পাম্প।',
  },
];

const CATEGORY_LABELS: Record<EquipmentCategory | 'all', string> = {
  all: 'সবগুলো',
  milking: 'মিল্কিং মেশিন',
  chaff_cutter: 'চাফ কাটার',
  mat: 'ক্যাটল ম্যাট',
  pump: 'ওয়াটার পাম্প',
  cooling: 'কুলিং সিস্টেম',
  other: 'অন্যান্য',
};

interface OrderItem {
  id: string;
  name: string;
  priceBdt: number;
  date: string;
}

export default function EquipmentPage() {
  const { user } = useAuth();
  const ownerId = user?.uid ?? null;
  const { restockMatchingName } = useInventoryAlerts();
  const [category, setCategory] = useState<EquipmentCategory | 'all'>('all');
  const [search, setSearch] = useState('');
  const [orders, setOrders] = useState<EquipmentOrderRecord[]>([]);
  const [notice, setNotice] = useState('');
  const noticeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    void listEquipmentOrders(ownerId).then((loaded) => {
      if (active) setOrders(loaded);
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

  function flashNotice(message: string) {
    setNotice(message);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => setNotice(''), 4000);
  }

  const filtered = INITIAL_EQUIPMENT.filter((item) => {
    const matchCat = category === 'all' || item.category === category;
    const matchSearch =
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.sellerName.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  function placeOrder(item: EquipmentItem) {
    const orderCode = `ORD-${Date.now().toString().slice(-5)}`;
    void createEquipmentOrder(
      ownerId,
      {
        ownerId: ownerId ?? 'local',
        orderCode,
        itemId: item.id,
        name: item.name,
        priceBdt: item.priceBdt,
        status: 'pending',
        date: new Date().toISOString().slice(0, 10),
      },
      orders
    ).then((created) => setOrders((prev) => [created, ...prev]));
    void restockMatchingName('equipment', item.name, 1).then((restocked) => {
      flashNotice(
        restocked
          ? `"${item.name}"-এর অর্ডার রিকোয়েস্ট পাঠানো হয়েছে এবং ইনভেন্টরি স্টক +১ আপডেট হয়েছে।`
          : `"${item.name}"-এর অর্ডার রিকোয়েস্ট পাঠানো হয়েছে।`
      );
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Wrench className="w-6 h-6 text-teal-600" />
          Farm Equipment Marketplace (খামারি ইকুইপমেন্টস)
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          আধুনিক খামারের যন্ত্রপাতি ও সরঞ্জাম তুলনা করুন এবং সরাসরি অর্ডার রিকোয়েস্ট পাঠান
        </p>
      </div>

      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {notice}
        </div>
      )}

      {/* Equipment Inventory & Low Stock Alerts */}
      <InventoryStockPanel scope="equipment" id="inventory-stock" />

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="যন্ত্রপাতি বা বিক্রেতার নাম খুঁজুন..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {(['all', 'milking', 'chaff_cutter', 'mat', 'pump'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                category === cat
                  ? 'bg-teal-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>
      </div>

      {/* Equipment Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="bg-white rounded-2xl p-5 border border-slate-200 flex flex-col justify-between space-y-4"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-teal-50 text-teal-700">
                  {CATEGORY_LABELS[item.category]}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {item.warrantyMonths} মাস ওয়ারেন্টি
                </span>
              </div>

              <h3 className="text-base font-bold text-slate-900 mt-2">{item.name}</h3>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{item.description}</p>
              <p className="text-xs text-slate-500 mt-2 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" />
                {item.sellerName} • {item.location}
              </p>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <p className="text-xl font-extrabold text-slate-900">৳ {item.priceBdt.toLocaleString()}</p>
              <button
                type="button"
                onClick={() => placeOrder(item)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 transition-colors"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                অর্ডার করুন
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Recent Orders */}
      {orders.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            সাম্প্রতিক অর্ডার রিকোয়েস্ট ({orders.length})
          </h2>
          <div className="divide-y divide-slate-100">
            {orders.map((o) => (
              <div key={o.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <span className="font-mono font-bold text-teal-700 mr-2">{o.orderCode}</span>
                  <span className="font-semibold text-slate-800">{o.name}</span>
                  <span className="text-slate-500 ml-2">{o.date}</span>
                </div>
                <span className="font-bold text-slate-900">৳ {o.priceBdt.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
