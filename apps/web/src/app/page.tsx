import Link from 'next/link';
import {
  Calculator,
  Stethoscope,
  ShoppingBag,
  Users,
  Wrench,
  QrCode,
  ArrowRight,
  ShieldCheck,
  Smartphone,
  Wifi,
  Zap,
} from 'lucide-react';
import { HomeHeader } from '@/components/home-header';
import { PwaInstallButton } from '@/components/pwa-install-button';

const PORTALS = [
  {
    title: 'Animal Feed & Group Buying',
    bnTitle: 'পশুখাদ্য ও যৌথ ক্রয়',
    description: 'মানসম্মত পশুখাদ্যের তালিকা, ভেরিফায়েড সরবরাহকারী ও খামারিদের সম্মিলিত ক্রয়ে সাশ্রয়।',
    icon: ShoppingBag,
    color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    href: '/dashboard/feeds',
  },
  {
    title: 'Smart Ration Calculator',
    bnTitle: 'রেশন ক্যালকুলেটর',
    description: 'পশুর ওজন, জাত, বয়স ও দুধ উৎপাদনের ভিত্তিতে দৈনিক সুষম খাদ্যের নির্ভুল হিসাব।',
    icon: Calculator,
    color: 'bg-amber-50 text-amber-700 border-amber-200',
    href: '/dashboard/ration',
  },
  {
    title: 'Tele-Vet Services',
    bnTitle: 'টেলি-ভেট সেবা',
    description: 'অভিজ্ঞ পশুচিকিৎসকের প্রোফাইল, অ্যাপয়েন্টমেন্ট এবং অডিও/ভিডিও পরামর্শ ও চিকিৎসা ইতিহাস।',
    icon: Stethoscope,
    color: 'bg-sky-50 text-sky-700 border-sky-200',
    href: '/dashboard/tele-vet',
  },
  {
    title: 'Digital Cattle Marketplace',
    bnTitle: 'ডিজিটাল গরুর হাট',
    description: 'গবাদিপশুর ডিজিটাল QR আইডি, ছবি/ভিডিও, স্বাস্থ্য তথ্য ও সরাসরি ক্রেতা-বিক্রেতা যোগাযোগ।',
    icon: QrCode,
    color: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    href: '/dashboard/marketplace',
  },
  {
    title: 'Amar Rakhal',
    bnTitle: 'আমার রাখাল',
    description: 'দক্ষ রাখাল ও খামার কর্মীর প্রোফাইল, কাজের বিজ্ঞপ্তি এবং সহজ আবেদন/ম্যাচিং ব্যবস্থা।',
    icon: Users,
    color: 'bg-rose-50 text-rose-700 border-rose-200',
    href: '/dashboard/rakhal',
  },
  {
    title: 'Farm Equipment Marketplace',
    bnTitle: 'খামারি ইকুইপমেন্টস',
    description: 'খামারের আধুনিক যন্ত্রপাতি ও সরঞ্জামের তালিকা, সার্চ/ফিল্টার এবং সহজ অর্ডার সিস্টেম।',
    icon: Wrench,
    color: 'bg-teal-50 text-teal-700 border-teal-200',
    href: '/dashboard/equipment',
  },
];

