'use client';

import { useEffect, useMemo, useState } from 'react';
import type { CattleProfile } from '@ekhamari/shared';
import { useAuth } from '@/lib/auth-context';
import {
  listCattle,
  listMilkLogs,
  type MilkProductionLog,
} from '@/lib/firestore-service';
import {
  buildInitialMilkLogs,
  MilkProductionSection,
} from '@/components/milk-production-section';
import {
  buildInitialMonthlyDemoLogs,
  MonthlyMilkAverageChart,
} from '@/components/monthly-milk-average-chart';

const DASHBOARD_FALLBACK_CATTLE: CattleProfile[] = [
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
];

function getTodayStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function DashboardMilkTrend() {
  const { user } = useAuth();
  const ownerId = user?.uid ?? null;
  const todayStr = getTodayStr();

  const [cattleList, setCattleList] = useState<CattleProfile[]>([]);
  const [milkLogs, setMilkLogs] = useState<MilkProductionLog[]>([]);

  useEffect(() => {
    let active = true;
    const fallbackLogs = ownerId ? [] : buildInitialMilkLogs(todayStr);
    const fallbackCattle = ownerId ? [] : DASHBOARD_FALLBACK_CATTLE;
    Promise.all([
      listCattle(ownerId, fallbackCattle),
      listMilkLogs(ownerId, fallbackLogs),
    ]).then(([cattle, logs]) => {
      if (!active) return;
      setCattleList(cattle);
      setMilkLogs(logs);
    });
    return () => {
      active = false;
    };
  }, [ownerId, todayStr]);

  // For signed-out demo preview only, supply historical monthly baseline in-memory
  // if local logs cover fewer than 2 months (never persisted or mixed into Firestore).
  const monthlyLogs = useMemo(() => {
    if (ownerId) return milkLogs;
    const distinctMonths = new Set(milkLogs.map((l) => l.date.slice(0, 7)));
    if (distinctMonths.size >= 2) return milkLogs;
    return [...buildInitialMonthlyDemoLogs(todayStr), ...milkLogs];
  }, [ownerId, milkLogs, todayStr]);

  return (
    <div className="space-y-6">
      <MilkProductionSection
        id="dashboard-milk-trends"
        ownerId={ownerId}
        milkLogs={milkLogs}
        onMilkLogsChange={setMilkLogs}
        cattleList={cattleList}
        todayStr={todayStr}
        title="খামারের দৈনিক দুধ উৎপাদনের ধারা"
        subtitle={`সকাল ও বিকালের দুধ উৎপাদনের লাইন চার্ট${
          ownerId ? ' (Firestore-এ সেভ হচ্ছে)' : ' (ব্রাউজার লোকাল স্টোরেজে সেভ হচ্ছে)'
        }`}
        showRecentTable={false}
      />

      <MonthlyMilkAverageChart
        milkLogs={monthlyLogs}
        cattleList={cattleList}
        todayStr={todayStr}
        isSignedIn={Boolean(ownerId)}
      />
    </div>
  );
}
