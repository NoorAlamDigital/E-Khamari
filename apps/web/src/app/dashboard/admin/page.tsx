'use client';

import { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Users,
  TrendingUp,
  Bell,
  CheckCircle2,
  XCircle,
  Download,
  BarChart3,
  CheckCheck,
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import {
  listAdminApprovals,
  listAdminNotifications,
  markAllAdminNotificationsRead,
  updateAdminApprovalStatus,
  type AdminApprovalRecord,
  type AdminNotificationRecord,
} from '@/lib/firestore-service';

const INITIAL_APPROVALS: AdminApprovalRecord[] = [
  {
    id: 'seed_AP-101',
    ownerId: 'seed',
    code: 'AP-101',
    type: 'listing',
    typeLabel: 'গরুর হাট',
    title: 'ব্রাহমা ক্রস ষাঁড় (৫২০ কেজি) — EKH-HAAT-108',
    submittedBy: 'রহিম এগ্রো ফার্ম, মানিকগঞ্জ',
    date: '2026-12-30',
    status: 'pending',
  },
  {
    id: 'seed_AP-102',
    ownerId: 'seed',
    code: 'AP-102',
    type: 'vet',
    typeLabel: 'টেলি-ভেট',
    title: 'ডা. কামরুল হাসান (DVM, MS) — BVC ভেরিফিকেশন',
    submittedBy: 'ডা. কামরুল হাসান',
    date: '2026-12-30',
    status: 'pending',
  },
  {
    id: 'seed_AP-103',
    ownerId: 'seed',
    code: 'AP-103',
    type: 'group_buy',
    typeLabel: 'যৌথ ক্রয়',
    title: 'ডেইরি ফিড ৫০ বস্তার নতুন ক্যাম্পেইন',
    submittedBy: 'সুবাহ এগ্রো ফিডস',
    date: '2026-12-31',
    status: 'pending',
  },
  {
    id: 'seed_AP-104',
    ownerId: 'seed',
    code: 'AP-104',
    type: 'supplier',
    typeLabel: 'ইকুইপমেন্টস',
    title: 'অ্যাগ্রো টেক বাংলাদেশ — বিক্রেতা প্রোফাইল আপডেট',
    submittedBy: 'অ্যাগ্রো টেক বাংলাদেশ',
    date: '2026-12-29',
    status: 'approved',
  },
];

const INITIAL_NOTIFICATIONS: AdminNotificationRecord[] = [
  {
    id: 'seed_N-1',
    ownerId: 'seed',
    title: 'টিকা রিমাইন্ডার: TAG-101 ও TAG-104',
    detail: 'আগামী ৭ দিনের মধ্যে খুরা রোগ (FMD) টিকার পরবর্তী ডোজ নির্ধারিত।',
    time: '১০ মিনিট আগে',
    read: false,
    level: 'warning',
    createdAt: '2026-12-31T10:00:00Z',
  },
  {
    id: 'seed_N-2',
    ownerId: 'seed',
    title: 'যৌথ ক্রয় লক্ষ্যমাত্রা কাছাকাছি',
    detail: 'প্রিমিয়াম ডেইরি ফিড ক্যাম্পেইনে ৭৬% (৩৮/৫০ বস্তা) বুকিং সম্পন্ন হয়েছে।',
    time: '১ ঘণ্টা আগে',
    read: false,
    level: 'success',
    createdAt: '2026-12-31T09:00:00Z',
  },
  {
    id: 'seed_N-3',
    ownerId: 'seed',
    title: 'নতুন টেলি-ভেট অ্যাপয়েন্টমেন্ট',
    detail: 'ডা. মাহফুজুর রহমানের সাথে ভিডিও পরামর্শের নতুন রিকোয়েস্ট এসেছে।',
    time: '৩ ঘণ্টা আগে',
    read: true,
    level: 'info',
    createdAt: '2026-12-31T07:00:00Z',
  },
];

const PORTAL_REPORT = [
  { label: 'পশুখাদ্য ও যৌথ ক্রয়', count: 148, revenueBdt: 184000, pct: 88, color: 'bg-emerald-500' },
  { label: 'রেশন ক্যালকুলেটর', count: 312, revenueBdt: 0, pct: 100, color: 'bg-amber-500' },
  { label: 'ডিজিটাল গরুর হাট', count: 84, revenueBdt: 420000, pct: 68, color: 'bg-indigo-500' },
  { label: 'টেলি-ভেট সেবা', count: 57, revenueBdt: 17100, pct: 52, color: 'bg-sky-500' },
  { label: 'আমার রাখাল', count: 43, revenueBdt: 0, pct: 40, color: 'bg-rose-500' },
  { label: 'খামারি ইকুইপমেন্টস', count: 29, revenueBdt: 295000, pct: 34, color: 'bg-teal-500' },
];

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const ownerId = user?.uid ?? null;
  const [approvals, setApprovals] = useState<AdminApprovalRecord[]>(INITIAL_APPROVALS);
  const [notifications, setNotifications] = useState<AdminNotificationRecord[]>(INITIAL_NOTIFICATIONS);

  useEffect(() => {
    let active = true;
    void Promise.all([
      listAdminApprovals(ownerId, INITIAL_APPROVALS),
      listAdminNotifications(ownerId, INITIAL_NOTIFICATIONS),
    ]).then(([loadedApprovals, loadedNotifications]) => {
      if (!active) return;
      setApprovals(loadedApprovals);
      setNotifications(loadedNotifications);
    });
    return () => {
      active = false;
    };
  }, [ownerId]);

  const pendingCount = approvals.filter((a) => a.status === 'pending').length;
  const unreadCount = notifications.filter((n) => !n.read).length;

  async function updateApproval(id: string, status: 'approved' | 'rejected') {
    const next = await updateAdminApprovalStatus(ownerId, id, status, approvals);
    setApprovals(next);
  }

  async function markAllRead() {
    const next = await markAllAdminNotificationsRead(ownerId, notifications);
    setNotifications(next);
  }

  function downloadCsvReport() {
    const header = 'Portal,ActivityCount,TransactionVolumeBDT\n';
    const rows = PORTAL_REPORT.map((r) => `"${r.label}",${r.count},${r.revenueBdt}`).join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'ekhamari-platform-report.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-emerald-700" />
            কেন্দ্রীয় অ্যাডমিন ড্যাশবোর্ড ও রিপোর্ট
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            ৬টি পোর্টালের সার্বিক কার্যক্রম, অনুমোদন কিউ এবং নোটিফিকেশন সেন্টার
          </p>
        </div>
        <button
          type="button"
          onClick={downloadCsvReport}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors self-start"
        >
          <Download className="w-4 h-4" />
          CSV রিপোর্ট ডাউনলোড
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200">
          <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
            <Users className="w-4 h-4 text-emerald-600" />
            মোট নিবন্ধিত ব্যবহারকারী
          </p>
          <p className="text-2xl font-extrabold text-slate-900 mt-2">১,২৪৮</p>
          <p className="text-xs text-emerald-700 mt-1">+১২% এই মাসে</p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-slate-200">
          <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-indigo-600" />
            প্ল্যাটফর্ম লেনদেন (মাসিক)
          </p>
          <p className="text-2xl font-extrabold text-indigo-700 mt-2">৳ ৯,১৬,১০০</p>
          <p className="text-xs text-slate-500 mt-1">খাদ্য, হাট, ভেট ও ইকুইপমেন্টস</p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-slate-200">
          <p className="text-xs font-medium text-slate-500">অনুমোদনের অপেক্ষায়</p>
          <p className="text-2xl font-extrabold text-amber-600 mt-2">{pendingCount} টি</p>
          <p className="text-xs text-slate-500 mt-1">লিস্টিং, ভেট ও ক্যাম্পেইন</p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-slate-200">
          <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
            <Bell className="w-4 h-4 text-rose-600" />
            অপঠিত নোটিফিকেশন
          </p>
          <p className="text-2xl font-extrabold text-rose-600 mt-2">{unreadCount} টি</p>
          <p className="text-xs text-slate-500 mt-1">টিকা ও বুকিং অ্যালার্ট</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Basic Report Chart */}
        <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-slate-200 space-y-4">
          <h2 className="font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-emerald-600" />
            ৬টি পোর্টালের কার্যক্রম রিপোর্ট
          </h2>
          <div className="space-y-3.5">
            {PORTAL_REPORT.map((row) => (
              <div key={row.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">{row.label}</span>
                  <span className="text-slate-500">
                    {row.count} কার্যক্রম
                    {row.revenueBdt > 0 ? ` • ৳${row.revenueBdt.toLocaleString()}` : ''}
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${row.color}`}
                    style={{ width: `${row.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Notifications Center */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-slate-200 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 flex items-center gap-2">
              <Bell className="w-5 h-5 text-amber-600" />
              নোটিফিকেশন সেন্টার
            </h2>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="text-xs font-semibold text-emerald-700 hover:underline inline-flex items-center gap-1"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                সব পঠিত করুন
              </button>
            )}
          </div>
          <div className="divide-y divide-slate-100">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`py-3 text-xs space-y-1 ${n.read ? 'opacity-65' : ''}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-slate-900">{n.title}</p>
                  {!n.read && (
                    <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                  )}
                </div>
                <p className="text-slate-600">{n.detail}</p>
                <p className="text-[11px] text-slate-400">{n.time}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Approval Queue */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-200">
          <h2 className="font-bold text-slate-900">অনুমোদন কিউ (Approval Queue)</h2>
        </div>
        <div className="divide-y divide-slate-100">
          {approvals.map((item) => (
            <div
              key={item.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] font-mono font-bold text-slate-500">{item.code}</span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    {item.typeLabel}
                  </span>
                  <span className="text-[11px] text-slate-400">{item.date}</span>
                </div>
                <p className="font-semibold text-sm text-slate-900 mt-1">{item.title}</p>
                <p className="text-xs text-slate-500">আবেদনকারী: {item.submittedBy}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {item.status === 'pending' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => updateApproval(item.id, 'approved')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      অনুমোদন
                    </button>
                    <button
                      type="button"
                      onClick={() => updateApproval(item.id, 'rejected')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold hover:bg-rose-100"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      বাতিল
                    </button>
                  </>
                ) : (
                  <span
                    className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                      item.status === 'approved'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {item.status === 'approved' ? 'অনুমোদিত ✓' : 'বাতিল'}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