const STRUCTURED_DATA = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'e-KHAMARI (স্মার্ট খামারি)',
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web, Android, iOS',
  inLanguage: 'bn',
  description:
    'স্মার্ট খামার ব্যবস্থাপনা, রেশন ক্যালকুলেটর, টেলি-ভেট, ডিজিটাল গরুর হাট এবং পশুখাদ্য ও ইকুইপমেন্টস মার্কেটপ্লেস।',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'BDT',
  },
  publisher: {
    '@type': 'Organization',
    name: 'SFAS Agro Products',
  },
};

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }}
      />
      {/* Top Navbar */}
      <HomeHeader />

      {/* Hero Section */}
      <section className="relative overflow-hidden ek-mesh-hero text-white">
        <div className="pointer-events-none absolute inset-0 ek-grid-overlay opacity-60" />
        <div className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-cyan-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-emerald-400/20 blur-3xl" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-28">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-emerald-100 text-xs font-medium mb-6 shadow-sm">
              <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-300" />
              SFAS Agro Products — ডিজিটাল প্রাণিসম্পদ প্ল্যাটফর্ম
            </div>
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
              আধুনিক খামার ব্যবস্থাপনায় <br />
              <span className="ek-gradient-text">স্মার্ট খামারি (e-KHAMARI)</span>
            </h1>
            <p className="mt-5 text-base sm:text-lg text-emerald-100/95 leading-relaxed">
              পশুর ডিজিটাল প্রোফাইল ও QR শনাক্তকরণ থেকে শুরু করে দৈনিক রেশন ক্যালকুলেটর,
              টেলি-ভেট চিকিৎসা, যৌথ খাদ্য ক্রয় এবং ডিজিটাল গরুর হাট—সবকিছু এক প্ল্যাটফর্মে।
            </p>
            <div className="mt-8 flex flex-wrap gap-3.5">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-amber-400 via-amber-300 to-emerald-300 text-slate-950 font-bold hover:brightness-105 transition-all shadow-lg shadow-amber-500/20"
              >
                ড্যাশবোর্ডে প্রবেশ করুন
                <ArrowRight className="w-5 h-5" />
              </Link>
              <Link
                href="/dashboard/ration"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/10 backdrop-blur-md border border-white/25 text-white font-semibold hover:bg-white/20 transition-all"
              >
                <Calculator className="w-5 h-5 text-cyan-200" />
                রেশন ক্যালকুলেটর ব্যবহার করুন
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 6 Portals */}
      <section id="portals" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-3xl font-bold text-slate-900">প্ল্যাটফর্মের ৬টি মূল পোর্টাল</h2>
          <p className="mt-3 text-slate-600">
            খামারি, পশুচিকিৎসক, খাদ্য সরবরাহকারী ও ক্রেতাদের জন্য সমন্বিত ডিজিটাল ইকোসিস্টেম
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {PORTALS.map((portal) => {
            const Icon = portal.icon;
            return (
              <Link
                key={portal.title}
                href={portal.href}
                className="group ek-card-glow relative overflow-hidden bg-white rounded-2xl p-6 border border-slate-200/90 hover:border-emerald-400/80 flex flex-col justify-between"
              >
                <div className="pointer-events-none absolute -top-10 -right-10 w-24 h-24 rounded-full bg-gradient-to-br from-emerald-400/10 to-cyan-400/10 blur-xl opacity-0 group-hover:opacity-100 transition-opacity" />
                <div>
                  <div
                    className={`w-12 h-12 rounded-xl border flex items-center justify-center mb-4 ${portal.color}`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                    {portal.bnTitle}
                  </h3>
                  <p className="text-xs font-medium text-slate-400 uppercase tracking-wider mt-0.5">
                    {portal.title}
                  </p>
                  <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                    {portal.description}
                  </p>
                </div>
                <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
                  বিস্তারিত দেখুন
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Core Features */}
      <section id="core" className="bg-white border-y border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-slate-900 mb-8 text-center">কোর খামার ব্যবস্থাপনা ফিচার</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4 text-center">
            {[
              'খামার ও পশুর ডিজিটাল প্রোফাইল',
              'স্বাস্থ্য ও টিকা রেকর্ড',
              'QR কোড শনাক্তকরণ',
              'আয়-ব্যয়ের খাতা (Ledger)',
              'স্মার্ট নোটিফিকেশন ও রিপোর্ট',
            ].map((item) => (
              <div
                key={item}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-800"
              >
                {item}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* App Download CTA Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 w-full">
        <div className="relative overflow-hidden rounded-3xl ek-mesh-hero text-white p-7 sm:p-10 lg:p-12 shadow-xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8 border border-white/10">
          <div className="pointer-events-none absolute inset-0 ek-grid-overlay opacity-35" />
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 max-w-2xl">
            <img
              src="/pwa-192x192.png"
              alt="e-KHAMARI App Icon"
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white p-1.5 shadow-lg shrink-0"
            />
            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                Progressive Web App (PWA)
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">
                e-KHAMARI অ্যাপ আপনার ফোনে ইনস্টল করুন
              </h2>
              <p className="text-sm text-emerald-100 leading-relaxed">
                প্লে স্টোর ছাড়াই সরাসরি আপনার মোবাইল বা কম্পিউটারের হোম স্ক্রিনে ইনস্টল করে
                দ্রুত, নিরাপদ ও অফলাইন-সাপোর্টসহ খামার পরিচালনা করুন।
              </p>
              <div className="flex flex-wrap gap-3 pt-1 text-xs font-medium text-emerald-50">
                <span className="inline-flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-amber-300" />
                  Android, iOS ও Desktop
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Wifi className="w-3.5 h-3.5 text-amber-300" />
                  অফলাইন সাপোর্ট
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-amber-300" />
                  দ্রুত ও হালকা
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto shrink-0">
            <PwaInstallButton
              label="Install Apps"
              variant="light"
              className="px-6 py-3 text-sm font-bold rounded-xl"
            />
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white/10 border border-white/25 text-white text-sm font-semibold hover:bg-white/20 transition-colors whitespace-nowrap"
            >
              ড্যাশবোর্ডে যান
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto bg-slate-900 text-slate-400 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-center sm:text-left">
          <p>© ২০২৬ e-KHAMARI (স্মার্ট খামারি). সর্বস্বত্ব সংরক্ষিত।</p>
          <p className="text-slate-400">
            Developed by{' '}
            <a
              href="https://web.facebook.com/DigitalIntelligenceLab/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold tracking-wide text-slate-100 hover:text-amber-300 transition-colors underline decoration-slate-600 underline-offset-4 hover:decoration-amber-300"
            >
              NOOR ALAM &amp; DIGITAL INTELLIGENCE LAB
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
