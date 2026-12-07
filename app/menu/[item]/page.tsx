import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { Metadata } from 'next';
import { dishDescription, pageMeta } from '@/lib/seo';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  allProducts,
  pairingsFor,
  primaryCountryForProduct,
  productBySlug,
  productImage,
  productsForCountry,
  storyFor,
} from '@/lib/content';
import { paragraphs } from '@/lib/frontmatter';
import { Plate, Prose, Sources } from '@/components/Bits';
import { trackExposure, trackProductCard } from '@/lib/analytics/attrs';
import { categoryValue, countryValue } from '@/lib/analytics/schema';
import { loadCakeCatalogue } from '@/lib/cakes';
import { site } from '@/lib/site';
import type { Product } from '@/lib/types';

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
    description: dishDescription(story?.hook ?? product.blurb),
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
  /**
   * Three more dishes to go to from here.
   *
   * The audit found dish pages at roughly 310 words with no internal links
   * out except the breadcrumb, so each one sat on its own. Pairings already
   * exist but are deliberately held for the room (DEC W-14), which left the
   * outside view with nothing. These are siblings from the same country,
   * falling back to the same POS category for a dish that carries no
   * passport.
   */
  const related = (
    primary
      ? productsForCountry(primary.slug)
      : allProducts().filter((candidate) => candidate.category === product.category)
  )
    .filter((candidate) => candidate.slug !== product.slug && candidate.channels.includes('outlet'))
    .slice(0, 3);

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
                <h2 className="layer__label">How it tastes</h2>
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
                <h2 className="layer__label">From our kitchen</h2>
                <Prose paragraphs={paragraphs(story.fromOurKitchen)} />
              </section>
            ) : null}

            <section
              className="layer"
              {...trackExposure('section_view', { section_id: 'product_story', ...productCtx })}
            >
              <h2 className="layer__label">The story</h2>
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
                <h2 className="layer__label">Pair it with</h2>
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
                <h2 className="layer__label">Keep going</h2>
                <p>
                  <Link href={`/world/${primary.slug}`}>
                    Everything we make from {primary.name} →
                  </Link>
                </p>
              </section>
            ) : null}

            <GoodToKnow
              product={product}
              countryName={primary?.name}
              celebration={celebration ? celebration.name : undefined}
              ctx={productCtx}
            />

            {related.length ? (
              <section className="layer">
                <h2 className="layer__label">
                  More from {primary ? primary.name : 'the World Menu'}
                </h2>
                <ul className="cards">
                  {related.map((other, i) => (
                    <li className="card" key={other.slug}>
                      <Link
                        href={`/menu/${other.slug}`}
                        {...trackProductCard({
                          product_id: other.slug,
                          product_name: other.name,
                          product_country: countryValue(other.originCountry),
                          category: categoryValue(other.category),
                          list_id: 'product_pairings',
                          list_position: i + 1,
                          source_section: 'product_pairings',
                          interaction_type: 'detail_page',
                        })}
                      >
                        <h3>{other.name}</h3>
                      </Link>
                      <p>{other.blurb}</p>
                    </li>
                  ))}
                </ul>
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

      {story ? (
        <ArticleSchema
          name={product.name}
          description={story.hook}
          path={`/menu/${product.slug}/`}
          image={product.image ? `${site.url}/img/products/${product.image}` : undefined}
        />
      ) : null}
    </>
  );
}

/**
 * The dish story as an article, tied back to the one business entity.
 *
 * Added 7 Dec 2026: `isPartOf` / `publisher` / `mainEntityOfPage` are what
 * connect a dish page to the Selkie's entity rather than leaving it as a
 * free-floating Article, which is how the audit found it.
 */
/**
 * The plain answers, stated once.
 *
 * Every line here comes from the product record or the cake catalogue -- the
 * country, the POS diet mark, the category, whether the owner has approved
 * the dish as a whole celebration cake. Nothing is asserted that the data
 * does not already hold, and no availability promise is made: DEC W-10 keeps
 * \"on the counter today\" off the site until a daily staff check-off backs it.
 */
function GoodToKnow({
  product,
  countryName,
  celebration,
  ctx,
}: {
  product: Product;
  countryName?: string;
  celebration?: string;
  ctx: { product_id: string; product_country?: string };
}) {
  const dietLabels: Record<string, string> = {
    veg: 'Vegetarian',
    egg: 'Contains egg',
    'non-veg': 'Contains meat',
    'gluten-free': 'Gluten-free',
  };
  const facts: { label: string; value: string }[] = [
    { label: 'Where it is from', value: countryName ?? 'Ours — created at Selkie’s' },
    { label: 'On the menu as', value: product.category },
    ...(product.diet.length
      ? [
          {
            label: 'Diet',
            value: product.diet.map((d) => dietLabels[d] ?? d).join(' · '),
          },
        ]
      : []),
    ...(celebration
      ? [
          {
            label: 'As a whole cake',
            value: `Made to order as a ${celebration.toLowerCase()} celebration cake`,
          },
        ]
      : []),
    {
      label: 'Where to eat it',
      value:
        'Shop 1023, 1st floor, The Walk, Hiranandani Estate, Thane West — opposite PopTates',
    },
    { label: 'When we are open', value: site.hours.map((h) => h.label).join(' · ') },
  ];

  return (
    <section
      className="layer"
      {...trackExposure('section_view', { section_id: 'dish_good_to_know', ...ctx })}
    >
      <h2 className="layer__label">Good to know</h2>
      <dl className="facts facts--dish">
        {facts.map((fact) => (
          <div key={fact.label}>
            <dt>{fact.label}</dt>
            <dd>{fact.value}</dd>
          </div>
        ))}
      </dl>
      <p className="meta">
        Can&rsquo;t come up? We&rsquo;re on{' '}
        <Link href="/visit">Swiggy and Zomato from the Visit page</Link>.
      </p>
    </section>
  );
}

function ArticleSchema({
  name,
  description,
  path,
  image,
}: {
  name: string;
  description: string;
  path: string;
  image?: string;
}) {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: name,
    description,
    about: { '@type': 'Thing', name },
    ...(image ? { image: [image] } : {}),
    mainEntityOfPage: { '@type': 'WebPage', '@id': `${site.url}${path}` },
    isPartOf: { '@id': `${site.url}/#business` },
    publisher: { '@id': `${site.url}/#business` },
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
