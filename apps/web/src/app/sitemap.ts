import type { MetadataRoute } from 'next';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://ekhamari.com';

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  const routes = [
    { path: '', changeFrequency: 'weekly' as const, priority: 1.0 },
    { path: '/login', changeFrequency: 'monthly' as const, priority: 0.6 },
    { path: '/dashboard', changeFrequency: 'weekly' as const, priority: 0.9 },
    { path: '/dashboard/ration', changeFrequency: 'weekly' as const, priority: 0.9 },
    { path: '/dashboard/cattle', changeFrequency: 'weekly' as const, priority: 0.8 },
    { path: '/dashboard/feeds', changeFrequency: 'daily' as const, priority: 0.8 },
    { path: '/dashboard/marketplace', changeFrequency: 'daily' as const, priority: 0.8 },
    { path: '/dashboard/tele-vet', changeFrequency: 'weekly' as const, priority: 0.8 },
    { path: '/dashboard/rakhal', changeFrequency: 'weekly' as const, priority: 0.7 },
    { path: '/dashboard/equipment', changeFrequency: 'weekly' as const, priority: 0.7 },
    { path: '/dashboard/ledger', changeFrequency: 'weekly' as const, priority: 0.7 },
  ];

  return routes.map((route) => ({
    url: `${SITE_URL}${route.path}`,
    lastModified,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
