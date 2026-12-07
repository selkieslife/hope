import type { MetadataRoute } from 'next';
import { allCountries, allProducts } from '@/lib/content';
import { site } from '@/lib/site';

export const dynamic = 'force-static';

/**
 * Finished, indexable, canonical URLs only. The QR hops (/m, /q, /t) are
 * noindex redirects and stay out.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const core = [
    '/',
    '/visit/',
    '/menu/',
    '/cakes/',
    '/parties/',
    '/pet-friendly/',
    '/gifting/corporate/',
    '/gifting/office-snack-boxes/',
    '/gifting/events/',
  ];
  return [
    ...core.map((path) => ({ url: `${site.url}${path}` })),
    ...allProducts().map((p) => ({ url: `${site.url}/menu/${p.slug}/` })),
    ...allCountries().map((c) => ({ url: `${site.url}/world/${c.slug}/` })),
  ];
}
