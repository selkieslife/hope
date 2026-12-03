import fs from 'node:fs';
import path from 'node:path';

import productData from '@/content/products';
import { pairings, qrCodes, tables } from '@/content/links';
import { countryOrder, homeCountryPreviews, maxPreviewCards } from '@/content/featured';
import imageManifest from '@/content/image-manifest.json';
import { asList, asString, parseFrontmatter, splitSections } from './frontmatter';
import type {
  Country,
  CultureNote,
  MenuRowItem,
  Pairing,
  Product,
  QrCode,
  Slug,
  Story,
  Table,
} from './types';

/**
 * The single place the app reads content from.
 *
 * Products come from a TypeScript file today; when the Supabase read replaces
 * it, only `allProducts` below changes. Stories and country pages are Markdown
 * on disk so they carry version history and the content agents can draft them.
 */

const CONTENT_DIR = path.join(process.cwd(), 'content');

/* ------------------------------------------------------------------ */
/* Products                                                            */
/* ------------------------------------------------------------------ */

export function allProducts(): Product[] {
  return productData;
}

export function productBySlug(slug: Slug): Product | undefined {
  return productData.find((p) => p.slug === slug);
}

export function productsByCategory(): { category: string; products: Product[] }[] {
  const order = ['Desserts', 'Breads', 'Savouries', 'Coffee', 'Gelato'];
  const groups = new Map<string, Product[]>();
  for (const product of allProducts()) {
    const list = groups.get(product.category) ?? [];
    list.push(product);
    groups.set(product.category, list);
  }
  return [...groups.entries()]
    .sort((a, b) => {
      const ai = order.indexOf(a[0]);
      const bi = order.indexOf(b[0]);
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
    })
    .map(([category, products]) => ({ category, products }));
}

/* ------------------------------------------------------------------ */
/* Stories                                                             */
/* ------------------------------------------------------------------ */

function readMarkdownDir(dir: string): { slug: string; raw: string }[] {
  const full = path.join(CONTENT_DIR, dir);
  if (!fs.existsSync(full)) return [];
  return fs
    .readdirSync(full)
    .filter((f) => f.endsWith('.md'))
    .map((f) => ({
      slug: f.replace(/\.md$/, ''),
      raw: fs.readFileSync(path.join(full, f), 'utf8'),
    }));
}

let storyCache: Map<Slug, Story> | null = null;

export function allStories(): Map<Slug, Story> {
  if (storyCache) return storyCache;

  const map = new Map<Slug, Story>();
  for (const { slug, raw } of readMarkdownDir('stories')) {
    const { data, body } = parseFrontmatter(raw);
    const sections = splitSections(body);
    const section = (name: string) =>
      sections.find((s) => s.heading.toLowerCase() === name)?.body ?? '';

    map.set(asString(data.product) || slug, {
      product: asString(data.product) || slug,
      hook: asString(data.hook),
      taste: asString(data.taste),
      howToEat: asString(data.howToEat) || undefined,
      fromOurKitchen: section('from our kitchen'),
      origin: section('the story'),
      sources: asList(data.sources),
      approvedBy: asString(data.approvedBy),
      approvedOn: asString(data.approvedOn),
    });
  }

  storyCache = map;
  return map;
}

export function storyFor(slug: Slug): Story | undefined {
  return allStories().get(slug);
}

/**
 * The fact-check status. A story or country page is "approved" once a person
 * has signed it off with a date. This no longer gates any visible UI (2 Dec
 * 2026: the on-page draft notice was removed — a "Draft" banner has no place
 * in front of a guest). It still records which content hasn't been checked
 * yet, for internal tracking; see the sanity-check to-do.
 */
export function isApproved(story: Story | Country | undefined): boolean {
  return Boolean(story && story.approvedBy && story.approvedOn);
}

/* ------------------------------------------------------------------ */
/* Countries                                                           */
/* ------------------------------------------------------------------ */

let countryCache: Country[] | null = null;

export function allCountries(): Country[] {
  if (countryCache) return countryCache;

  const out: Country[] = [];
  for (const { slug, raw } of readMarkdownDir('countries')) {
    const { data, body } = parseFrontmatter(raw);
    const sections = splitSections(body);

    const intro =
      sections.find((s) => s.heading.toLowerCase() === 'intro')?.body ?? '';

    const cultureNotes: CultureNote[] = sections
      .filter((s) => s.heading.toLowerCase() !== 'intro')
      .map((s) => {
        // An optional first line of `products: a, b` scopes the note.
        const match = /^products:\s*(.*)\n?/i.exec(s.body);
        return {
          title: s.heading,
          body: match ? s.body.slice(match[0].length).trim() : s.body,
          products: match ? asList(match[1]) : [],
        };
      });

    out.push({
      slug: asString(data.slug) || slug,
      name: asString(data.name),
      hook: asString(data.hook),
      hookProduct: asString(data.hookProduct),
      intro,
      cultureNotes,
      illustration: asString(data.illustration),
      sources: asList(data.sources),
      approvedBy: asString(data.approvedBy),
      approvedOn: asString(data.approvedOn),
    });
  }

  countryCache = sortCountries(out);
  return countryCache;
}

/**
 * Editorial order from content/featured.ts first; any country with content
 * that the list doesn't name follows, alphabetically, so it is never dropped.
 */
