'use client';

import { useEffect, useState } from 'react';
import {
  calculateDailyRation,
  type CattleBreed,
  type CattlePurpose,
  type RationResult,
} from '@ekhamari/shared';
import { Calculator, Droplets, Leaf, Wheat, Sparkles, Save, History } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { listRationLogs, saveRationLog, type SavedRationLog } from '@/lib/firestore-service';

export default function RationCalculatorPage() {
  const { user } = useAuth();
  const ownerId = user?.uid ?? null;
  const [weightKg, setWeightKg] = useState(400);
  const [ageMonths, setAgeMonths] = useState(36);
  const [breed, setBreed] = useState<CattleBreed>('crossbred');
  const [purpose, setPurpose] = useState<CattlePurpose>('dairy');
  const [dailyMilkLiters, setDailyMilkLiters] = useState(12);
  const [isPregnant, setIsPregnant] = useState(false);
  const [cattleTag, setCattleTag] = useState('');
  const [logs, setLogs] = useState<SavedRationLog[]>([]);
  const [saving, setSaving] = useState(false);

  const input = {
    weightKg,
    ageMonths,
    breed,
    purpose,
    dailyMilkLiters: purpose === 'dairy' ? dailyMilkLiters : 0,
    isPregnant,
  };

  const result: RationResult = calculateDailyRation(input);

  useEffect(() => {
    let active = true;
    listRationLogs(ownerId).then((items) => {
      if (active) setLogs(items);
    });
    return () => {
      active = false;
    };
  }, [ownerId]);

  async function handleSaveLog() {
    setSaving(true);
    try {
      const saved = await saveRationLog(
        ownerId,
        {
          ownerId: ownerId ?? 'local',
          cattleTag: cattleTag.trim() || undefined,
          input,
          result,
          createdAt: new Date().toISOString().slice(0, 10),
        },
        logs
      );
      setLogs([saved, ...logs]);
      setCattleTag('');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Calculator className="w-6 h-6 text-amber-600" />
          Smart Ration Calculator (স্মার্ট রেশন ক্যালকুলেটর)
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          পশুর ওজন, জাত, বয়স ও দুধ উৎপাদনের ভিত্তিতে বৈজ্ঞানিক পদ্ধতিতে দৈনিক খাদ্য তালিকা
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Input Form */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-200 space-y-4">
          <h2 className="font-bold text-slate-900">পশুর তথ্য দিন</h2>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              পশুর ট্যাগ নম্বর (সংরক্ষণের জন্য, ঐচ্ছিক)
            </label>
            <input
              type="text"
              placeholder="যেমন: TAG-101"
              value={cattleTag}
              onChange={(e) => setCattleTag(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              পশুর ওজন (কেজি)
            </label>
            <input
              type="number"
              min={50}
              max={1200}
              value={weightKg}
              onChange={(e) => setWeightKg(Number(e.target.value) || 50)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">বয়স (মাস)</label>
              <input
                type="number"
                min={3}
                max={240}
                value={ageMonths}
                onChange={(e) => setAgeMonths(Number(e.target.value) || 12)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">জাত (Breed)</label>
              <select
                value={breed}
                onChange={(e) => setBreed(e.target.value as CattleBreed)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="crossbred">সংকর জাত (Crossbred)</option>
                <option value="friesian">হলস্টেইন ফ্রিজিয়ান</option>
                <option value="sahiwal">শাহীওয়াল</option>
                <option value="brahma">ব্রাহমা</option>
                <option value="local">দেশি জাত</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">পালনের উদ্দেশ্য</label>
            <select
              value={purpose}
              onChange={(e) => setPurpose(e.target.value as CattlePurpose)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="dairy">দুগ্ধ উৎপাদন (Dairy)</option>
              <option value="beef">মোটাতাজাকরণ (Beef)</option>
              <option value="breeding">প্রজনন (Breeding)</option>
            </select>
          </div>

          {purpose === 'dairy' && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                দৈনিক দুধ উৎপাদন (লিটার)
              </label>
              <input
                type="number"
                min={0}
                max={60}
                step={0.5}
                value={dailyMilkLiters}
                onChange={(e) => setDailyMilkLiters(Number(e.target.value) || 0)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          )}

          <label className="flex items-center gap-2.5 pt-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isPregnant}
              onChange={(e) => setIsPregnant(e.target.checked)}
              className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
            />
            <span className="text-sm text-slate-700">পশুটি গর্ভবতী (Pregnant)</span>
          </label>

          <button
            type="button"
            onClick={handleSaveLog}
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 transition-colors"
          >
            <Save className="w-4 h-4" />
            {saving ? 'সংরক্ষণ হচ্ছে...' : 'এই হিসাবটি সংরক্ষণ করুন'}
          </button>
        </div>

        {/* Result Panel */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-gradient-to-br from-emerald-800 to-teal-900 text-white rounded-2xl p-5 sm:p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-emerald-200 text-xs font-medium uppercase tracking-wider">
                  দৈনিক মোট ড্রাই ম্যাটার (DM) চাহিদা
                </p>
                <p className="text-2xl sm:text-3xl font-extrabold mt-1">{result.dryMatterKg} কেজি / দিন</p>
              </div>
              <div className="sm:text-right">
                <p className="text-emerald-200 text-xs">আনুমানিক দৈনিক খরচ</p>
                <p className="text-xl sm:text-2xl font-bold text-amber-300">৳ {result.estimatedDailyCostBdt}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl p-4 border border-slate-200 flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Leaf className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-slate-500">কাঁচা ঘাস (Green Fodder)</p>
                <p className="text-lg font-bold text-slate-900">{result.greenFodderKg} কেজি</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-slate-200 flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                <Wheat className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-slate-500">শুকনো খড় (Dry Straw)</p>
                <p className="text-lg font-bold text-slate-900">{result.dryStrawKg} কেজি</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-slate-200 flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-slate-500">দানাদার খাদ্য (Concentrate)</p>
                <p className="text-lg font-bold text-slate-900">{result.concentrateKg} কেজি</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-slate-200 flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center">
                <Droplets className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-slate-500">পানি ও মিনারেল মিক্সচার</p>
                <p className="text-lg font-bold text-slate-900">
                  {result.waterLiters} লিটার + {result.mineralGrams} গ্রাম
                </p>
              </div>
            </div>
          </div>

          {result.notes.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-sm text-amber-900 space-y-1">
              <p className="font-bold">পরামর্শ:</p>
              {result.notes.map((n) => (
                <p key={n}>• {n}</p>
              ))}
            </div>
          )}

          {logs.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                <History className="w-4 h-4 text-emerald-600" />
                সংরক্ষিত হিসাবসমূহ ({logs.length})
              </h3>
              <div className="divide-y divide-slate-100">
                {logs.slice(0, 5).map((log) => (
                  <div key={log.id} className="py-2 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-semibold text-slate-800">
                        {log.cattleTag ? `${log.cattleTag} • ` : ''}
                        {log.input.weightKg} কেজি ({log.input.breed})
                      </span>
                      <span className="text-slate-500 ml-2">{log.createdAt}</span>
                    </div>
                    <span className="font-bold text-emerald-700">
                      DM {log.result.dryMatterKg} কেজি • ৳{log.result.estimatedDailyCostBdt}/দিন
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
