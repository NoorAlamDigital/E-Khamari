import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AuthProvider } from '@/lib/auth-context';
import { ThemeProvider } from '@/lib/theme-context';
import { PwaInstallProvider } from '@/lib/pwa-install-context';
import { PwaRegister } from '@/components/pwa-register';
import { CookieAndInstallPrompts } from '@/components/cookie-install-prompts';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://ekhamari.com';

export const viewport: Viewport = {
  themeColor: '#059669',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'e-KHAMARI (স্মার্ট খামারি) | Smart Livestock & Farm Platform',
    template: '%s | e-KHAMARI (স্মার্ট খামারি)',
  },
  description:
    'বাংলাদেশের আধুনিক খামার ব্যবস্থাপনা প্ল্যাটফর্ম — স্মার্ট রেশন ক্যালকুলেটর, পশুর QR প্রোফাইল, টেলি-ভেট চিকিৎসা, ডিজিটাল গরুর হাট, পশুখাদ্য যৌথ ক্রয় ও ইকুইপমেন্টস মার্কেটপ্লেস।',
  keywords: [
    'e-KHAMARI',
    'স্মার্ট খামারি',
    'খামার ব্যবস্থাপনা',
    'রেশন ক্যালকুলেটর',
    'ডিজিটাল গরুর হাট',
    'টেলি-ভেট',
    'আমার রাখাল',
    'SFAS Agro Products',
    'Bangladesh agritech',
    'livestock management',
    'dairy farm app',
  ],
  authors: [{ name: 'Noor Alam & Digital Intelligence Lab' }],
  creator: 'SFAS Agro Products',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'bn_BD',
    url: SITE_URL,
    siteName: 'e-KHAMARI (স্মার্ট খামারি)',
    title: 'e-KHAMARI (স্মার্ট খামারি) | Smart Livestock & Farm Platform',
    description:
      'পশুর ডিজিটাল প্রোফাইল, QR শনাক্তকরণ, স্মার্ট রেশন ক্যালকুলেটর, টেলি-ভেট, যৌথ খাদ্য ক্রয় ও ডিজিটাল গরুর হাট—সবকিছু এক প্ল্যাটফর্মে।',
    images: [
      {
        url: '/pwa-512x512.png',
        width: 512,
        height: 512,
        alt: 'e-KHAMARI Logo',
      },
    ],
  },
  twitter: {
    card: 'summary',
    title: 'e-KHAMARI (স্মার্ট খামারি)',
    description:
      'আধুনিক খামার ব্যবস্থাপনা, রেশন ক্যালকুলেটর, টেলি-ভেট ও ডিজিটাল গরুর হাট।',
    images: ['/pwa-512x512.png'],
  },
  robots: {
    index: true,
    follow: true,
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'e-KHAMARI',
  },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('ekhamari_theme_v1');var d=t==='dark'||(t==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d){document.documentElement.classList.add('dark');document.documentElement.style.colorScheme='dark';}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="bn" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="antialiased min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
        <AuthProvider>
          <ThemeProvider>
            <PwaInstallProvider>
              {children}
              <CookieAndInstallPrompts />
            </PwaInstallProvider>
          </ThemeProvider>
        </AuthProvider>
        <PwaRegister />
      </body>
    </html>
  );
}
