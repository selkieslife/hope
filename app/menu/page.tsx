import type { Metadata } from 'next';
import { allProducts, countriesOnMenu, productsForCountry, toRow } from '@/lib/content';
import { MenuViews, type CountryGroup, type CravingGroup } from '@/components/MenuViews';
import type { CravingKind, Product } from '@/lib/types';
import { site } from '@/lib/site';

export const metadata: Metadata = {
  title: "World Menu — Desserts, Bakes & Coffee | Selkie's, Hiranandani Estate",
  description:
    'Desserts, artisan breads, savouries and coffee from around the world at Selkie’s, The Walk, Hiranandani Estate, Thane West. Browse by country or by craving.',
  // ?view=craving is the same page in a different view; one canonical.
  alternates: { canonical: '/menu/' },
};

/**
 * Menu sections for drinks that are not coffee. Category is POS-owned and
 * files these under Coffee; the guest-facing grouping and the Menu markup
 * separate them without touching the POS data.
 */
const otherDrinks = new Set([
  'kashmiri-kahwa',
  'blue-lime-pop',
  'citrus-burst',
  'make-your-own-boba',
  'mango-punch',
]);

function sectionFor(product: Product): string {
  if (product.category === 'Coffee' && otherDrinks.has(product.slug)) return 'Other drinks';
  return product.category;
}

/**
 * One menu, two ways in.
 *
 * The World Menu is not a section beside the menu; it is the menu, arranged
 * by country. That is the whole reason a guest can move between deciding what
 * to order and discovering where it came from without ever feeling they
 * changed section.
 */
export default function MenuPage() {
  const countries: CountryGroup[] = countriesOnMenu().map((country) => ({
    slug: country.slug,
    name: country.name,
    hook: country.hook,
    items: productsForCountry(country.slug).map((product) => toRow(product)),
  }));

  const labels: Record<CravingKind, string> = {
    sweet: 'Something sweet',
    savoury: 'Something savoury',
    drink: 'Something to drink',
  };

  const cravings: CravingGroup[] = (['sweet', 'savoury', 'drink'] as CravingKind[]).map(
    (key) => ({
      key,
      label: labels[key],
      items: allProducts()
        .filter((p: Product) => p.craving === key)
        .map((p) => ({ ...toRow(p), profile: p.profile })),
    }),
  );

  const uncountried = allProducts().filter((p) => !p.originCountry);
  // One jump link and one section per remaining menu section (Coffee, Other
  // drinks, Gelato, ...), in the order they first appear.
  const otherSections = [...new Set(uncountried.map(sectionFor))];
  const others = otherSections.map((name) => ({
    key: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    label: name,
    items: uncountried.filter((p) => sectionFor(p) === name).map((p) => toRow(p)),
  }));

  return (
    <>
      <section className="section wrap">
        <p className="eyebrow">Travel the world, one bite at a time</p>
        <h1>World Menu — desserts, bakes and coffee</h1>
        <p className="lede">
          Everything here comes from somewhere. Browse by country if you want
          to wander, or by craving if you already know what you feel like.
        </p>

        <MenuViews countries={countries} cravings={cravings} others={others} />
      </section>

      <MenuSchema />
    </>
  );
}

/** Menu markup for search. Prices are deliberately absent. */
function MenuSchema() {
  const sections = new Map<string, Product[]>();
  for (const product of allProducts()) {
    const name = sectionFor(product);
    const list = sections.get(name) ?? [];
    list.push(product);
    sections.set(name, list);
  }

  const data = {
    '@context': 'https://schema.org',
    '@type': 'Menu',
    '@id': `${site.url}/menu/#menu`,
    url: `${site.url}/menu/`,
    name: "Selkie's World Menu",
    hasMenuSection: [...sections.entries()].map(([name, items]) => ({
      '@type': 'MenuSection',
      name,
      hasMenuItem: items.map((item) => ({
        '@type': 'MenuItem',
        name: item.name,
        url: `${site.url}/menu/${item.slug}/`,
        description: item.blurb,
        ...(item.diet.includes('veg')
          ? { suitableForDiet: 'https://schema.org/VegetarianDiet' }
          : {}),
      })),
    })),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
