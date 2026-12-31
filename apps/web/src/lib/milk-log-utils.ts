import type { CattleProfile } from '@ekhamari/shared';
import type { MilkProductionLog } from './firestore-service';

export interface MilkLogDraftValidationInput {
  cattleId: string;
  date: string;
  morningInput: string | number;
  eveningInput: string | number;
}

export type MilkLogDraftValidationResult =
  | {
      valid: true;
      morningLiters: number;
      eveningLiters: number;
      totalLiters: number;
    }
  | {
      valid: false;
      error: string;
    };

export function roundLiters(value: number): number {
  return Math.round(value * 10) / 10;
}

export function computeMilkTotal(morningLiters: number, eveningLiters: number): number {
  const m = Number.isFinite(morningLiters) ? Math.max(0, morningLiters) : 0;
  const e = Number.isFinite(eveningLiters) ? Math.max(0, eveningLiters) : 0;
  return roundLiters(m + e);
}

export function validateMilkLogDraft({
  cattleId,
  date,
  morningInput,
  eveningInput,
}: MilkLogDraftValidationInput): MilkLogDraftValidationResult {
  if (!cattleId.trim()) {
    return { valid: false, error: 'অনুগ্রহ করে একটি গবাদিপশু নির্বাচন করুন।' };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date.trim())) {
    return { valid: false, error: 'সঠিক তারিখ নির্বাচন করুন।' };
  }

  const rawMorning = String(morningInput).trim();
  const rawEvening = String(eveningInput).trim();
  const morning = rawMorning === '' ? 0 : Number(rawMorning);
  const evening = rawEvening === '' ? 0 : Number(rawEvening);

  if (Number.isNaN(morning) || Number.isNaN(evening)) {
    return { valid: false, error: 'সকাল ও বিকালের দুধের পরিমাণ সংখ্যায় লিখুন।' };
  }
  if (morning < 0 || evening < 0) {
    return { valid: false, error: 'দুধের পরিমাণ ঋণাত্মক হতে পারবে না।' };
  }
  if (morning > 100 || evening > 100) {
    return { valid: false, error: 'প্রতি বেলায় সর্বোচ্চ ১০০ লিটার পর্যন্ত রেকর্ড করা যাবে।' };
  }

  const roundedMorning = roundLiters(morning);
  const roundedEvening = roundLiters(evening);
  const totalLiters = computeMilkTotal(roundedMorning, roundedEvening);

  if (totalLiters <= 0) {
    return {
      valid: false,
      error: 'সকাল অথবা বিকালের অন্তত এক বেলার দুধের পরিমাণ ০-এর বেশি হতে হবে।',
    };
  }

  return {
    valid: true,
    morningLiters: roundedMorning,
    eveningLiters: roundedEvening,
    totalLiters,
  };
}

export function findMilkLogForCattleDate(
  milkLogs: MilkProductionLog[],
  cattleId: string,
  date: string
): MilkProductionLog | null {
  if (!cattleId || !date) return null;
  return milkLogs.find((log) => log.cattleId === cattleId && log.date === date) ?? null;
}

export function getLatestMilkLogForCattle(
  milkLogs: MilkProductionLog[],
  cattleId: string,
  excludeDate?: string
): MilkProductionLog | null {
  if (!cattleId) return null;
  const sorted = milkLogs
    .filter((log) => log.cattleId === cattleId && (!excludeDate || log.date !== excludeDate))
    .sort((a, b) => (b.date > a.date ? 1 : b.date < a.date ? -1 : 0));
  return sorted[0] ?? null;
}

export function upsertMilkLogInList(
  milkLogs: MilkProductionLog[],
  savedLog: MilkProductionLog
): MilkProductionLog[] {
  const withoutExisting = milkLogs.filter((item) => item.id !== savedLog.id);
  return [savedLog, ...withoutExisting].sort((a, b) =>
    b.date > a.date ? 1 : b.date < a.date ? -1 : 0
  );
}

export function shiftDateByDays(dateStr: string, deltaDays: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return dateStr;
  const dt = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + deltaDays)
  );
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function getDairyCattleChoices(cattleList: CattleProfile[]): CattleProfile[] {
  const dairy = cattleList.filter((c) => c.purpose === 'dairy' || c.gender === 'female');
  return dairy.length > 0 ? dairy : cattleList;
}
