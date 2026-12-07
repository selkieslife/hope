import type { Metadata } from 'next';
import Link from 'next/link';
import { pageMeta } from '@/lib/seo';
import { site } from '@/lib/site';
import { EnquiryCta } from '@/components/Enquiry';
import { trackExposure } from '@/lib/analytics/attrs';

/**
 * Private gatherings.
 *
 * The owner confirmed on 7 Dec 2026 that Selkie's will host private
 * gatherings on site. That decision is what unblocked this page: until then
 * the site had no booking journey at all, and the audit scored "party venue"
 * 1/10 — the lowest of the ten clusters it measured.
 *
 * The commercial logic is the daytime, not the evening. The footfall
 * diagnosis (23 Nov) put 10am–6pm at roughly Rs 350–450 an hour across 50
 * seats, while trade peaks after 9pm at weekends. A kitty party or a workshop
 * fills the hours that are already paid for.
 *
 * This page promises hosting at Selkie's and nothing more. On-site setup and
 * staffing at someone else's venue stays off the table (DEC W-08), which is
 * what /gifting/events/ is for, and it links there so a planner who lands
 * here by mistake does not bounce.
 */
export const metadata: Metadata = pageMeta({
  title: "Party & Kitty Party Venue in Hiranandani Estate, Thane | Selkie's",
  description:
    "Host a birthday, kitty party, baby shower or workshop at Selkie's, first floor of The Walk, Hiranandani Estate, Thane West. Tell us your date and group size on WhatsApp.",
  path: '/parties/',
});

export default function PartiesPage() {
  const occasions = [
    {
      title: 'Birthdays',
      body: 'The cake is made here, so the cake and the room are one conversation rather than two. Bring your own candles and decorations.',
    },
    {
      title: 'Kitty parties and catch-ups',
      body: 'Afternoons are the quietest part of our day, which makes them the easiest to give a group of friends a corner of the floor to itself.',
    },
    {
      title: 'Baby showers and small celebrations',
      body: 'Seated, unhurried and indoors, with the terrace for anyone who wants the air.',
    },
    {
      title: 'Workshops and classes',
      body: 'Book clubs, craft sessions, tasting sessions. Tell us what the session needs — tables together, a wall to project on — and we will say what is possible.',
    },
  ];

  return (
    <>
      <section className="section wrap">
        <p className="eyebrow">Hiranandani Estate · Thane West</p>
        <h1>Host your gathering at Selkie&rsquo;s</h1>
        <p className="lede">
          Birthdays, kitty parties, baby showers and workshops, upstairs at The
          Walk. Tell us the date, roughly how many people and what the
          occasion is, and we&rsquo;ll tell you what we can hold and what it
          takes.
        </p>
        <EnquiryCta
          label="Check a date on WhatsApp"
          message="Hi Selkie’s, I’d like to ask about hosting a gathering at the café."
          source="web-parties"
          inquiryType="private_booking"
          placement="parties_hero"
        />
      </section>

      <section className="section ground-white">
        <div className="wrap">
          <h2>What people book us for</h2>
          <ul className="cards">
            {occasions.map((occasion) => (
              <li className="card" key={occasion.title}>
                <h3>{occasion.title}</h3>
                <p>{occasion.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section
        className="section wrap"
        {...trackExposure('section_view', { section_id: 'home_services' })}
      >
        <h2>How a booking works</h2>
        <p>
          Every gathering is agreed in a conversation, not through a form.
          Message us with the date, the time of day and the number of people.
          We confirm what part of the floor we can give you, what the food and
          drinks will be, and anything the date itself changes — a Saturday
          evening is not a Tuesday afternoon.
        </p>
        <dl className="facts facts--dish">
          <div>
            <dt>Where</dt>
            <dd>
              {site.address.line1}, {site.address.line2}, {site.address.locality}
            </dd>
          </div>
          <div>
            <dt>Seating</dt>
            <dd>Indoor tables, plus outdoor seating overlooking the park</dd>
          </div>
          <div>
            <dt>Open</dt>
            <dd>{site.hours.map((h) => h.label).join(' · ')}</dd>
          </div>
          <div>
            <dt>Cake</dt>
            <dd>
              <Link href="/cakes">Custom eggless cakes</Link> are made in the
              same kitchen
            </dd>
          </div>
        </dl>
        <p className="meta">
          Dogs are welcome in the outdoor seating —{' '}
          <Link href="/pet-friendly">the house rules are here</Link>. Supplying
          desserts to a venue of your own instead?{' '}
          <Link href="/gifting/events">That is event supply →</Link>
        </p>
      </section>

      <section className="section ground-blue">
        <div className="wrap">
          <h2>Tell us about your date</h2>
          <p>
            The quickest route is a message or a call. The more you can say
            about the group and the hours, the faster we can tell you yes or
            no.
          </p>
          <EnquiryCta
            label="Message us on WhatsApp"
            message="Hi Selkie’s, I’d like to ask about hosting a gathering at the café."
            source="web-parties-foot"
            inquiryType="private_booking"
            placement="parties_footer"
          />
        </div>
      </section>

      <PartiesSchema />
    </>
  );
}

/**
 * The hosting service, tied to the one business entity in app/layout.tsx.
 * No price, no rating, no claim the page itself does not make.
 */
function PartiesSchema() {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': `${site.url}/parties/#service`,
    name: 'Private gatherings at Selkie’s',
    serviceType: 'Private event hosting',
    description:
      'Birthdays, kitty parties, baby showers and workshops hosted at Selkie’s Café & Bakery, first floor of The Walk, Hiranandani Estate, Thane West.',
    url: `${site.url}/parties/`,
    provider: { '@id': `${site.url}/#business` },
    areaServed: site.areaServed.map((name) => ({ '@type': 'Place', name })),
    availableChannel: {
      '@type': 'ServiceChannel',
      serviceUrl: `${site.url}/parties/`,
      servicePhone: site.phone,
      serviceLocation: { '@id': `${site.url}/#business` },
    },
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
