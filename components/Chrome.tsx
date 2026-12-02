import Link from 'next/link';
import { site } from '@/lib/site';

export function Masthead() {
  return (
    <header className="masthead">
      <div className="wrap masthead__inner">
        <Link href="/" className="wordmark" aria-label="Selkie’s home">
          <img src="/img/logo.png" alt="Selkie’s" width={96} height={113} />
        </Link>
        <nav className="nav" aria-label="Main">
          {site.nav.map((item) => (
            <Link key={item.href} href={item.href}>
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

/**
 * The sticky bar carries the action, so no journey is ever more than one tap
 * from it. What that action is depends on which door the visitor came through:
 * someone outside needs the way upstairs, someone already sitting down does
 * not. Both bars are rendered; CSS shows one, chosen before first paint.
 */
export function StickyBar() {
  return (
    <>
      <nav className="sticky only-outside" aria-label="Quick actions">
        <Link href="/visit">Find us upstairs</Link>
        <Link href="/menu">World Menu</Link>
        <a href={`https://wa.me/${site.whatsapp}`}>WhatsApp</a>
      </nav>
      <nav className="sticky only-cafe" aria-label="Quick actions">
        <Link href="/menu?view=craving">What to order</Link>
        <Link href="/menu">World Menu</Link>
        <Link href="/visit">Hours</Link>
      </nav>
    </>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer__cols">
        <div>
          <strong>Selkie&rsquo;s</strong>
          <p className="meta" style={{ marginTop: '0.5rem' }}>
            {site.address.line1}
            <br />
            {site.address.line2}
            <br />
            {site.address.locality}
          </p>
        </div>
        <div>
          <strong>Get in touch</strong>
          <p className="meta" style={{ marginTop: '0.5rem' }}>
            <a href={`tel:${site.phone}`}>{site.phoneDisplay}</a>
            <br />
            <a href={`https://wa.me/${site.whatsapp}`}>WhatsApp</a>
            <br />
            <a href={site.instagram}>Instagram</a>
          </p>
        </div>
        <div>
          <strong>Order in</strong>
          {/* Aggregators live here and on Visit, never in the nav: Google is
              the footfall channel and wiring delivery into it converts walk-in
              intent into break-even orders. */}
          <p className="meta" style={{ marginTop: '0.5rem' }}>
            {site.swiggy ? <a href={site.swiggy}>Swiggy</a> : null}
            <br />
            {site.zomato ? <a href={site.zomato}>Zomato</a> : null}
          </p>
        </div>
      </div>
    </footer>
  );
}

/**
 * One business entity on every page, matching the Google Business Profile
 * listing: one physical location, one stable @id, two accurate types.
 * No self-serving rating markup, no prices, no unverified service claims.
 * The Menu on /menu/ carries the same @id it is linked by here.
 */
export function BusinessSchema() {
  const data = {
    '@context': 'https://schema.org',
    '@type': ['CafeOrCoffeeShop', 'Bakery'],
    '@id': `${site.url}/#business`,
    name: site.name,
    alternateName: 'Selkie’s Café & Bakery',
    description:
      'A café and bakery at The Walk in Hiranandani Estate, Thane West, serving international desserts, artisan breads and coffee, and making custom celebration cakes.',
    url: `${site.url}/`,
    logo: `${site.url}/img/logo.png`,
    image: [
      `${site.url}/img/places/inside.webp`,
      `${site.url}/img/products/japanese-cream-puff.webp`,
      `${site.url}/img/products/tiramisu.webp`,
    ],
    telephone: site.phone,
    servesCuisine: ['Bakery', 'Desserts', 'Coffee'],
    address: {
      '@type': 'PostalAddress',
      streetAddress: `${site.address.line1}, ${site.address.line2}`,
      addressLocality: site.address.locality,
      addressRegion: site.address.region,
      postalCode: site.address.postalCode,
      addressCountry: site.address.country,
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: site.geo.latitude,
      longitude: site.geo.longitude,
    },
    containedInPlace: { '@type': 'Place', name: 'The Walk, Hiranandani Estate' },
    hasMap: site.maps,
    menu: `${site.url}/menu/`,
    hasMenu: { '@id': `${site.url}/menu/#menu` },
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'WhatsApp enquiries',
      url: `https://wa.me/${site.whatsapp}`,
    },
    sameAs: [site.instagram, ...site.listings],
    // Matches the Google Business Profile listing as of 2 Dec 2026. Closing
    // time is earlier than opening on Fri-Sun, which is schema.org's own
    // convention for a close past midnight.
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday'],
        opens: '08:30',
        closes: '23:59',
      },
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Friday', 'Saturday', 'Sunday'],
        opens: '08:30',
        closes: '01:00',
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
