import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import { allProducts } from '@/lib/content';
import { EnquiryCta } from '@/components/Enquiry';
import { GiftingTabs } from '@/components/GiftingTabs';
import { Plate } from '@/components/Bits';
import { trackExposure } from '@/lib/analytics/attrs';
import { categoryValue, countryValue } from '@/lib/analytics/schema';

export const metadata: Metadata = pageMeta({
  title: "Wedding & Event Desserts in Thane | Selkie's Bakery",
  description:
    'Bulk desserts and breads for weddings, receptions and events, baked in Hiranandani Estate, Thane. Supply only: we bake, pack and deliver, your team serves.',
  path: '/gifting/events/',
});

/**
 * Event supply.
 *
 * DEC W-08: this is supply only. We bake, pack and deliver; the venue's team
 * sets out and serves. The page says so in the first few lines and never uses
 * the phrase "dessert table", which planners read as on-site setup and
 * staffing. Promising the wrong thing to a planner is worse than not winning
 * the job.
 */
export default function EventsPage() {
  const supply = allProducts().filter(
    (p) => p.category === 'Desserts' || p.category === 'Breads',
  );

  return (
    <>
      <section className="section wrap">
        <p className="eyebrow">Gifting &amp; Catering</p>
        <h1>Desserts and breads for weddings and events</h1>
        <p className="lede">
          Baked for the numbers. Weddings, receptions, sangeets and corporate
          events — tell us where yours is. We bake, portion, pack and deliver; your team or your venue
          sets out and serves.
        </p>
        <GiftingTabs current="events" />
        <EnquiryCta
          label="Discuss an event order"
          message="Hi Selkie’s, I’d like to discuss desserts for an event."
          source="web-gifting-events"
          inquiryType="event_supply"
          placement="event_supply_hero"
        />
      </section>

      <section className="section ground-white">
        <div className="wrap">
          <h2>What we supply</h2>
          <p>
            The same range we bake every day, made in quantity. Planners
            usually build a mix of two or three desserts and one bread.
          </p>
          <ul className="cards">
            {supply.slice(0, 6).map((product, i) => (
              <li
                className="card"
                key={product.slug}
                {...trackExposure('product_impression', {
                  product_id: product.slug,
                  product_name: product.name,
                  product_country: countryValue(product.originCountry),
                  category: categoryValue(product.category),
                  list_id: 'event_supply_range',
                  list_position: i + 1,
                  source_section: 'event_supply_range',
                })}
              >
                <Plate image={product.image} alt={product.imageAlt} wide />
                <h3 style={{ marginTop: '0.75rem' }}>{product.name}</h3>
                <p>{product.blurb}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section wrap">
        <h2>How we work with planners</h2>
        <p>
          We bake, portion, pack and deliver. Event orders are quoted on the
          mix, the count and the date. Peak dates go early, so it is worth
          asking sooner than feels necessary.
        </p>
      </section>

      <section className="section ground-blue">
        <div className="wrap">
          <h2>Tell us about the event</h2>
          <p>
            Message us the date, the guest count and what you have in mind,
            and we&rsquo;ll reply with a plan and a quote. Prefer to talk it
            through? Call us.
          </p>
          <EnquiryCta
            label="Message us on WhatsApp"
            message="Hi Selkie’s, I’d like to discuss desserts for an event."
            source="web-gifting-events-foot"
            inquiryType="event_supply"
            placement="event_supply_footer"
          />
        </div>
      </section>
    </>
  );
}
