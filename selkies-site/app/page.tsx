import Link from 'next/link';
import {
  countriesOnMenu,
  isApproved,
  primaryCountryForProduct,
  productBySlug,
  storyFor,
} from '@/lib/content';
import { site } from '@/lib/site';
import { PostcardDeck, type Postcard } from '@/components/PostcardDeck';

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
      approved: isApproved(story),
    });
  }
  return cards;
}

export default function Home() {
  const cards = buildDeck();
  const countries = countriesOnMenu();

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
        <h2>Pick a country</h2>
        <p className="lede">
          Each one has its own table, its own story and what we bake from it.
        </p>
        <ul className="pills">
          {countries.map((country) => (
            <li key={country.slug}>
              <Link className="btn" href={`/world/${country.slug}`}>
                {country.name}
              </Link>
            </li>
          ))}
        </ul>
        <p className="meta">
          <Link href="/menu">Or browse everything on the World Menu</Link>
        </p>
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
