import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import { EnquiryCta } from '@/components/Enquiry';

export const metadata: Metadata = pageMeta({
  title: "Custom Birthday Cakes in Thane West | Selkie's",
  description:
    'Plan a themed, tiered or volcano birthday cake with Selkie’s in Hiranandani Estate. Share your date, guest count and design idea for a personal quote.',
  path: '/cakes/',
});

/** Prefilled so the first message already answers what we need to quote. */
const cakeBrief =
  'Hi Selkie’s, I’d like to check availability for a cake on: __\n' +
  'It’s for __ guests.\n' +
  'My theme or reference is: __\n' +
  'Collection at The Walk, or delivery to: __\n' +
  'Dietary requirements (eggless, whole wheat…): __';

/**
 * Custom cakes.
 *
 * This is the page that has to rank for "custom cake Thane", which is how
 * people actually look for a cake maker — a search neither Instagram nor a
 * Google listing can win. So the words people search with are on the page,
 * and the single action is an enquiry.
 *
 * No prices (DEC W-09). The page wins on the work, the range and the ease of
 * asking.
 */
export default function CakesPage() {
  return (
    <>
      <section className="section wrap">
        <p className="eyebrow">Custom cakes</p>
        <h1>Custom birthday and celebration cakes in Thane West</h1>
        <p className="lede">
          Cakes made for the day they&rsquo;re for. Birthdays, anniversaries, first birthdays, farewells. Tell us the
          occasion, the date and roughly how many people, and we&rsquo;ll come
          back with a design and a quote.
        </p>
        <EnquiryCta
          label="Check my date on WhatsApp"
          message={cakeBrief}
          source="web-cakes"
          inquiryType="custom_cake"
          placement="cakes_hero"
          note="We reply on WhatsApp, usually the same day."
        />
      </section>

      <section className="section ground-white">
        <div className="wrap">
          <h2>What we make</h2>
          <ul className="cards">
            <li className="card">
              <h3>Tiered cakes</h3>
              <p>
                Two, three and four tiers, for weddings, big birthdays and
                anything that needs to be carried in by two people.
              </p>
            </li>
            <li className="card">
              <h3>Volcano cakes</h3>
              <p>
                Cut into and the centre flows out. The one to pick when there
                is a moment to film.
              </p>
            </li>
            <li className="card">
              <h3>Children&rsquo;s cakes</h3>
              <p>
                Characters, themes and colours, built for a room full of
                six-year-olds rather than for a photograph.
              </p>
            </li>
            <li className="card">
              <h3>Whole wheat and eggless</h3>
              <p>
                Whole wheat cakes, and eggless on request. Say so when you
                enquire and we will plan around it.
              </p>
            </li>
          </ul>
        </div>
      </section>

      <section className="section wrap">
        <h2>Good to know</h2>
        <ul className="facts">
          <li>
            <span>Eggless</span>
            <span>Available on request</span>
          </li>
          <li>
            <span>Whole wheat</span>
            <span>Available on request</span>
          </li>
          <li>
            <span>Collection</span>
            <span>From the cafe, 1st floor, The Walk</span>
          </li>
        </ul>

        <p className="meta" style={{ marginTop: '1.5rem' }}>
          How much notice we need, weekend availability and delivery all
          depend on the cake and the date. We confirm each of them in our
          reply, before anything is booked.
        </p>
        <p className="meta">
          Cakes are quoted rather than priced from a list, because size,
          tiers and design change the work involved.
        </p>
      </section>

      <section className="section ground-pink">
        <div className="wrap">
          <h2>Tell us about the cake</h2>
          <p>
            The quickest route is WhatsApp. Send the occasion, the date, how
            many people, and a picture of anything you like the look of.
          </p>
          <EnquiryCta
            label="Message us about a cake"
            message={cakeBrief}
            source="web-cakes-foot"
            inquiryType="custom_cake"
            placement="cakes_footer"
          />
        </div>
      </section>
    </>
  );
}
