import type { Metadata } from 'next';
import Link from 'next/link';
import { pageMeta } from '@/lib/seo';
import { site } from '@/lib/site';
import { allProducts, productImage } from '@/lib/content';
import { EnquiryCta } from '@/components/Enquiry';
import { GiftingTabs } from '@/components/GiftingTabs';
import { Plate } from '@/components/Bits';
import { trackExposure } from '@/lib/analytics/attrs';
import { categoryValue, countryValue } from '@/lib/analytics/schema';

/**
 * Office snack boxes.
 *
 * Its own page, not a section of /gifting/corporate/, because it is a
 * different purchase: a recurring operational order placed by an office or HR
 * team, against a hamper bought once a year for a festival. The audit's
 * day-90 target is page one for "office snack boxes Thane", which is a query
 * the corporate hamper page cannot rank for while it is about Diwali gifting.
 *
 * B2B trust scored 2/10 in the audit: no minimum order, no lead time, no GST
 * line, no email, no client proof anywhere on the gifting pages. The terms
 * live in `site.b2b` and this page renders only the ones that are filled in
 * — see the comment there for why they are not guessed.
 */
export const metadata: Metadata = pageMeta({
  title: "Office Snack Boxes in Thane & Mumbai | Selkie's Bakery",
  description:
    'Savoury and sweet snack boxes for offices, meetings and events, baked in Hiranandani Estate, Thane. Bulk quantities, delivered across Thane and Mumbai. Ask for a quote.',
  path: '/gifting/office-snack-boxes/',
});

export default function OfficeSnackBoxesPage() {
  const inBoxes = allProducts().filter((p) => p.giftBoxEligible);
  const { b2b } = site;
  const terms: { label: string; value: string }[] = [
    ...(b2b.minimumOrder ? [{ label: 'Minimum order', value: b2b.minimumOrder }] : []),
    ...(b2b.leadTime ? [{ label: 'Lead time', value: b2b.leadTime }] : []),
    ...(b2b.gstInvoice ? [{ label: 'Invoicing', value: 'GST invoice provided' }] : []),
    { label: 'We deliver to', value: b2b.deliversTo.join(' · ') },
    ...(b2b.email ? [{ label: 'Email', value: b2b.email }] : []),
    { label: 'Baked at', value: `${site.address.line1}, ${site.address.line2}` },
  ];

  return (
    <>
      <section className="section wrap">
        <p className="eyebrow">Gifting &amp; Catering</p>
        <h1>Office snack boxes, baked in Thane</h1>
        <p className="lede">
          Individually packed boxes for meetings, training days, long shifts
          and client visits. Savoury and sweet, built from the range we sell
          over the counter — so what lands on the desk is what we actually
          bake, not a catalogue item we outsource.
        </p>
        <GiftingTabs current="snack-boxes" />
        <EnquiryCta
          label="Ask for a quote"
          message="Hi Selkie’s, I’d like a quote for office snack boxes."
          source="web-snack-boxes"
          inquiryType="gifting"
          placement="snack_boxes_hero"
        />
      </section>

      {terms.length ? (
        <section className="section ground-white">
          <div className="wrap">
            <h2>The practical terms</h2>
            <dl className="facts facts--dish">
              {terms.map((term) => (
                <div key={term.label}>
                  <dt>{term.label}</dt>
                  <dd>{term.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      ) : null}

      <section
        className="section wrap"
        {...trackExposure('section_view', { section_id: 'corporate_proof' })}
      >
        <h2>Who we have done this for</h2>
        <p>
          In December 2026 we baked, packed and delivered a bulk savoury snack
          order to the Powai and Goregaon offices of a global investment bank —
          portioned per head, labelled, and delivered to each site on the
          morning it was needed. It is the order we point to when an office
          asks whether we can work to their scale and their timings.
        </p>
        <p className="meta">
          Named references on request. We do not publish a client&rsquo;s name
          or order value without their written say-so.
        </p>
      </section>

      <section className="section ground-white">
        <div className="wrap">
          <h2>What goes in a box</h2>
          <p>
            Mixes are agreed with you. Vegetarian, eggless and nut-free boxes
            can be arranged — tell us early and we plan the mix around it
            rather than substituting on the day.
          </p>
          <ul className="cards">
            {inBoxes.slice(0, 6).map((product, i) => (
              <li
                className="card"
                key={product.slug}
                {...trackExposure('product_impression', {
                  product_id: product.slug,
                  product_name: product.name,
                  product_country: countryValue(product.originCountry),
                  category: categoryValue(product.category),
                  list_id: 'gifting_corporate_range',
                  list_position: i + 1,
                  source_section: 'snack_boxes_hero',
                })}
              >
                <Plate {...productImage(product)} wide />
                <h3 style={{ marginTop: '0.75rem' }}>{product.name}</h3>
                <p>{product.blurb}</p>
              </li>
            ))}
          </ul>
          <p className="meta" style={{ marginTop: '1.5rem' }}>
            Gifting a hamper rather than feeding a floor?{' '}
            <Link href="/gifting/corporate">Corporate gift hampers →</Link>
          </p>
        </div>
      </section>

      <section className="section ground-blue">
        <div className="wrap">
          <h2>Tell us the count and the date</h2>
          <p>
            Every order is quoted, because the box, the count and the delivery
            window all move the number. Send us roughly how many boxes, how
            often, and where they need to land.
          </p>
          <EnquiryCta
            label="Message us on WhatsApp"
            message="Hi Selkie’s, I’d like a quote for office snack boxes."
            source="web-snack-boxes-foot"
            inquiryType="gifting"
            placement="snack_boxes_footer"
          />
        </div>
      </section>

      <SnackBoxSchema />
    </>
  );
}

function SnackBoxSchema() {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': `${site.url}/gifting/office-snack-boxes/#service`,
    name: 'Office snack boxes',
    serviceType: 'Corporate catering supply',
    description:
      'Individually packed savoury and sweet snack boxes for offices, meetings and events, baked at Selkie’s in Hiranandani Estate, Thane West and delivered across Thane and Mumbai.',
    url: `${site.url}/gifting/office-snack-boxes/`,
    provider: { '@id': `${site.url}/#business` },
    areaServed: [
      { '@type': 'Place', name: 'Thane' },
      { '@type': 'Place', name: 'Mumbai' },
    ],
    availableChannel: {
      '@type': 'ServiceChannel',
      serviceUrl: `${site.url}/gifting/office-snack-boxes/`,
      servicePhone: site.phone,
    },
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
