'use client';

import { useMemo, useState } from 'react';
import {
  calculateDailyRation,
  type CattleBreed,
  type CattlePurpose,
  type FeedProduct,
} from '@ekhamari/shared';
import {
  Calculator,
  CheckCircle2,
  Minus,
  Package,
  Plus,
  ShoppingCart,
  Sparkles,
} from 'lucide-react';

export interface CalculatedOrderLine {
  feedId: string;
  feedName: string;
  unit: string;
  qty: number;
  requiredKg: number;
  unitWeightKg: number;
  regularCost: number;
  groupCost: number;
  savings: number;
  remainingForMoq: number;
}

interface GroupBuyCalculatorProps {
  feeds: FeedProduct[];
  onApplyOrder: (lines: Array<{ feedId: string; qty: number }>) => void;
}

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

function toBn(val: number | string): string {
  return String(val).replace(/\d/g, (ch) => BN_DIGITS[Number(ch)] ?? ch);
}

function formatBdt(amount: number): string {
  return `৳ ${Math.round(amount).toLocaleString('en-US')}`;
}

function inferUnitWeightKg(feed: FeedProduct): number {
  const match = feed.unit.match(/(\d+(?:\.\d+)?)\s*কেজি/);
  if (match) return Number(match[1]);
  const bnMatch = feed.unit.match(/([০-৯]+)\s*কেজি/);
  if (bnMatch) {
    const ascii = bnMatch[1].replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));
    const parsed = Number(ascii);
    if (parsed > 0) return parsed;
  }
  if (feed.id === 'f1') return 25;
  if (feed.id === 'f2') return 50;
  if (feed.id === 'f3') return 5;
  if (feed.id === 'f4') return 40;
  return 25;
}

