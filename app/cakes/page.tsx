import type { Metadata } from 'next';
import { EnquiryCta } from '@/components/Enquiry';

export const metadata: Metadata = {
  title: "Custom cakes in Thane | Selkie's, Hiranandani Estate",
  description:
    'Custom celebration cakes baked in Hiranandani Estate, Thane — tiered, eggless and whole wheat options. Tell us the date and we will quote.',
};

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
        <h1>Cakes made for the day they&rsquo;re for.</h1>
        <p className="lede">
          Birthdays, anniversaries, first birthdays, farewells. Tell us the
          occasion, the date and roughly how many people, and we&rsquo;ll come
          back with a design and a quote.
        </p>
        <EnquiryCta
          label="Start a cake enquiry"
          message="Hi Selkie’s, I’d like to enquire about a custom cake."
          source="web-cakes"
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
        <h2>Before you ask</h2>
        <ul className="facts">
          <li>
            <span>Notice we need</span>
            <span className="tbd">Owner to confirm standard lead time</span>
          </li>
          <li>
            <span>Weekend cakes</span>
            <span className="tbd">
              Owner to confirm the weekday cut-off for Saturday and Sunday
            </span>
          </li>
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
          <li>
            <span>Delivery</span>
            <span className="tbd">Owner to confirm area and charges</span>
          </li>
        </ul>

        <p className="meta" style={{ marginTop: '1.5rem' }}>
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
            message="Hi Selkie’s, I’d like a cake for:"
            source="web-cakes-foot"
          />
        </div>
      </section>
    </>
  );
}
