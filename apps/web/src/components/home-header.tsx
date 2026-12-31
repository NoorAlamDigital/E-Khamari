'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Sprout, Menu, X, ArrowRight } from 'lucide-react';
import { PwaInstallButton } from '@/components/pwa-install-button';

const PORTAL_LINKS = [
  { label: 'পশুখাদ্য ও যৌথ ক্রয়', href: '/dashboard/feeds' },
  { label: 'রেশন ক্যালকুলেটর', href: '/dashboard/ration' },
  { label: 'টেলি-ভেট সেবা', href: '/dashboard/tele-vet' },
  { label: 'ডিজিটাল গরুর হাট', href: '/dashboard/marketplace' },
  { label: 'আমার রাখাল', href: '/dashboard/rakhal' },
  { label: 'খামারি ইকুইপমেন্টস', href: '/dashboard/equipment' },
];

export function HomeHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
            <Sprout className="w-5 h-5" />
          </div>
          <div className="flex items-center">
            <span className="font-bold text-base sm:text-lg tracking-tight text-slate-900">
              e-KHAMARI
            </span>
            <span className="hidden sm:inline-block xl:hidden 2xl:inline-block ml-2 text-xs font-medium px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 whitespace-nowrap">
              স্মার্ট খামারি
            </span>
          </div>
        </Link>

        {/* Desktop navigation showing full names of all 6 portals */}
        <nav
          aria-label="প্রধান পোর্টালসমূহ"
          className="hidden xl:flex items-center gap-4 text-[13px] font-medium text-slate-600"
        >
          {PORTAL_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="hover:text-emerald-700 transition-colors whitespace-nowrap"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <PwaInstallButton label="Install Apps" />
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? 'মেনু বন্ধ করুন' : 'মেনু খুলুন'}
            aria-expanded={menuOpen}
            aria-controls="mobile-portal-menu"
            className="xl:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Responsive hamburger menu for tablet and mobile */}
      {menuOpen && (
        <div
          id="mobile-portal-menu"
          className="xl:hidden border-t border-slate-200 bg-white shadow-lg"
        >
          <nav
            aria-label="মোবাইল পোর্টাল মেনু"
            className="max-w-7xl mx-auto px-4 sm:px-6 py-4 space-y-1"
          >
            <p className="px-3 pb-1 text-xs font-semibold text-slate-400 uppercase tracking-wider">
              প্ল্যাটফর্মের ৬টি পোর্টাল
            </p>
            {PORTAL_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
              >
                <span>{item.label}</span>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </Link>
            ))}

            <div className="my-2 border-t border-slate-100" />

            <a
              href="#core"
              onClick={() => setMenuOpen(false)}
              className="block px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              কোর ফিচার
            </a>

            <div className="pt-2 space-y-2">
              <Link
                href="/dashboard"
                onClick={() => setMenuOpen(false)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
              >
                ড্যাশবোর্ডে প্রবেশ করুন
                <ArrowRight className="w-4 h-4" />
              </Link>
              <PwaInstallButton label="Install Apps" fullWidth onAction={() => setMenuOpen(false)} />
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
