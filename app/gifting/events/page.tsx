import type { Metadata } from 'next';
import { allProducts } from '@/lib/content';
import { EnquiryCta, EnquiryForm } from '@/components/Enquiry';
import { GiftingTabs } from '@/components/GiftingTabs';
import { Plate } from '@/components/Bits';

export const metadata: Metadata = {
  title: "Desserts & breads for weddings and events | Selkie's, Thane",
  description:
    'Bulk desserts and breads supplied for weddings, receptions and events across Thane and Mumbai. Tastings available. Supply only — your team serves.',
  openGraph: {
    title: "Wedding and event desserts from Selkie's",
    description:
      'Bulk desserts and breads, packed and delivered for your team to serve.',
    type: 'website',
  },
};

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
        <h1>Desserts and breads, baked for the numbers.</h1>
        <p className="lede">
          Weddings, receptions, sangeets and corporate events across Thane and
          Mumbai. We bake, portion, pack and deliver; your team or your venue
          sets out and serves.
        </p>
        <GiftingTabs current="events" />
        <EnquiryCta
          label="Discuss an event order"
          message="Hi Selkie’s, I’d like to discuss desserts for an event."
          source="web-gifting-events"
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
            {supply.slice(0, 6).map((product) => (
              <li className="card" key={product.slug}>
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
        <ul className="facts">
          <li>
            <span>What we do</span>
            <span>Bake, portion, pack, deliver</span>
          </li>
          <li>
            <span>What we don&rsquo;t do</span>
            <span>On-site setup, staffing or service</span>
          </li>
          <li>
            <span>Portioning</span>
            <span className="tbd">Owner to confirm standard portion sizes</span>
          </li>
          <li>
            <span>Packing</span>
            <span className="tbd">
              Owner to confirm trays, boxes, individual portions
            </span>
          </li>
          <li>
            <span>Lead time</span>
            <span className="tbd">
              Owner to confirm, and the minimum for peak wedding season
            </span>
          </li>
          <li>
            <span>Minimum order</span>
            <span className="tbd">Owner to confirm</span>
          </li>
          <li>
            <span>Tastings</span>
            <span className="tbd">
              Owner to confirm how tastings are arranged
            </span>
          </li>
          <li>
            <span>Delivery</span>
            <span className="tbd">Owner to confirm coverage and timing</span>
          </li>
        </ul>
        <p className="meta" style={{ marginTop: '1.5rem' }}>
          Event orders are quoted on the mix, the count and the date. Peak
          dates go early, so it is worth asking sooner than feels necessary.
        </p>
      </section>

      <section className="section ground-blue">
        <div className="wrap">
          <h2>Tell us about the event</h2>
          <EnquiryForm
            type="events"
            source="web-gifting-events-form"
            fields={[
              { name: 'name', label: 'Your name' },
              {
                name: 'company',
                label: 'Company or planning firm',
                placeholder: 'Leave blank if you are the host',
              },
              { name: 'phone', label: 'Phone or WhatsApp', type: 'tel' },
              { name: 'email', label: 'Email', type: 'email' },
              { name: 'occasion', label: 'Type of event' },
              { name: 'date', label: 'Event date', type: 'date' },
              { name: 'quantity', label: 'Guest count' },
              {
                name: 'message',
                label: 'What you have in mind',
                type: 'textarea',
                placeholder: 'Mix of desserts, dietary requirements, venue and delivery timing…',
              },
            ]}
          />
        </div>
      </section>
    </>
  );
}
