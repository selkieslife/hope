import type { Metadata } from 'next';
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
import { CountryExplorer, type CountryEntry } from '@/components/CountryExplorer';

export const metadata: Metadata = {
  description:
    'Explore Japanese cream puffs, tiramisu, artisan breads and coffee at Selkie’s, on the first floor of The Walk in Hiranandani Estate, Thane West.',
  alternates: { canonical: '/' },
};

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

      <section className="section wrap">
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
        <div className="wrap home-visit">
          <img
            className="home-visit__photo"
            src="/img/places/inside.webp"
            alt="Inside Selkie's"
          />
          <div>
            <p className="eyebrow">Visit</p>
            <h2>Come and taste it</h2>
            <p>
              {site.address.line1}, {site.address.line2}.{' '}
              {site.address.locality}. Look for us on the{' '}
              {site.address.floorCue}.
            </p>
            <div className="actions">
              <Link className="btn btn--primary" href="/visit">
                The walk up
              </Link>
              <a className="btn" href={`https://wa.me/${site.whatsapp}`}>
                WhatsApp us
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="section wrap">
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
