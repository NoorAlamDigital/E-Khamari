import type { CattleBreed, CattlePurpose } from './types';

export interface RationInput {
  weightKg: number;
  ageMonths: number;
  breed: CattleBreed;
  purpose: CattlePurpose;
  dailyMilkLiters: number;
  isPregnant?: boolean;
}

export interface RationResult {
  dryMatterKg: number;
  greenFodderKg: number;
  dryStrawKg: number;
  concentrateKg: number;
  waterLiters: number;
  mineralGrams: number;
  estimatedDailyCostBdt: number;
  notes: string[];
}

/**
 * Computes a practical daily feed ration for cattle based on body weight,
 * milk yield, breed, and physiological state.
 */
export function calculateDailyRation(input: RationInput): RationResult {
  const weight = Math.max(50, input.weightKg);
  const milk = Math.max(0, input.dailyMilkLiters);

  // Dry matter (DM) requirement: ~2.5% of body weight + extra for milk production
  const baseDmPercent = input.breed === 'friesian' || input.breed === 'crossbred' ? 0.028 : 0.025;
  let dryMatterKg = weight * baseDmPercent + milk * 0.35;

  if (input.isPregnant) {
    dryMatterKg += 0.8;
  }

  // Standard split: ~60% roughage (green fodder + dry straw), ~40% concentrate for lactating/fattening
  const roughageDm = dryMatterKg * 0.6;
  const concentrateDm = dryMatterKg * 0.4;

  // Green fodder (~20% DM) provides 70% of roughage DM; dry straw (~90% DM) provides 30%
  const greenFodderKg = (roughageDm * 0.7) / 0.2;
  const dryStrawKg = (roughageDm * 0.3) / 0.9;
  const concentrateKg = concentrateDm / 0.88;

  // Water: ~4-5L per kg DM + 3L per liter of milk
  const waterLiters = dryMatterKg * 4.5 + milk * 3;

  // Mineral mixture: ~30g base + 3g per liter of milk
  const mineralGrams = Math.round(30 + milk * 3);

  // Approximate BDT estimate (green fodder ~5/kg, straw ~10/kg, concentrate ~48/kg)
  const estimatedDailyCostBdt = Math.round(
    greenFodderKg * 5 + dryStrawKg * 10 + concentrateKg * 48
  );

  const notes: string[] = [];
  if (milk > 0) {
    notes.push(`দুধ উৎপাদনের (${milk} লিটার) জন্য অতিরিক্ত দানাদার খাদ্য যোগ করা হয়েছে।`);
  }
  if (input.isPregnant) {
    notes.push('গর্ভবতী পশুর জন্য অতিরিক্ত পুষ্টি ও খনিজ মিশ্রণ অন্তর্ভুক্ত করা হয়েছে।');
  }
  if (input.purpose === 'beef') {
    notes.push('মাংস উৎপাদনের (মোটাতাজাকরণ) জন্য পর্যাপ্ত দানাদার ও পরিষ্কার পানি নিশ্চিত করুন।');
  }

  return {
    dryMatterKg: Number(dryMatterKg.toFixed(2)),
    greenFodderKg: Number(greenFodderKg.toFixed(2)),
    dryStrawKg: Number(dryStrawKg.toFixed(2)),
    concentrateKg: Number(concentrateKg.toFixed(2)),
    waterLiters: Math.round(waterLiters),
    mineralGrams,
    estimatedDailyCostBdt,
    notes,
  };
}
