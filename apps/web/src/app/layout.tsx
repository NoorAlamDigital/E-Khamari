import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AuthProvider } from '@/lib/auth-context';
import { PwaInstallProvider } from '@/lib/pwa-install-context';
import { PwaRegister } from '@/components/pwa-register';
import { CookieAndInstallPrompts } from '@/components/cookie-install-prompts';

export const viewport: Viewport = {
  themeColor: '#059669',
  width: 'device-width',
  initialScale: 1,
};

export const viewport: Viewport = {
  themeColor: '#059669',
};

export const metadata: Metadata = {
  title: 'e-KHAMARI (স্মার্ট খামারি) | Smart Livestock & Farm Platform',
  description:
    'খামার ব্যবস্থাপনা, স্মার্ট রেশন ক্যালকুলেটর, টেলি-ভেট, ডিজিটাল গরুর হাট এবং পশুখাদ্য ও ইকুইপমেন্টস মার্কেটপ্লেস।',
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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="bn">
      <body className="antialiased min-h-screen bg-slate-50 text-slate-900">
        <AuthProvider>
          <PwaInstallProvider>
            {children}
            <CookieAndInstallPrompts />
          </PwaInstallProvider>
        </AuthProvider>
        <PwaRegister />
      </body>
    </html>
  );
}
