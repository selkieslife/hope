import type { Metadata } from 'next';
import { site } from './site';

/** Default social preview: interior photo + logo + name + location, 1200x630. */
export const defaultOgImage = {
  url: '/img/og/selkies-og.jpg',
  width: 1200,
  height: 630,
  alt: 'Inside Selkie’s Café & Bakery, 1st floor, The Walk, Hiranandani Estate, Thane West',
};

/**
 * One call per page for title, description, canonical and the social
 * preview (Open Graph for WhatsApp/Instagram/Facebook, Twitter card for X).
 *
 * Next replaces, rather than merges, a parent's openGraph object, so every
 * page builds its own here. Without that, a shared /cakes link would carry
 * the home page's title and no picture.
 */
export function pageMeta({
  title,
  description,
  path,
  image,
  type = 'website',
}: {
  title: string;
  description: string;
  path: string;
  image?: { url: string; width?: number; height?: number; alt: string };
  type?: 'website' | 'article';
}): Metadata {
  const images = [image ?? defaultOgImage];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      siteName: 'Selkie’s Café & Bakery',
      locale: 'en_IN',
      type,
      images,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: images.map((i) => i.url),
    },
  };
}