export function sortCountries(list: Country[]): Country[] {
  const rank = (slug: Slug) => {
    const i = countryOrder.indexOf(slug);
    return i === -1 ? Number.MAX_SAFE_INTEGER : i;
  };
  return list
    .slice()
    .sort((a, b) => rank(a.slug) - rank(b.slug) || a.name.localeCompare(b.name));
}

/** Countries with content that the editorial order does not name. */
export function unrankedCountries(): Country[] {
  return allCountries().filter((c) => !countryOrder.includes(c.slug));
}

export function countryBySlug(slug: Slug): Country | undefined {
  return allCountries().find((c) => c.slug === slug);
}

/** Countries that actually have products on the live menu. */
export function countriesOnMenu(): Country[] {
  const slugs = new Set(
    allProducts()
      .map((p) => p.originCountry)
      .filter((c): c is Slug => Boolean(c)),
  );
  return allCountries().filter((c) => slugs.has(c.slug));
}

/* ------------------------------------------------------------------ */
/* Links                                                               */
/* ------------------------------------------------------------------ */

/** The country a guest would say an item is from, if any. */
export function primaryCountryForProduct(slug: Slug): Country | undefined {
  const product = productBySlug(slug);
  return product?.originCountry ? countryBySlug(product.originCountry) : undefined;
}

export function productsForCountry(slug: Slug): Product[] {
  return allProducts().filter((p) => p.originCountry === slug);
}

/**
 * The products a country previews on the home page.
 *
 * Curated where content/featured.ts says so; a curated slug that is missing
 * from the catalogue or belongs to another country is skipped (and reported
 * at build time) rather than swapped for something else. Never padded.
 */
export function homePreviewFor(slug: Slug): Product[] {
  const curated = homeCountryPreviews[slug];
  if (curated) {
    const out: Product[] = [];
    for (const productSlug of curated) {
      const product = productBySlug(productSlug);
      if (!product || product.originCountry !== slug) {
        console.warn(
          `[featured] home preview for ${slug}: "${productSlug}" is not an active ${slug} product; skipped`,
        );
        continue;
      }
      out.push(product);
    }
    return out.slice(0, maxPreviewCards);
  }
  return productsForCountry(slug)
    .slice()
    .sort((a, b) => Number(b.signature) - Number(a.signature))
    .slice(0, maxPreviewCards);
}

/* ------------------------------------------------------------------ */
/* Images                                                              */
/* ------------------------------------------------------------------ */

interface ManifestEntry {
  width: number;
  height: number;
  variants?: { src: string; width: number }[];
}

const manifest = imageManifest as Record<string, ManifestEntry>;

/** Intrinsic size and responsive variants for an image, where known. */
export interface ImageProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  srcSet?: string;
  position?: string;
}

export function imageProps(src: string, alt: string, position?: string): ImageProps {
  const entry = src ? manifest[src] : undefined;
  return {
    src,
    alt,
    width: entry?.width,
    height: entry?.height,
    srcSet: entry?.variants?.length
      ? entry.variants.map((v) => `${v.src} ${v.width}w`).join(', ')
      : undefined,
    position,
  };
}

/** The product's standard photograph, used everywhere except the hero deck. */
export function productImage(product: Product): ImageProps {
  return imageProps(product.image, product.imageAlt, product.imagePosition);
}

/**
 * The hero postcard image: a dedicated hero photo where one has been
 * supplied, otherwise the standard product photo.
 */
export function heroImage(product: Product): ImageProps {
  if (product.heroImage) {
    return imageProps(
      product.heroImage,
      product.heroImageAlt || product.imageAlt,
      product.heroImagePosition,
    );
  }
  return imageProps(product.image, product.imageAlt, product.heroImagePosition ?? product.imagePosition);
}

export function pairingsFor(slug: Slug): { product: Product; reason: string }[] {
  return pairings
    .filter((p) => p.from === slug)
    .map((p) => ({ product: productBySlug(p.to), reason: p.reason }))
    .filter((x): x is { product: Product; reason: string } => Boolean(x.product));
}

/* ------------------------------------------------------------------ */
/* View models                                                         */
/* ------------------------------------------------------------------ */

/**
 * Flatten a product into a menu row.
 *
 * Rows render inside the client-side menu view, so everything they need is
 * resolved here, on the server, and handed over as plain data. The line shown
 * is the story hook where there is one: the hook is written to make someone
 * want the thing, which the POS description is not.
 */
export function toRow(product: Product): MenuRowItem {
  const story = storyFor(product.slug);
  const country = primaryCountryForProduct(product.slug);
  const img = productImage(product);
  return {
    slug: product.slug,
    name: product.name,
    line: story?.hook ?? product.blurb,
    from: country?.name ?? '',
    image: product.image,
    imageAlt: product.imageAlt,
    imageWidth: img.width,
    imageHeight: img.height,
    imageSrcSet: img.srcSet,
    imagePosition: img.position,
    category: product.category,
    countrySlug: country?.slug ?? '',
  };
}

export function toRows(items: Product[]): MenuRowItem[] {
  return items.map(toRow);
}

/* ------------------------------------------------------------------ */
/* Tables and QR                                                       */
/* ------------------------------------------------------------------ */

export function tableById(id: string): Table | undefined {
  return tables.find((t) => t.id === id);
}

export function allTables(): Table[] {
  return tables;
}

export function allQrCodes(): QrCode[] {
  return qrCodes;
}

export { pairings, tables, qrCodes };
export type { Pairing };
