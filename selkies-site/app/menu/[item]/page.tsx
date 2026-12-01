import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  allProducts,
  countriesForProduct,
  isApproved,
  pairingsFor,
  primaryCountryForProduct,
  productBySlug,
  storyFor,
} from '@/lib/content';
import { paragraphs } from '@/lib/frontmatter';
import { DraftNotice, Plate, Prose, Sources } from '@/components/Bits';

export function generateStaticParams() {
  return allProducts().map((p) => ({ item: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ item: string }>;
}): Promise<Metadata> {
  const { item } = await params;
  const product = productBySlug(item);
  if (!product) return {};
  const story = storyFor(item);
  const country = primaryCountryForProduct(item);

  // The title carries the words people actually search with -- the dish name
  // plus, where there is one, the country. "What is rigo jancsi" is a real
  // query, and this is the page that can answer it.
  const title = country
    ? `${product.name} — a ${country.name} classic | Selkie's, Thane`
    : `${product.name} | Selkie's, Thane`;

  return {
    title,
    description: story?.hook ?? product.blurb,
    openGraph: {
      title: `${product.name} | Selkie's`,
      description: story?.hook ?? product.blurb,
      type: 'article',
    },
  };
}

/**
 * One item, one permanent address, two ways of reading it.
 *
 * The page is the same whether a guest arrives by tapping the menu, searching
 * for the dish, scanning the name tag beside it, or browsing a country. What
 * changes is the framing around the content, not the content itself -- which
 * is why there is one page for Google to index rather than four near
 * duplicates.
 *
 * DEC W-14: the history is public, because it is the thing that makes someone
 * want to come. What is held back for the room is "From our kitchen" and the
 * pairings -- the part a guest can only get by being here.
 */
export default async function ItemPage({
  params,
}: {
  params: Promise<{ item: string }>;
}) {
  const { item } = await params;
  const product = productBySlug(item);
  if (!product) notFound();

  const story = storyFor(item);
  const links = countriesForProduct(item);
  const primary = primaryCountryForProduct(item);
  const pairs = pairingsFor(item);

  return (
    <>
      <article className="section wrap">
        <Link href="/menu" className="backlink">
          ← The World Menu
        </Link>

        <div style={{ maxWidth: '26rem', marginBottom: '1.5rem' }}>
          <Plate image={product.image} alt={product.imageAlt} wide />
        </div>

        {links.length > 0 ? (
          <p className="eyebrow">
            {links
              .map((l) =>
                l.role === 'origin'
                  ? l.country.name
                  : `Inspired by ${l.country.name}`,
              )
              .join(' · ')}
          </p>
        ) : (
          <p className="eyebrow">Ours</p>
        )}

        <h1>{product.name}</h1>

        {story ? (
          <>
            <p className="lede">{story.hook}</p>

            {story.freshness ? (
              <p className="freshness">{story.freshness}</p>
            ) : null}

            <section className="layer">
              <p className="layer__label">How it tastes</p>
              <p>{story.taste}</p>
              {story.howToEat ? <p>{story.howToEat}</p> : null}
            </section>

            {/* Held back outside: this is the line a guest gets in the room. */}
            <section className="layer only-cafe">
              <p className="layer__label">From our kitchen</p>
              {!isApproved(story) ? <DraftNotice what="note" /> : null}
              <Prose paragraphs={paragraphs(story.fromOurKitchen)} />
            </section>

            <section className="layer">
              <p className="layer__label">The story</p>
              {!isApproved(story) ? <DraftNotice what="story" /> : null}
              <Prose paragraphs={paragraphs(story.origin)} />
            </section>

            {/* Outside: the reason to come in. */}
            {primary ? (
              <div className="tease only-outside">
                <p>
                  There&rsquo;s one more part to this that we only tell at the
                  table — how we make it, and why. Come and find the{' '}
                  {primary.name} table.
                </p>
                <div className="actions">
                  <Link className="btn btn--primary" href="/visit">
                    Find us upstairs
                  </Link>
                  <Link className="btn" href={`/world/${primary.slug}`}>
                    More from {primary.name}
                  </Link>
                </div>
              </div>
            ) : null}

            {/* In the cafe: what to have next. */}
            {pairs.length ? (
              <section className="layer only-cafe">
                <p className="layer__label">Pair it with</p>
                <ul className="cards">
                  {pairs.map((pair) => (
                    <li className="card" key={pair.product.slug}>
                      <Link href={`/menu/${pair.product.slug}`}>
                        <h3>{pair.product.name}</h3>
                      </Link>
                      <p>{pair.reason}</p>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {primary ? (
              <section className="layer only-cafe">
                <p className="layer__label">Keep going</p>
                <p>
                  <Link href={`/world/${primary.slug}`}>
                    Everything we make from {primary.name} →
                  </Link>
                </p>
              </section>
            ) : null}

            <Sources items={story.sources} />
          </>
        ) : (
          <>
            <p className="lede">{product.blurb}</p>
            <p className="meta">
              No story written for this one yet.
            </p>
          </>
        )}
      </article>

      {story ? <ArticleSchema name={product.name} description={story.hook} /> : null}
    </>
  );
}

function ArticleSchema({
  name,
  description,
}: {
  name: string;
  description: string;
}) {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: name,
    description,
    about: { '@type': 'Thing', name },
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
