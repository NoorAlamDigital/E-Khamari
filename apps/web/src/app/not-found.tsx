import Link from 'next/link';
import { Home, LayoutDashboard, Sprout } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-xs space-y-5">
        <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
          <Sprout className="w-6 h-6" />
        </div>
        <div className="space-y-1.5">
          <p className="text-sm font-bold text-emerald-600">৪০৪ ত্রুটি</p>
          <h1 className="text-2xl font-extrabold text-slate-900">পৃষ্ঠাটি পাওয়া যায়নি</h1>
          <p className="text-sm text-slate-600">
            আপনি যে ঠিকানায় যেতে চাইছেন তা সরানো হয়েছে অথবা এখন আর নেই।
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-1">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors"
          >
            <Home className="w-4 h-4" />
            মূল ওয়েবসাইট
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors"
          >
            <LayoutDashboard className="w-4 h-4" />
            ড্যাশবোর্ড
          </Link>
        </div>
      </div>
    </div>
  );
}