export function GroupBuyCalculator({ feeds, onApplyOrder }: GroupBuyCalculatorProps) {
  const concentrateFeeds = useMemo(
    () => feeds.filter((f) => f.category === 'concentrate'),
    [feeds]
  );
  const mineralFeed = useMemo(
    () => feeds.find((f) => f.category === 'mineral') ?? null,
    [feeds]
  );
  const fodderFeed = useMemo(
    () => feeds.find((f) => f.category === 'fodder') ?? null,
    [feeds]
  );

  const [cattleCount, setCattleCount] = useState(10);
  const [durationDays, setDurationDays] = useState(30);
  const [avgWeightKg, setAvgWeightKg] = useState(400);
  const [breed, setBreed] = useState<CattleBreed>('crossbred');
  const [purpose, setPurpose] = useState<CattlePurpose>('dairy');
  const [avgMilkLiters, setAvgMilkLiters] = useState(12);
  const [isPregnant, setIsPregnant] = useState(false);

  const [selectedConcentrateId, setSelectedConcentrateId] = useState(
    () => concentrateFeeds[0]?.id ?? 'f1'
  );
  const [includeMineral, setIncludeMineral] = useState(true);
  const [includeFodder, setIncludeFodder] = useState(true);

  const dailyRation = useMemo(
    () =>
      calculateDailyRation({
        weightKg: Math.max(50, avgWeightKg || 50),
        ageMonths: 36,
        breed,
        purpose,
        dailyMilkLiters: purpose === 'dairy' ? Math.max(0, avgMilkLiters || 0) : 0,
        isPregnant,
      }),
    [avgWeightKg, breed, purpose, avgMilkLiters, isPregnant]
  );

  const calculation = useMemo(() => {
    const safeCount = Math.max(1, Math.min(500, Math.round(cattleCount || 1)));
    const safeDays = Math.max(1, Math.min(180, Math.round(durationDays || 1)));
    const herdDays = safeCount * safeDays;

    const lines: CalculatedOrderLine[] = [];

    const activeConcentrate =
      concentrateFeeds.find((f) => f.id === selectedConcentrateId) ?? concentrateFeeds[0];
    if (activeConcentrate) {
      const unitWeightKg = inferUnitWeightKg(activeConcentrate);
      const requiredKg = Number((dailyRation.concentrateKg * herdDays).toFixed(1));
      const qty = Math.max(1, Math.ceil(requiredKg / unitWeightKg));
      const regularCost = qty * activeConcentrate.regularPriceBdt;
      const groupCost = qty * activeConcentrate.groupBuyPriceBdt;
      lines.push({
        feedId: activeConcentrate.id,
        feedName: activeConcentrate.name,
        unit: activeConcentrate.unit,
        qty,
        requiredKg,
        unitWeightKg,
        regularCost,
        groupCost,
        savings: regularCost - groupCost,
        remainingForMoq: Math.max(0, activeConcentrate.minGroupQty - activeConcentrate.joinedQty),
      });
    }

    if (includeMineral && mineralFeed) {
      const unitWeightKg = inferUnitWeightKg(mineralFeed);
      const requiredKg = Number(((dailyRation.mineralGrams / 1000) * herdDays).toFixed(1));
      const qty = Math.max(1, Math.ceil(requiredKg / unitWeightKg));
      const regularCost = qty * mineralFeed.regularPriceBdt;
      const groupCost = qty * mineralFeed.groupBuyPriceBdt;
      lines.push({
        feedId: mineralFeed.id,
        feedName: mineralFeed.name,
        unit: mineralFeed.unit,
        qty,
        requiredKg,
        unitWeightKg,
        regularCost,
        groupCost,
        savings: regularCost - groupCost,
        remainingForMoq: Math.max(0, mineralFeed.minGroupQty - mineralFeed.joinedQty),
      });
    }

    if (includeFodder && fodderFeed) {
      const unitWeightKg = inferUnitWeightKg(fodderFeed);
      const requiredKg = Number((dailyRation.greenFodderKg * herdDays).toFixed(1));
      const qty = Math.max(1, Math.ceil(requiredKg / unitWeightKg));
      const regularCost = qty * fodderFeed.regularPriceBdt;
      const groupCost = qty * fodderFeed.groupBuyPriceBdt;
      lines.push({
        feedId: fodderFeed.id,
        feedName: fodderFeed.name,
        unit: fodderFeed.unit,
        qty,
        requiredKg,
        unitWeightKg,
        regularCost,
        groupCost,
        savings: regularCost - groupCost,
        remainingForMoq: Math.max(0, fodderFeed.minGroupQty - fodderFeed.joinedQty),
      });
    }

    const totalRegular = lines.reduce((sum, l) => sum + l.regularCost, 0);
    const totalGroup = lines.reduce((sum, l) => sum + l.groupCost, 0);
    const totalSavings = totalRegular - totalGroup;
    const savingsPct = totalRegular > 0 ? Math.round((totalSavings / totalRegular) * 100) : 0;
    const perCattleGroupCost = Math.round(totalGroup / safeCount);
    const perCattlePerDay = Math.round(totalGroup / herdDays);

    return {
      safeCount,
      safeDays,
      lines,
      totalRegular,
      totalGroup,
      totalSavings,
      savingsPct,
      perCattleGroupCost,
      perCattlePerDay,
    };
  }, [
    cattleCount,
    durationDays,
    concentrateFeeds,
    selectedConcentrateId,
    includeMineral,
    mineralFeed,
    includeFodder,
    fodderFeed,
    dailyRation,
  ]);

  function handlePurposeChange(next: CattlePurpose) {
    setPurpose(next);
    if (next === 'beef') {
      const fatteningFeed = concentrateFeeds.find((f) => f.id === 'f2');
      if (fatteningFeed) setSelectedConcentrateId(fatteningFeed.id);
    } else {
      const dairyFeed = concentrateFeeds.find((f) => f.id === 'f1');
      if (dairyFeed) setSelectedConcentrateId(dairyFeed.id);
    }
  }

  function handleApplyCalculatedOrder() {
    if (calculation.lines.length === 0) return;
    onApplyOrder(calculation.lines.map((l) => ({ feedId: l.feedId, qty: l.qty })));
  }

  return (
    <section
      id="group-buy-calculator"
      className="bg-white rounded-2xl border border-emerald-200 shadow-xs overflow-hidden"
    >
      {/* Header */}
      <div className="bg-gradient-to-r from-emerald-700 to-teal-700 text-white px-5 py-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold">
              যৌথ ক্রয় খরচ ক্যালকুলেটর (Group Buying Estimator)
            </h2>
            <p className="text-xs text-emerald-100">
              গরুর সংখ্যা ও দৈনিক রেশন চাহিদা অনুযায়ী মোট বস্তা, খরচ ও সাশ্রয়ের হিসাব করুন
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white/15 text-white self-start sm:self-auto">
          <Sparkles className="w-3.5 h-3.5" />
          স্বয়ংক্রিয় রেশন ইঞ্জিন
        </span>
      </div>

      <div className="p-5 sm:p-6 grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left: Input Controls */}
        <div className="xl:col-span-7 space-y-5">
          {/* Cattle Count & Duration */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="calc-cattle-count"
                  className="text-xs font-bold text-slate-700"
                >
                  গরুর সংখ্যা
                </label>
                <span className="text-xs font-extrabold text-emerald-700">
                  {toBn(calculation.safeCount)}টি পশু
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="গরুর সংখ্যা কমান"
                  onClick={() => setCattleCount((c) => Math.max(1, c - 1))}
                  className="w-8 h-8 rounded-lg border border-slate-300 bg-white flex items-center justify-center text-slate-700 hover:bg-slate-100"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <input
                  id="calc-cattle-count"
                  type="number"
                  min={1}
                  max={500}
                  value={cattleCount}
                  onChange={(e) => setCattleCount(Number(e.target.value) || 1)}
                  className="flex-1 text-center font-bold rounded-lg border border-slate-300 px-2 py-1.5 text-sm bg-white"
                />
                <button
                  type="button"
                  aria-label="গরুর সংখ্যা বাড়ান"
                  onClick={() => setCattleCount((c) => Math.min(500, c + 1))}
                  className="w-8 h-8 rounded-lg border border-slate-300 bg-white flex items-center justify-center text-slate-700 hover:bg-slate-100"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              <input
                type="range"
                min={1}
                max={100}
                value={Math.min(100, calculation.safeCount)}
                onChange={(e) => setCattleCount(Number(e.target.value))}
                className="w-full accent-emerald-600"
              />
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="calc-duration-days"
                  className="text-xs font-bold text-slate-700"
                >
                  মজুদ / অর্ডারের মেয়াদ
                </label>
                <span className="text-xs font-extrabold text-emerald-700">
                  {toBn(calculation.safeDays)} দিন
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {[7, 15, 30].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDurationDays(d)}
                    className={`py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      durationDays === d
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {toBn(d)} দিন
                  </button>
                ))}
              </div>
              <input
                id="calc-duration-days"
                type="number"
                min={1}
                max={180}
                value={durationDays}
                onChange={(e) => setDurationDays(Number(e.target.value) || 1)}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs bg-white"
                placeholder="কাস্টম দিন (১–১৮০)"
              />
            </div>
          </div>

          {/* Ration Parameters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                পালনের উদ্দেশ্য
              </label>
              <select
                value={purpose}
                onChange={(e) => handlePurposeChange(e.target.value as CattlePurpose)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
              >
                <option value="dairy">দুগ্ধ উৎপাদন</option>
                <option value="beef">মোটাতাজাকরণ</option>
                <option value="breeding">প্রজনন</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                গরুর জাত
              </label>
              <select
                value={breed}
                onChange={(e) => setBreed(e.target.value as CattleBreed)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
              >
                <option value="crossbred">সংকর জাত</option>
                <option value="friesian">ফ্রিজিয়ান</option>
                <option value="sahiwal">শাহীওয়াল</option>
                <option value="brahma">ব্রাহমা</option>
                <option value="local">দেশি</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                গড় ওজন (কেজি)
              </label>
              <input
                type="number"
                min={50}
                max={1200}
                value={avgWeightKg}
                onChange={(e) => setAvgWeightKg(Number(e.target.value) || 50)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                গড় দুধ (লি./দিন)
              </label>
              <input
                type="number"
                min={0}
                max={60}
                step={0.5}
                disabled={purpose !== 'dairy'}
                value={purpose === 'dairy' ? avgMilkLiters : 0}
                onChange={(e) => setAvgMilkLiters(Number(e.target.value) || 0)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white disabled:bg-slate-100 disabled:text-slate-400"
              />
            </div>
          </div>

          {/* Daily Ration Snapshot per Cow */}
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-amber-900">
              প্রতি গরুর দৈনিক রেশন চাহিদা:
            </span>
            <div className="flex flex-wrap items-center gap-3 text-slate-800">
              <span>
                দানাদার: <strong>{toBn(dailyRation.concentrateKg)} কেজি</strong>
              </span>
              <span>
                কাঁচা ঘাস/সাইলেজ: <strong>{toBn(dailyRation.greenFodderKg)} কেজি</strong>
              </span>
              <span>
                মিনারেল: <strong>{toBn(dailyRation.mineralGrams)} গ্রাম</strong>
              </span>
              <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium text-amber-900">
                <input
                  type="checkbox"
                  checked={isPregnant}
                  onChange={(e) => setIsPregnant(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                গর্ভবতী পশু
              </label>
            </div>
          </div>

          {/* Feed Package Selection */}
          <div className="space-y-2.5">
            <p className="text-xs font-bold text-slate-700">
              যৌথ ক্রয়ের পণ্য নির্বাচন করুন
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {concentrateFeeds.map((feed) => {
                const active = selectedConcentrateId === feed.id;
                return (
                  <button
                    key={feed.id}
                    type="button"
                    onClick={() => setSelectedConcentrateId(feed.id)}
                    className={`text-left p-3 rounded-xl border transition-all ${
                      active
                        ? 'border-emerald-500 bg-emerald-50/70 ring-1 ring-emerald-500'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 line-clamp-1">
                        {feed.name}
                      </span>
                      {active && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1">
                      যৌথ মূল্য: <strong className="text-emerald-700">{formatBdt(feed.groupBuyPriceBdt)}</strong>{' '}
                      <span className="line-through text-slate-400">
                        {formatBdt(feed.regularPriceBdt)}
                      </span>{' '}
                      / {feed.unit}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              {mineralFeed && (
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100">
                  <input
                    type="checkbox"
                    checked={includeMineral}
                    onChange={(e) => setIncludeMineral(e.target.checked)}
                    className="rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>{mineralFeed.name} ({formatBdt(mineralFeed.groupBuyPriceBdt)})</span>
                </label>
              )}
              {fodderFeed && (
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100">
                  <input
                    type="checkbox"
                    checked={includeFodder}
                    onChange={(e) => setIncludeFodder(e.target.checked)}
                    className="rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>{fodderFeed.name} ({formatBdt(fodderFeed.groupBuyPriceBdt)})</span>
                </label>
              )}
            </div>
          </div>
        </div>

        {/* Right: Cost Summary Breakdown */}
        <div className="xl:col-span-5 flex flex-col justify-between bg-slate-50 rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Package className="w-4 h-4 text-emerald-600" />
                আনুমানিক যৌথ ক্রয়ের হিসাব
              </h3>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                {toBn(calculation.savingsPct)}% সাশ্রয়
              </span>
            </div>

            {/* Grand Total Box */}
            <div className="rounded-xl bg-white border border-emerald-200 p-4 space-y-2">
              <p className="text-xs font-medium text-slate-500">
                মোট যৌথ ক্রয় মূল্য ({toBn(calculation.safeCount)}টি পশু × {toBn(calculation.safeDays)} দিন)
              </p>
              <div className="flex items-baseline gap-2.5 flex-wrap">
                <span className="text-3xl font-extrabold text-emerald-700">
                  {formatBdt(calculation.totalGroup)}
                </span>
                <span className="text-sm text-slate-400 line-through">
                  {formatBdt(calculation.totalRegular)}
                </span>
              </div>
              <p className="text-xs font-semibold text-amber-700">
                মোট সাশ্রয় হবে: {formatBdt(calculation.totalSavings)}
              </p>
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-600">
                <span>প্রতি গরু ({toBn(calculation.safeDays)} দিন): <strong>{formatBdt(calculation.perCattleGroupCost)}</strong></span>
                <span>প্রতি গরু / দিন: <strong>{formatBdt(calculation.perCattlePerDay)}</strong></span>
              </div>
            </div>

            {/* Line Item Breakdown */}
            <div className="space-y-2">
              {calculation.lines.map((line) => (
                <div
                  key={line.feedId}
                  className="rounded-xl bg-white border border-slate-200 p-3 flex items-start justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 truncate">{line.feedName}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      প্রয়োজন ~{toBn(line.requiredKg)} কেজি →{' '}
                      <strong className="text-slate-800">
                        {toBn(line.qty)} {line.unit}
                      </strong>
                    </p>
                    {line.remainingForMoq > 0 && line.qty >= line.remainingForMoq && (
                      <p className="text-[10px] font-semibold text-emerald-700 mt-0.5">
                        এই অর্ডারেই যৌথ ক্রয়ের লক্ষ্যমাত্রা পূরণ হবে!
                      </p>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold text-emerald-700">{formatBdt(line.groupCost)}</p>
                    <p className="text-[10px] text-amber-700 font-medium">
                      সাশ্রয় {formatBdt(line.savings)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={handleApplyCalculatedOrder}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors"
          >
            <ShoppingCart className="w-4 h-4" />
            হিসাব অনুযায়ী যৌথ ক্রয়ে যোগ দিন
          </button>
        </div>
      </div>
    </section>
  );
}
