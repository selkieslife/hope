import Link from 'next/link';
import { site } from '@/lib/site';
import { trackClick } from '@/lib/analytics/attrs';
import { ConsentReopen } from './analytics/ConsentReopen';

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
        <a
          href={`https://wa.me/${site.whatsapp}`}
          {...trackClick('contact_click', {
            contact_method: 'whatsapp',
            inquiry_type: 'general',
            cta_id: 'sticky_whatsapp',
            source_section: 'sticky_bar',
          })}
        >
          WhatsApp
        </a>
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
            <a
              href={`tel:${site.phone}`}
              {...trackClick('contact_click', {
                contact_method: 'phone',
                inquiry_type: 'general',
                cta_id: 'footer_phone',
                source_section: 'footer',
              })}
            >
              {site.phoneDisplay}
            </a>
            <br />
            <a
              href={`https://wa.me/${site.whatsapp}`}
              {...trackClick('contact_click', {
                contact_method: 'whatsapp',
                inquiry_type: 'general',
                cta_id: 'footer_whatsapp',
                source_section: 'footer',
              })}
            >
              WhatsApp
            </a>
            <br />
            <a
              href={site.instagram}
              {...trackClick('social_click', {
                platform: 'instagram',
                cta_id: 'footer_instagram',
                source_section: 'footer',
              })}
            >
              Instagram
            </a>
            <ConsentReopen />
          </p>
        </div>
        <div>
          <strong>More</strong>
          <p className="meta" style={{ marginTop: '0.5rem' }}>
            <Link href="/cakes">Custom cakes</Link>
            <br />
            <Link href="/parties">Private gatherings</Link>
            <br />
            <Link href="/pet-friendly">Dogs welcome</Link>
            <br />
            <Link href="/gifting/office-snack-boxes">Office snack boxes</Link>
            <br />
            <Link href="/gifting/events">Weddings &amp; events</Link>
          </p>
        </div>
        <div>
          <strong>Order in</strong>
          {/* Aggregators live here and on Visit, never in the nav: Google is
              the footfall channel and wiring delivery into it converts walk-in
              intent into break-even orders. */}
          <p className="meta" style={{ marginTop: '0.5rem' }}>
            {site.swiggy ? (
              <a
                href={site.swiggy}
                {...trackClick('partner_click', {
                  platform: 'swiggy',
                  action_type: 'order_delivery',
                  cta_id: 'footer_swiggy',
                  source_section: 'footer',
                })}
              >
                Swiggy
              </a>
            ) : null}
            <br />
            {site.zomato ? (
              <a
                href={site.zomato}
                {...trackClick('partner_click', {
                  platform: 'zomato',
                  action_type: 'order_delivery',
                  cta_id: 'footer_zomato',
                  source_section: 'footer',
                })}
              >
                Zomato
              </a>
            ) : null}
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
      'A world café and bakery at The Walk in Hiranandani Estate, Thane West. Savouries and coffee from 8:30am, international desserts and artisan breads till late, dogs welcome in the outdoor seating, and custom eggless celebration cakes to order.',
    url: `${site.url}/`,
    logo: `${site.url}/img/logo.png`,
    image: [
      `${site.url}/img/places/inside.webp`,
      `${site.url}/img/products/japanese-cream-puff.webp`,
      `${site.url}/img/products/tiramisu.webp`,
    ],
    telephone: site.phone,
    /**
     * The audit scored "Map Pack" 3/10 and found Selkie's absent on 12 of 15
     * money keywords. priceRange and servesCuisine are the two properties a
     * café is most often judged incomplete on; both are honest here (no
     * figures, matching the no-prices decision).
     */
    priceRange: '₹₹',
    servesCuisine: ['Bakery', 'Desserts', 'Coffee', 'Sandwiches', 'Savouries'],
    /** Neighbourhoods, not a Map Pack lever -- see lib/site.ts. */
    areaServed: site.areaServed.map((name) => ({ '@type': 'Place', name })),
    amenityFeature: site.amenities.map((a) => ({
      '@type': 'LocationFeatureSpecification',
      name: a.name,
      value: a.value,
    })),
    /**
     * The three commercial journeys the site actually has a page for. Each
     * points at that page, so the offer is verifiable rather than asserted.
     */
    makesOffer: [
      {
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: 'Custom celebration cakes',
          serviceType: 'Custom cake baking',
          url: `${site.url}/cakes/`,
        },
      },
      {
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: 'Corporate gifting and office snack boxes',
          serviceType: 'Corporate gifting',
          url: `${site.url}/gifting/corporate/`,
        },
      },
      {
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: 'Private gatherings, kitty parties and workshops',
          serviceType: 'Private event hosting',
          url: `${site.url}/parties/`,
        },
      },
    ],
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
    containedInPlace: {
      '@type': 'ShoppingCenter',
      name: 'The Walk, Hiranandani Estate',
      address: {
        '@type': 'PostalAddress',
        addressLocality: site.address.locality,
        addressRegion: site.address.region,
        postalCode: site.address.postalCode,
        addressCountry: site.address.country,
      },
    },
    hasMap: site.maps,
    menu: `${site.url}/menu/`,
    hasMenu: { '@id': `${site.url}/menu/#menu` },
    /**
     * Both ways in. The phone entry states the number that is actually
     * answered in-store -- the audit found Google Maps showing the secondary
     * line (077100 85248) instead of this one, and the NAP fix is a GBP
     * change, not a code change.
     */
    contactPoint: [
      {
        '@type': 'ContactPoint',
        contactType: 'reservations and enquiries',
        telephone: site.phone,
        availableLanguage: ['en', 'hi', 'mr'],
      },
      {
        '@type': 'ContactPoint',
        contactType: 'WhatsApp enquiries',
        url: `https://wa.me/${site.whatsapp}`,
      },
    ],
    sameAs: [site.instagram, ...site.listings],
    // Matches the Google Business Profile listing as of 2 Dec 2026. Closing
    // time is earlier than opening on Fri-Sun, which is schema.org's own
    // convention for a close past midnight.
    openingHoursSpecification: site.hours.map((h) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: [...h.days],
      opens: h.opens,
      closes: h.closes,
    })),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
