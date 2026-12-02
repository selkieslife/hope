import fs from 'node:fs';
import path from 'node:path';

import productData from '@/content/products';
import { pairings, productCountries, qrCodes, tables } from '@/content/links';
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
      freshness: asString(data.freshness) || undefined,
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
 * The fact-check gate. A story is only "approved" when a person has signed it
 * off with a date; until then the page renders but carries a visible draft
 * notice, so an unchecked historical claim can never ship quietly.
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

  countryCache = out.sort((a, b) => a.name.localeCompare(b.name));
  return countryCache;
}

export function countryBySlug(slug: Slug): Country | undefined {
  return allCountries().find((c) => c.slug === slug);
}

/** Countries that actually have products on the live menu. */
export function countriesOnMenu(): Country[] {
  const slugs = new Set(productCountries.map((link) => link.country));
  return allCountries().filter((c) => slugs.has(c.slug));
}

/* ------------------------------------------------------------------ */
/* Links                                                               */
/* ------------------------------------------------------------------ */

export function countriesForProduct(
  slug: Slug,
): { country: Country; role: 'origin' | 'inspired-by' }[] {
  return productCountries
    .filter((link) => link.product === slug)
    .map((link) => ({ country: countryBySlug(link.country), role: link.role }))
    .filter((x): x is { country: Country; role: 'origin' | 'inspired-by' } =>
      Boolean(x.country),
    );
}

/** The country a guest would say an item is from. Origin wins over inspired-by. */
export function primaryCountryForProduct(slug: Slug): Country | undefined {
  const links = countriesForProduct(slug);
  return (links.find((l) => l.role === 'origin') ?? links[0])?.country;
}

export function productsForCountry(
  slug: Slug,
): { product: Product; role: 'origin' | 'inspired-by' }[] {
  return productCountries
    .filter((link) => link.country === slug)
    .map((link) => ({ product: productBySlug(link.product), role: link.role }))
    .filter((x): x is { product: Product; role: 'origin' | 'inspired-by' } =>
      Boolean(x.product),
    );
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
  return {
    slug: product.slug,
    name: product.name,
    line: story?.hook ?? product.blurb,
    from: country?.name ?? '',
    image: product.image,
    imageAlt: product.imageAlt,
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

export { pairings, productCountries, tables, qrCodes };
export type { Pairing };
