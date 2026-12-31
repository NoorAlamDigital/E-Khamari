import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'e-KHAMARI (স্মার্ট খামারি)',
    short_name: 'e-KHAMARI',
    description:
      'স্মার্ট খামার ব্যবস্থাপনা, রেশন ক্যালকুলেটর, টেলি-ভেট, ডিজিটাল গরুর হাট এবং পশুখাদ্য ও ইকুইপমেন্টস মার্কেটপ্লেস।',
    start_url: '/dashboard',
    display: 'standalone',
    background_color: '#f8fafc',
    theme_color: '#059669',
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
