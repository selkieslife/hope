import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  allProducts,
  pairingsFor,
  primaryCountryForProduct,
  productBySlug,
  productImage,
  storyFor,
} from '@/lib/content';
import { paragraphs } from '@/lib/frontmatter';
import { Plate, Prose, Sources } from '@/components/Bits';
import { trackExposure, trackProductCard } from '@/lib/analytics/attrs';
import { categoryValue, countryValue } from '@/lib/analytics/schema';
import { loadCakeCatalogue } from '@/lib/cakes';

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
  // The title carries the words people actually search with. The dish name
  // stays natural; the place goes in the title and the page's
  // visit line, so the owned page can compete for "<dish> Thane" searches.
  const title = `${product.name} in Thane West | Selkie's at The Walk`;

  return pageMeta({
    title,
    description: story?.hook ?? product.blurb,
    path: `/menu/${product.slug}/`,
    type: 'article',
    // A dish shared on WhatsApp shows the dish, where we have its photo.
    // JPEG share cards live in /public/img/og/<slug>.jpg (WhatsApp previews
    // don't reliably show WebP). No card yet: the default image is used.
    image: existsSync(join(process.cwd(), 'public/img/og', `${product.slug}.jpg`))
      ? { url: `/img/og/${product.slug}.jpg`, width: 1200, height: 630, alt: product.imageAlt }
      : undefined,
  });
}

/**
 * One item, one permanent address, two ways of reading it.
 *
 * The page is the same whether a guest arrives by tapping the menu, searching
 * for the dish, scanning the name tag beside it, or browsing a country. What
 * changes is the framing around the content, not the content itself — which
 * is why there is one page for Google to index rather than four near
 * duplicates.
 *
 * DEC W-14: the history is public, because it is the thing that makes someone
 * want to come. What is held back for the room is "From our kitchen" and the
 * pairings — the part a guest can only get by being here.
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
  const primary = primaryCountryForProduct(item);
  const pairs = pairingsFor(item);
  // Reciprocal link to /cakes/, only where the owner has approved this dish
  // as a whole celebration cake (Cake Desk flavour, celebration-eligible).
  const celebration = (await loadCakeCatalogue()).flavours.find(
    (f) => f.celebration && f.cafe_product === item,
  );
  const productCtx = {
    product_id: product.slug,
    product_country: countryValue(product.originCountry),
  };

  return (
    <>
      <article className="section wrap">
        <Link href="/menu" className="backlink">
          ← The World Menu
        </Link>

        <div style={{ maxWidth: '26rem', marginBottom: '1.5rem' }}>
          <Plate {...productImage(product)} wide priority />
        </div>

        <p className="eyebrow">{primary ? primary.name : 'Ours'}</p>

        <h1>{product.name}</h1>
        <p className="meta">
          At Selkie&rsquo;s, 1st floor, The Walk, Hiranandani Estate, Thane
          West &middot; <Link href="/visit">How to find us</Link>
        </p>
        {celebration ? (
          <p className="meta">
            Also made as a whole celebration cake.{' '}
            <Link href={`/cakes/#flavour-${celebration.slug}`}>Plan a {celebration.name.toLowerCase()} cake →</Link>
          </p>
        ) : null}

        {story ? (
          <>
            <p className="lede">{story.hook}</p>

            {story.taste ? (
              <section className="layer">
                <p className="layer__label">How it tastes</p>
                <p>{story.taste}</p>
                {story.howToEat ? <p>{story.howToEat}</p> : null}
              </section>
            ) : null}

            {/* Held back outside: this is the line a guest gets in the room. */}
            {story.fromOurKitchen ? (
              <section
                className="layer only-cafe"
                {...trackExposure('section_view', { section_id: 'kitchen_story', ...productCtx })}
              >
                <p className="layer__label">From our kitchen</p>
                <Prose paragraphs={paragraphs(story.fromOurKitchen)} />
              </section>
            ) : null}

            <section
              className="layer"
              {...trackExposure('section_view', { section_id: 'product_story', ...productCtx })}
            >
              <p className="layer__label">The story</p>
              <Prose paragraphs={paragraphs(story.origin)} />
            </section>

            {/* Outside: the reason to come in. */}
            {primary ? (
              <div
                className="tease only-outside"
                {...trackExposure('section_view', { section_id: 'visit_tease', ...productCtx })}
              >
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
                  {pairs.map((pair, i) => (
                    <li className="card" key={pair.product.slug}>
                      <Link
                        href={`/menu/${pair.product.slug}`}
                        {...trackProductCard({
                          product_id: pair.product.slug,
                          product_name: pair.product.name,
                          product_country: countryValue(pair.product.originCountry),
                          category: categoryValue(pair.product.category),
                          list_id: 'product_pairings',
                          list_position: i + 1,
                          source_section: 'product_pairings',
                          interaction_type: 'detail_page',
                        })}
                      >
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
            <div className="actions">
              <Link className="btn btn--primary" href="/visit">
                Find us upstairs
              </Link>
              {primary ? (
                <Link className="btn" href={`/world/${primary.slug}`}>
                  More from {primary.name}
                </Link>
              ) : null}
            </div>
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
