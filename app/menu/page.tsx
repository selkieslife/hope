import type { Metadata } from 'next';
import { allProducts, countriesOnMenu, productsForCountry, toRow } from '@/lib/content';
import { MenuViews, type CountryGroup, type CravingGroup } from '@/components/MenuViews';
import type { CravingKind, Product } from '@/lib/types';

export const metadata: Metadata = {
  title: "The World Menu | Selkie's, The Walk, Thane",
  description:
    'Desserts, breads, savouries and coffee from around the world — browse by country, or by what you feel like.',
};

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

  return (
    <>
      <section className="section wrap">
        <p className="eyebrow">The World Menu</p>
        <h1>Travel the world, one bite at a time.</h1>
        <p className="lede">
          Everything here comes from somewhere. Browse by country if you want
          to wander, or by craving if you already know what you feel like.
        </p>

        <MenuViews countries={countries} cravings={cravings} />
      </section>

      <MenuSchema />
    </>
  );
}

/** Menu markup for search. Prices are deliberately absent. */
function MenuSchema() {
  const sections = new Map<string, Product[]>();
  for (const product of allProducts()) {
    const list = sections.get(product.category) ?? [];
    list.push(product);
    sections.set(product.category, list);
  }

  const data = {
    '@context': 'https://schema.org',
    '@type': 'Menu',
    name: "Selkie's World Menu",
    hasMenuSection: [...sections.entries()].map(([name, items]) => ({
      '@type': 'MenuSection',
      name,
      hasMenuItem: items.map((item) => ({
        '@type': 'MenuItem',
        name: item.name,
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
