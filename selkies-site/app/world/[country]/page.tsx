import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  allCountries,
  countryBySlug,
  isApproved,
  productBySlug,
  productsForCountry,
  toRows,
} from '@/lib/content';
import { paragraphs } from '@/lib/frontmatter';
import { DraftNotice, MenuRows, Prose, Sources } from '@/components/Bits';
import { TableAnchor } from '@/components/TableAnchor';

export function generateStaticParams() {
  return allCountries().map((c) => ({ country: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ country: string }>;
}): Promise<Metadata> {
  const { country: slug } = await params;
  const country = countryBySlug(slug);
  if (!country) return {};
  return {
    title: `${country.name} at Selkie's | The Walk, Thane`,
    description: country.hook,
    openGraph: {
      title: `${country.name} at Selkie's`,
      description: country.hook,
      type: 'article',
    },
  };
}

/**
 * A country page.
 *
 * DEC W-13: these are not in the main navigation. They are where a table QR
 * lands and where an item page leads, which keeps the outside journey short
 * without losing any of the depth in the room.
 *
 * The culture notes are the part that has to stay honest. "Japan = minimalism"
 * is a postcard; *amasa hikaeme*, restrained sweetness, is a real idea that
 * explains why the cream puff tastes the way it does. If a note does not
 * explain something on the plate, it does not belong on the page.
 */
export default async function CountryPage({
  params,
}: {
  params: Promise<{ country: string }>;
}) {
  const { country: slug } = await params;
  const country = countryBySlug(slug);
  if (!country) notFound();

  const links = productsForCountry(slug);
  const origin = links.filter((l) => l.role === 'origin').map((l) => l.product);
  const inspired = links
    .filter((l) => l.role === 'inspired-by')
    .map((l) => l.product);
  const hero = productBySlug(country.hookProduct);

  return (
    <>
      <article>
        <section className="section wrap">
          <Link href="/menu" className="backlink">
            ← The World Menu
          </Link>

          {/* A guest who scanned a table arrives here. The first line tells
              them where they are sitting. */}
          <p className="eyebrow only-cafe">Today you&rsquo;re sitting in</p>
          <p className="eyebrow only-outside">The World Menu</p>

          <h1>{country.name}</h1>
          <p className="lede">{country.hook}</p>
          <TableAnchor country={country.slug} />

          {!isApproved(country) ? (
            <div style={{ marginTop: '1.5rem' }}>
              <DraftNotice what="page" />
            </div>
          ) : null}

          <div className="stack" style={{ marginTop: '1.5rem' }}>
            <Prose paragraphs={paragraphs(country.intro)} />
          </div>

          {hero ? (
            <p>
              Start with the{' '}
              <Link href={`/menu/${hero.slug}`}>{hero.name}</Link>.
            </p>
          ) : null}
        </section>

        {origin.length ? (
          <section className="section ground-white">
            <div className="wrap">
              <h2>From {country.name}</h2>
              <MenuRows items={toRows(origin)} />
            </div>
          </section>
        ) : null}

        {country.cultureNotes.length ? (
          <section className="section wrap">
            <h2>Worth knowing</h2>
            <ul className="cards">
              {country.cultureNotes.map((note) => (
                <li className="card" key={note.title}>
                  <h3>{note.title}</h3>
                  <p>{note.body}</p>
                  {note.products.length ? (
                    <p className="row__from" style={{ marginTop: '0.75rem' }}>
                      {note.products
                        .map((p) => productBySlug(p)?.name)
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {inspired.length ? (
          <section className="section ground-blue">
            <div className="wrap">
              <h2>Ours, drawing on {country.name}</h2>
              <p>
                Not from there, but it would not exist without it.
              </p>
              <MenuRows items={toRows(inspired)} />
            </div>
          </section>
        ) : null}

        <section className="section wrap">
          <div className="tease only-outside">
            <p>
              Every table in the cafe is a country. Scan the one you sit at and
              it opens the page for wherever you have landed that day.
            </p>
            <div className="actions">
              <Link className="btn btn--primary" href="/visit">
                Find us upstairs
              </Link>
            </div>
          </div>

          <Sources items={country.sources} />
        </section>
      </article>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: `${country.name} at Selkie's`,
            description: country.hook,
            about: { '@type': 'Place', name: country.name },
          }),
        }}
      />
    </>
  );
}
