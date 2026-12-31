'use client';

import { useState, useEffect } from 'react';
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
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import {
  InventoryAlertProvider,
  useInventoryAlerts,
} from '@/lib/inventory-context';
import { LowStockBell } from '@/components/low-stock-bell';
import { FarmerFeedbackButton } from '@/components/farmer-feedback';
import { ThemeToggle } from '@/components/theme-toggle';
import { PwaInstallButton } from '@/components/pwa-install-button';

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

function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, profile, signOut, isConfigured } = useAuth();
  const { feedLowCount, equipmentLowCount } = useInventoryAlerts();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Close mobile drawer when route changes
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const authFooter = (
    <div className="flex flex-col gap-2.5 p-3 m-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs">
      <PwaInstallButton label="Install Apps" fullWidth className="py-2 text-xs" />
      <ThemeToggle variant="sidebar" />
      <FarmerFeedbackButton variant="sidebar" />
      <div className="flex items-center gap-1.5 font-semibold pt-1.5 border-t border-slate-200/80 dark:border-slate-700">
        {user && isConfigured ? (
          <>
            <Cloud className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span className="text-emerald-700">Firestore লাইভ সিংক</span>
          </>
        ) : (
          <>
            <HardDrive className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span className="text-amber-700">লোকাল সেভ মোড</span>
          </>
        )}
      </div>

      {user ? (
        <div className="space-y-2">
          <div className="text-slate-700 truncate">
            <p className="font-semibold truncate">
              {profile?.name || user.displayName || 'ব্যবহারকারী'}
            </p>
            <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={() => signOut()}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 font-medium hover:bg-slate-100 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            লগআউট
          </button>
        </div>
      ) : (
        <Link
          href="/login"
          className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 transition-colors"
        >
          <LogIn className="w-3.5 h-3.5" />
          লগইন / রেজিস্টার
        </Link>
      )}
    </div>
  );

  const navList = (
    <nav className="p-3 flex flex-col gap-1 overflow-y-auto flex-1">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.href;
        const alertCount =
          item.href === '/dashboard/feeds'
            ? feedLowCount
            : item.href === '/dashboard/equipment'
            ? equipmentLowCount
            : 0;

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
              active
                ? 'bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-md shadow-emerald-600/20'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <span className="flex items-center gap-3 min-w-0">
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </span>
            {alertCount > 0 && (
              <span
                className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0 ${
                  active ? 'bg-amber-300 text-slate-900' : 'bg-rose-100 text-rose-700'
                }`}
                title={`${alertCount}টি লো-স্টক সতর্কতা`}
              >
                {alertCount}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  const currentLabel =
    NAV_ITEMS.find((item) => item.href === pathname)?.label || 'ড্যাশবোর্ড';

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50 dark:bg-slate-950">
      {/* Mobile Top Header */}
      <header className="md:hidden sticky top-0 z-30 h-14 px-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="p-2 -ml-2 rounded-lg text-slate-700 hover:bg-slate-100"
            aria-label="মেনু খুলুন"
          >
            <Menu className="w-5 h-5" />
          </button>
          <Link href="/" className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <Sprout className="w-4 h-4" />
            </div>
            <span className="font-bold text-sm text-slate-900 truncate">{currentLabel}</span>
          </Link>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <ThemeToggle variant="icon" />
          <FarmerFeedbackButton variant="icon" />
          <LowStockBell align="right" />
          <Link
            href="/"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-emerald-700"
            title="মূল ওয়েবসাইট"
          >
            <Home className="w-4 h-4" />
          </Link>
          {!user && (
            <Link
              href="/login"
              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
            >
              লগইন
            </Link>
          )}
        </div>
      </header>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 shadow-xl flex flex-col">
            <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
              <Link href="/" className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
                  <Sprout className="w-4 h-4" />
                </div>
                <span className="font-bold text-slate-900">e-KHAMARI</span>
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="মেনু বন্ধ করুন"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {navList}
            {authFooter}
          </aside>
        </div>
      )}

      {/* Desktop Sticky Sidebar */}
      <aside className="hidden md:flex md:sticky md:top-0 md:h-screen w-64 shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex-col">
        <div className="h-16 px-4 flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <Link href="/" className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <Sprout className="w-4 h-4" />
            </div>
            <span className="font-bold text-slate-900 truncate">e-KHAMARI</span>
          </Link>
          <div className="flex items-center gap-1 shrink-0">
            <ThemeToggle variant="icon" />
            <LowStockBell align="left" />
            <Link
              href="/"
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-emerald-700"
              title="মূল ওয়েবসাইট"
            >
              <Home className="w-4 h-4" />
            </Link>
          </div>
        </div>
        {navList}
        {authFooter}
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
        {children}
      </main>
    </div>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <InventoryAlertProvider>
      <DashboardShell>{children}</DashboardShell>
    </InventoryAlertProvider>
  );
}
