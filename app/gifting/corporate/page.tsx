import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import { allProducts, productImage } from '@/lib/content';
import { EnquiryCta } from '@/components/Enquiry';
import { GiftingTabs } from '@/components/GiftingTabs';
import { Plate } from '@/components/Bits';
import { trackExposure } from '@/lib/analytics/attrs';
import { categoryValue, countryValue } from '@/lib/analytics/schema';

/**
 * Its own metadata, because this page gets forwarded.
 *
 * A buyer rarely acts alone: they open a link from a WhatsApp message and
 * send it on to procurement or to a client. That forwarded preview is often
 * the first thing the decision-maker ever sees of Selkie's, which is why this
 * is a page with its own title and description rather than a section anchor.
 */
export const metadata: Metadata = pageMeta({
  title: "Corporate Gifting & Gift Hampers in Thane & Mumbai | Selkie's",
  description:
    'Corporate gifting from Selkie’s bakery in Thane: client and employee hampers, festive boxes and office snack boxes, with GST invoicing and bulk delivery across Thane and Mumbai.',
  path: '/gifting/corporate/',
});

export default function CorporateGiftingPage() {
  const inBoxes = allProducts().filter((p) => p.giftBoxEligible);

  return (
    <>
      <section className="section wrap">
        <p className="eyebrow">Gifting &amp; Catering</p>
        <h1>Corporate gifting and gift hampers from our Thane bakery</h1>
        <p className="lede">
          Boxes worth putting your name on. Client gifts, team thank-yous and festive hampers, packed with the
          same bakes we sell over the counter. Tell us the number and the
          occasion and we&rsquo;ll put a proposal together.
        </p>
        <GiftingTabs current="corporate" />
        <EnquiryCta
          label="Request a gifting quote"
          message="Hi Selkie’s, I’d like a quote for corporate gifting."
          source="web-gifting-corporate"
          inquiryType="gifting"
          placement="gifting_corporate_hero"
        />
      </section>

      <section className="section ground-white">
        <div className="wrap">
          <h2>What goes in a box</h2>
          <p>
            Boxes are built from the range, not from a separate gifting
            catalogue, so what your client opens is what we actually make.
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
                  source_section: 'gifting_corporate_range',
                })}
              >
                <Plate {...productImage(product)} wide />
                <h3 style={{ marginTop: '0.75rem' }}>{product.name}</h3>
                <p>{product.blurb}</p>
              </li>
            ))}
          </ul>
          <p className="meta" style={{ marginTop: '1.5rem' }}>
            Mixes are put together with you. Vegetarian, eggless and
            nut-free boxes can be arranged — say so early and we will plan the
            mix around it.
          </p>
        </div>
      </section>

      <section className="section wrap">
        <h2>How it works</h2>
        <p>
          Every order is quoted, because the box, the count and the branding
          all change the number. Message us the occasion and roughly how many
          boxes, and we&rsquo;ll come back with a firm figure before anything
          is made.
        </p>
      </section>

      <section className="section ground-blue">
        <div className="wrap">
          <h2>Tell us what you need</h2>
          <p>
            The quickest route is a message or a call. Share the occasion, how
            many boxes and when you need them, and we&rsquo;ll take it from
            there.
          </p>
          <EnquiryCta
            label="Message us on WhatsApp"
            message="Hi Selkie’s, I’d like a quote for corporate gifting."
            source="web-gifting-corporate-foot"
            inquiryType="gifting"
            placement="gifting_corporate_footer"
          />
        </div>
      </section>
    </>
  );
}
