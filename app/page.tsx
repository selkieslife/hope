import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import Link from 'next/link';
import {
  countriesOnMenu,
  primaryCountryForProduct,
  productBySlug,
  productsForCountry,
  storyFor,
} from '@/lib/content';
import { site } from '@/lib/site';
import { PostcardDeck, type Postcard } from '@/components/PostcardDeck';
import { VisitBlock } from '@/components/VisitBlock';
import { CountryExplorer, type CountryEntry } from '@/components/CountryExplorer';
import { trackExposure } from '@/lib/analytics/attrs';

export const metadata: Metadata = pageMeta({
  title: site.titleSuffix,
  description:
    'Explore Japanese cream puffs, tiramisu, artisan breads and coffee at Selkie’s, on the first floor of The Walk in Hiranandani Estate, Thane West.',
  path: '/',
});

/**
 * Home. The deck is the first thing seen: one postcard per signature item that
 * has a photograph. Add a slug here once its photo is in /public/img/products.
 */
const deckSlugs = [
  'japanese-cream-puff',
  'rigo-jancsi',
  'tiramisu',
  'dark-chocolate-babka',
];

function buildDeck(): Postcard[] {
  const cards: Postcard[] = [];
  for (const slug of deckSlugs) {
    const product = productBySlug(slug);
    const story = storyFor(slug);
    if (!product || !product.image || !story) continue;
    const country = primaryCountryForProduct(slug);
    cards.push({
      slug,
      name: product.name,
      image: product.image,
      imageAlt: product.imageAlt,
      from: country?.name ?? '',
      fromSlug: country?.slug ?? '',
      category: product.category,
      hook: story.hook,
      taste: story.taste,
      howToEat: story.howToEat,
    });
  }
  return cards;
}

/** Up to three products per country, signature first. */
function buildExplorer(): CountryEntry[] {
  return countriesOnMenu().map((country) => {
    const items = productsForCountry(country.slug)
      .slice()
      .sort((a, b) => Number(b.signature) - Number(a.signature))
      .slice(0, 3);
    return {
      slug: country.slug,
      name: country.name,
      cards: items.map((product) => {
        const story = storyFor(product.slug);
        return {
          slug: product.slug,
          name: product.name,
          category: product.category,
          hook: story?.hook ?? product.blurb,
          taste: story?.taste,
        };
      }),
    };
  });
}

export default function Home() {
  const cards = buildDeck();
  const explorerCountries = buildExplorer();

  return (
    <>
      <section className="section ground-pink home-hero">
        <div className="wrap home-hero__grid">
          <div>
            <p className="eyebrow">The Walk, Hiranandani Estate, Thane</p>
            <h1 className="home-hero__title">{site.tagline}</h1>
            <p className="lede">{site.oneLiner}</p>
            <div className="actions">
              <Link className="btn btn--primary" href="/menu">
                Open the World Menu
              </Link>
              <Link className="btn" href="/visit">
                Find us upstairs
              </Link>
            </div>
          </div>
          {cards.length ? <PostcardDeck cards={cards} /> : null}
        </div>
      </section>

      <section
        className="section wrap"
        {...trackExposure('section_view', { section_id: 'country_explorer' })}
      >
        <p className="eyebrow">The World</p>
        <h2>Where to next?</h2>
        <p className="lede">
          Pick a country and we&rsquo;ll stamp it: its own table, its own
          story, and what we bake from it.
        </p>
        {explorerCountries.length ? (
          <CountryExplorer countries={explorerCountries} />
        ) : null}
      </section>

      <section className="section ground-blue">
        <div className="wrap">
          <VisitBlock heading="Come and taste it" />
          <p className="meta" style={{ marginTop: '1rem' }}>
            First time? <Link href="/visit">See the walk up, step by step →</Link>
          </p>
        </div>
      </section>

      <section
        className="section wrap"
        {...trackExposure('section_view', { section_id: 'home_services' })}
      >
        <ul className="cards">
          <li className="card">
            <Link href="/cakes">
              <h3>Custom cakes</h3>
            </Link>
            <p>Tell us the occasion and we will quote you.</p>
          </li>
          <li className="card">
            <Link href="/gifting/corporate">
              <h3>Corporate gifting</h3>
            </Link>
            <p>Boxes for teams and clients.</p>
          </li>
          <li className="card">
            <Link href="/gifting/events">
              <h3>Weddings &amp; events</h3>
            </Link>
            <p>Desserts and breads, supplied to your event.</p>
          </li>
        </ul>
      </section>
    </>
  );
}
