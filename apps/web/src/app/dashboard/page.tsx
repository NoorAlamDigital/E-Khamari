import Link from 'next/link';
import { Calculator, QrCode, Wallet, ArrowRight, Activity } from 'lucide-react';
import { DashboardMilkTrend } from '@/components/dashboard-milk-trend';
import { DashboardLowStockBanner } from '@/components/dashboard-low-stock-banner';
import { DailyFarmTasks } from '@/components/daily-farm-tasks';
import { FarmerFeedbackPanel } from '@/components/farmer-feedback';

export default function DashboardPage() {
  const stats = [
    { label: 'মোট গবাদিপশু', value: '১২টি', sub: '৮টি গাভী, ৪টি ষাঁড়', color: 'text-emerald-700' },
    { label: 'দৈনিক দুধ উৎপাদন', value: '৮৬ লিটার', sub: 'গতকালের চেয়ে +৪ লিটার', color: 'text-sky-700' },
    { label: 'আসন্ন টিকা', value: '২টি পশু', sub: 'আগামী ৭ দিনের মধ্যে', color: 'text-amber-700' },
    { label: 'মাসিক নিট লাভ', value: '৳ ৪২,৫০০', sub: 'আয় ৳১,১২,০০০ | ব্যয় ৳৬৯,৫০০', color: 'text-indigo-700' },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">খামার ড্যাশবোর্ড (স্মার্ট খামারি)</h1>
        <p className="text-sm text-slate-600 mt-1">
          আপনার খামারের বর্তমান অবস্থা, দৈনিক রেশন ও হিসাব-নিকাশ একনজরে দেখুন
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <div key={s.label} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
            <p className="text-xs font-medium text-slate-500">{s.label}</p>
            <p className={`text-2xl font-extrabold mt-2 ${s.color}`}>{s.value}</p>
            <p className="text-xs text-slate-500 mt-1">{s.sub}</p>
          </div>
        ))}
      </div>

      {/* Low Stock Alert Notification Banner */}
      <DashboardLowStockBanner />

      {/* Daily Farm Task Checklist */}
      <DailyFarmTasks />

      {/* Daily Milk Production Trend Line Chart */}
      <DashboardMilkTrend />

      {/* Quick Actions */}
      <div>
        <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
          <Activity className="w-5 h-5 text-emerald-600" />
          সক্রিয় কোর মডিউলসমূহ
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <Link
            href="/dashboard/ration"
            className="bg-white rounded-2xl p-5 border border-slate-200 hover:border-emerald-400 transition-all group"
          >
            <Calculator className="w-8 h-8 text-amber-600 mb-3" />
            <h3 className="font-bold text-slate-900">Smart Ration Calculator</h3>
            <p className="text-sm text-slate-600 mt-1">
              পশুর ওজন ও দুধের পরিমাণ দিয়ে দৈনিক রেশন ও খরচ হিসাব করুন।
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-emerald-700">
              হিসাব করুন <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </span>
          </Link>

          <Link
            href="/dashboard/cattle"
            className="bg-white rounded-2xl p-5 border border-slate-200 hover:border-emerald-400 transition-all group"
          >
            <QrCode className="w-8 h-8 text-emerald-600 mb-3" />
            <h3 className="font-bold text-slate-900">পশুর ডিজিটাল প্রোফাইল ও QR</h3>
            <p className="text-sm text-slate-600 mt-1">
              নতুন পশু যোগ করুন, টিকা ও স্বাস্থ্য তথ্য এবং QR আইডি দেখুন।
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-emerald-700">
              তালিকা দেখুন <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </span>
          </Link>

          <Link
            href="/dashboard/ledger"
            className="bg-white rounded-2xl p-5 border border-slate-200 hover:border-emerald-400 transition-all group"
          >
            <Wallet className="w-8 h-8 text-indigo-600 mb-3" />
            <h3 className="font-bold text-slate-900">আয়-ব্যয়ের খাতা</h3>
            <p className="text-sm text-slate-600 mt-1">
              খাদ্য, ওষুধ, দুধ বিক্রি ও অন্যান্য খাতের দৈনিক হিসাব সংরক্ষণ করুন।
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-emerald-700">
              খাতা খুলুন <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </span>
          </Link>
        </div>
      </div>

      {/* Farmer Review & Upgrade Feedback */}
      <FarmerFeedbackPanel />
    </div>
  );
}
