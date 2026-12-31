import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AuthProvider } from '@/lib/auth-context';

export const viewport: Viewport = {
  themeColor: '#059669',
};

export const metadata: Metadata = {
  title: 'e-KHAMARI (স্মার্ট খামারি) | Smart Livestock & Farm Platform',
  description:
    'খামার ব্যবস্থাপনা, স্মার্ট রেশন ক্যালকুলেটর, টেলি-ভেট, ডিজিটাল গরুর হাট এবং পশুখাদ্য ও ইকুইপমেন্টস মার্কেটপ্লেস।',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="bn">
      <body className="antialiased min-h-screen bg-slate-50 text-slate-900">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
