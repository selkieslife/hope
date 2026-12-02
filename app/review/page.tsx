import type { Metadata } from 'next';
import Link from 'next/link';
import { allCountries, allProducts, allTables } from '@/lib/content';
import { verifyBeforeLaunch } from '@/lib/site';

export const metadata: Metadata = { title: 'Build review', robots: { index: false, follow: false } };

/**
 * Internal review index (moved from / when the real home page landed).
 *
 * Was: PLACEHOLDER. This is not the home page.
 *
 * The home page is the last thing to be built, deliberately: it is the page
 * where the theme, the hook and the route upstairs all have to land in the
 * first five seconds, and it is much easier to write once the pages it points
 * at actually exist.
 *
 * Until then this is a review index — every page that has been built, plus
 * the list of facts nobody has confirmed yet. Delete this file when the real
 * home page is written.
 */
export default function ReviewIndex() {
  const products = allProducts();
  const countries = allCountries();

  return (
    <>
      <section className="section wrap">
        <p className="eyebrow">Internal — not the home page</p>
        <h1>Selkie&rsquo;s site, build review</h1>
        <p className="lede">
          The content model, the commercial pages and the World are built. The
          home page comes last, once these are signed off.
        </p>
        <p className="meta">
          {products.length} items · {countries.length} countries ·{' '}
          {allTables().length} tables
        </p>
      </section>

      <section className="section ground-white">
        <div className="wrap">
          <h2>Commercial pages</h2>
          <ul className="cards">
            <li className="card">
              <Link href="/menu">
                <h3>The World Menu</h3>
              </Link>
              <p>
                One menu, two views. Opens on countries outside, on cravings in
                the cafe.
              </p>
            </li>
            <li className="card">
              <Link href="/cakes">
                <h3>Cakes</h3>
              </Link>
              <p>Built to rank for &ldquo;custom cake Thane&rdquo;. Quote only.</p>
            </li>
            <li className="card">
              <Link href="/gifting/corporate">
                <h3>Corporate gifting</h3>
              </Link>
              <p>Its own shareable preview, for forwarding to procurement.</p>
            </li>
            <li className="card">
              <Link href="/gifting/events">
                <h3>Weddings &amp; events</h3>
              </Link>
              <p>Supply only. No on-site setup promised anywhere.</p>
            </li>
            <li className="card">
              <Link href="/visit">
                <h3>Visit</h3>
              </Link>
              <p>The walk up from the ground-floor screen, in four steps.</p>
            </li>
          </ul>
        </div>
      </section>

      <section className="section wrap">
        <h2>The World</h2>
        <p>
          Country pages are not in the nav. They are where a table QR lands and
          where an item page leads.
        </p>
        <ul className="cards">
          {countries.map((country) => (
            <li className="card" key={country.slug}>
              <Link href={`/world/${country.slug}`}>
                <h3>{country.name}</h3>
              </Link>
              <p>{country.hook}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="section ground-blue">
        <div className="wrap">
          <h2>Try the two modes</h2>
          <p>
            Open an item normally and you get the outside version. Open it
            through a QR link and the site switches to cafe mode for three
            hours — the sticky bar changes, the menu opens on cravings, and the
            &ldquo;from our kitchen&rdquo; layer and pairings appear.
          </p>
          <div className="actions">
            <Link className="btn" href="/menu/japanese-cream-puff">
              Item, outside
            </Link>
            <Link className="btn btn--primary" href="/q/japanese-cream-puff">
              Scan a name tag
            </Link>
            <Link className="btn btn--primary" href="/t/07">
              Scan table 07
            </Link>
            <Link className="btn btn--primary" href="/m">
              Scan the menu card
            </Link>
          </div>
        </div>
      </section>

      <section className="section wrap">
        <h2>Before anything goes live</h2>
        <p>
          Nothing in this list renders as a confident claim anywhere on the
          site. Each one either shows as an owner-fill blank or is left out.
        </p>
        <ul className="facts">
          {verifyBeforeLaunch.map((entry) => (
            <li key={entry.key}>
              <span>{entry.what}</span>
              <span className="tbd">{entry.status}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
