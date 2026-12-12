import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import Link from 'next/link';
import {
  countriesOnMenu,
  heroImage,
  homePreviewFor,
  primaryCountryForProduct,
  productBySlug,
  productImage,
  storyFor,
} from '@/lib/content';
import { defaultHomeCountry, heroSequence, madeHereLabel } from '@/content/featured';
import { site } from '@/lib/site';
import { PostcardDeck, type Postcard } from '@/components/PostcardDeck';
import { VisitBlock } from '@/components/VisitBlock';
import { CountryExplorer, type CountryEntry } from '@/components/CountryExplorer';
import { trackExposure } from '@/lib/analytics/attrs';

export const metadata: Metadata = pageMeta({
  title: site.titleSuffix,
  description:
    'Savouries and coffee from 8:30am, Japanese cream puffs, tiramisu and artisan breads till late. Selkie’s is on the first floor of The Walk, Hiranandani Estate, Thane West.',
  path: '/',
});

/**
 * Home. The deck is the first thing seen, in the order set by `heroSequence`
 * in content/featured.ts. A card joins the deck only once its product has a
 * photograph and a story, so nothing half-made goes live; the build log says
 * which are waiting.
 */
function buildDeck(): Postcard[] {
  const cards: Postcard[] = [];
  const waiting: string[] = [];
  for (const slug of heroSequence) {
    const product = productBySlug(slug);
    const story = storyFor(slug);
    const img = product ? heroImage(product) : undefined;
    if (!product || !img?.src || !img.alt || !story) {
      waiting.push(
        `${slug} (${[
          !product && 'no product record',
          product && !img?.src && 'no photo',
          product && img?.src && !img.alt && 'no alt text',
          !story && 'no story',
        ]
          .filter(Boolean)
          .join(', ')})`,
      );
      continue;
    }
    const country = primaryCountryForProduct(slug);
    cards.push({
      slug,
      name: product.name,
      image: img.src,
      imageAlt: img.alt,
      imageWidth: img.width,
      imageHeight: img.height,
      imageSrcSet: img.srcSet,
      imagePosition: img.position,
      from: country?.name ?? '',
      fromSlug: country?.slug ?? '',
      category: product.category,
      // Selkie's own creations carry an honest origin, never a borrowed one.
      stamp: country ? country.name : madeHereLabel.stamp,
      stampPlace: country ? undefined : madeHereLabel.place,
      originLine: country ? `From ${country.name}` : madeHereLabel.full,
      hook: story.hook,
      taste: story.taste,
      howToEat: story.howToEat,
    });
  }
  if (waiting.length) {
    console.warn(`[featured] hero postcards waiting: ${waiting.join('; ')}`);
  }
  return cards;
}

/** Each country's home preview, in the editorial country order. */
function buildExplorer(): CountryEntry[] {
  return countriesOnMenu().map((country) => ({
    slug: country.slug,
    name: country.name,
    cards: homePreviewFor(country.slug).map((product) => {
      const story = storyFor(product.slug);
      const img = product.image ? productImage(product) : undefined;
      return {
        slug: product.slug,
        name: product.name,
        category: product.category,
        hook: story?.hook ?? product.blurb,
        taste: story?.taste || undefined,
        image: img?.src,
        imageAlt: img?.alt,
        imageWidth: img?.width,
        imageHeight: img?.height,
        imageSrcSet: img?.srcSet,
        imagePosition: img?.position,
      };
    }),
  }));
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
            <h1 className="home-hero__title">{site.h1}</h1>
            <p className="home-hero__tagline">{site.tagline}</p>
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
          <CountryExplorer countries={explorerCountries} initial={defaultHomeCountry} />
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
            <p>See cakes we’ve made, or plan one of your own.</p>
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
          <li className="card">
            <Link href="/parties">
              <h3>Private gatherings</h3>
            </Link>
            <p>Birthdays, kitty parties and workshops, hosted upstairs.</p>
          </li>
        </ul>
      </section>
    </>
  );
}
