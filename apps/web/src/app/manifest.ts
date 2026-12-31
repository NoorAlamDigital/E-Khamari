import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'e-KHAMARI (স্মার্ট খামারি)',
    short_name: 'e-KHAMARI',
    description:
      'খামার ব্যবস্থাপনা, স্মার্ট রেশন ক্যালকুলেটর, টেলি-ভেট, ডিজিটাল গরুর হাট এবং পশুখাদ্য ও ইকুইপমেন্টস মার্কেটপ্লেস।',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    prefer_related_applications: false,
    background_color: '#ffffff',
    theme_color: '#059669',
    icons: [
      {
        src: '/pwa-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-maskable-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
