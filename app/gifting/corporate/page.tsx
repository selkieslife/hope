import type { Metadata } from 'next';
import { allProducts } from '@/lib/content';
import { EnquiryCta } from '@/components/Enquiry';
import { EnquiryForm } from '@/components/EnquiryForm';
import { GiftingTabs } from '@/components/GiftingTabs';
import { Plate } from '@/components/Bits';

/**
 * Its own metadata, because this page gets forwarded.
 *
 * A buyer rarely acts alone: they open a link from a WhatsApp message and
 * send it on to procurement or to a client. That forwarded preview is often
 * the first thing the decision-maker ever sees of Selkie's, which is why this
 * is a page with its own title and description rather than a section anchor.
 */
export const metadata: Metadata = {
  title: "Corporate Gift Hampers in Thane | Selkie's Bakery",
  description:
    'Planning festive gifts for employees or clients in Thane or Mumbai? Share your box count, delivery locations and date with Selkie’s for a tailored quote.',
  alternates: { canonical: '/gifting/corporate/' },
  openGraph: {
    title: "Corporate gifting from Selkie's",
    description:
      'Curated dessert and bake boxes for clients and teams, quoted to your count and date.',
    type: 'website',
  },
};

export default function CorporateGiftingPage() {
  const inBoxes = allProducts().filter((p) => p.giftBoxEligible);

  return (
    <>
      <section className="section wrap">
        <p className="eyebrow">Gifting &amp; Catering</p>
        <h1>Corporate gift hampers from our Thane bakery</h1>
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
            {inBoxes.slice(0, 6).map((product) => (
              <li className="card" key={product.slug}>
                <Plate image={product.image} alt={product.imageAlt} wide />
                <h3 style={{ marginTop: '0.75rem' }}>{product.name}</h3>
                <p>{product.blurb}</p>
              </li>
            ))}
          </ul>
          <p className="meta" style={{ marginTop: '1.5rem' }}>
            Mixes are put together with you, from bakes that travel well.
            Tell us about dietary needs early and we&rsquo;ll tell you
            honestly what we can do.
          </p>
        </div>
      </section>

      <section className="section wrap">
        <h2>How it works</h2>
        <ul className="facts">
          <li>
            <span>Tell us</span>
            <span>How many boxes, the date, and where they need to go</span>
          </li>
          <li>
            <span>We send</span>
            <span>
              A written proposal: the box, what goes in it, branding, delivery
              and invoicing
            </span>
          </li>
        </ul>
        <p className="meta" style={{ marginTop: '1.5rem' }}>
          Minimums, lead time, branding options, delivery to one or many
          addresses, and GST invoicing are all confirmed in that proposal.
          Every order is quoted, because the box, the count and the branding
          all change the number. We&rsquo;ll give you a firm figure before
          anything is made.
        </p>
      </section>

      <section className="section ground-blue">
        <div className="wrap">
          <h2>Tell us what you need</h2>
          <p>
            The more of this you can give us up front, the faster the quote
            comes back.
          </p>
          <EnquiryForm
            type="corporate"
            source="web-gifting-corporate-form"
            fields={[
              { name: 'company', label: 'Company' },
              { name: 'name', label: 'Your name' },
              { name: 'phone', label: 'Phone or WhatsApp', type: 'tel' },
              { name: 'email', label: 'Email', type: 'email' },
              { name: 'occasion', label: 'Occasion', placeholder: 'Diwali, client gifting, onboarding…' },
              { name: 'quantity', label: 'How many boxes' },
              { name: 'date', label: 'Needed by', type: 'date' },
              {
                name: 'message',
                label: 'Anything else',
                type: 'textarea',
                placeholder: 'Dietary requirements, branding, delivery addresses…',
              },
            ]}
          />
        </div>
      </section>
    </>
  );
}
