'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Calculator,
  QrCode,
  Wallet,
  ShoppingBag,
  Wrench,
  Store,
  Users,
  Stethoscope,
  ShieldCheck,
  Sprout,
  Home,
  LogIn,
  LogOut,
  Cloud,
  HardDrive,
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'ড্যাশবোর্ড', icon: LayoutDashboard },
  { href: '/dashboard/cattle', label: 'পশুর প্রোফাইল ও QR', icon: QrCode },
  { href: '/dashboard/ration', label: 'রেশন ক্যালকুলেটর', icon: Calculator },
  { href: '/dashboard/feeds', label: 'পশুখাদ্য ও যৌথ ক্রয়', icon: ShoppingBag },
  { href: '/dashboard/marketplace', label: 'ডিজিটাল গরুর হাট', icon: Store },
  { href: '/dashboard/tele-vet', label: 'টেলি-ভেট সেবা', icon: Stethoscope },
  { href: '/dashboard/rakhal', label: 'আমার রাখাল', icon: Users },
  { href: '/dashboard/equipment', label: 'খামারি ইকুইপমেন্টস', icon: Wrench },
  { href: '/dashboard/ledger', label: 'আয়-ব্যয়ের খাতা', icon: Wallet },
  { href: '/dashboard/admin', label: 'অ্যাডমিন ও রিপোর্ট', icon: ShieldCheck },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, profile, signOut, isConfigured } = useAuth();

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-white border-b md:border-b-0 md:border-r border-slate-200 flex flex-col">
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
              <Sprout className="w-4 h-4" />
            </div>
            <span className="font-bold text-slate-900">e-KHAMARI</span>
          </Link>
          <Link
            href="/"
            className="text-xs text-slate-500 hover:text-emerald-700 flex items-center gap-1"
            title="মূল ওয়েবসাইট"
          >
            <Home className="w-4 h-4" />
          </Link>
        </div>

        <nav className="p-3 flex md:flex-col gap-1.5 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex flex-col gap-2.5 mt-auto p-3 m-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
          <div className="flex items-center gap-1.5 font-semibold">
            {user && isConfigured ? (
              <>
                <Cloud className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-700">Firestore লাইভ সিংক</span>
              </>
            ) : (
              <>
                <HardDrive className="w-3.5 h-3.5 text-amber-600" />
                <span className="text-amber-700">লোকাল সেভ মোড</span>
              </>
            )}
          </div>

          {user ? (
            <div className="space-y-2">
              <div className="text-slate-700 truncate">
                <p className="font-semibold truncate">{profile?.name || user.displayName || 'ব্যবহারকারী'}</p>
                <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
              </div>
              <button
                type="button"
                onClick={() => signOut()}
                className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 font-medium hover:bg-slate-100 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                লগআউট
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 transition-colors"
            >
              <LogIn className="w-3.5 h-3.5" />
              লগইন / রেজিস্টার
            </Link>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">{children}</main>
    </div>
  );
}
