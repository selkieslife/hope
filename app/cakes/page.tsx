import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import { site } from '@/lib/site';
import { whatsappLink } from '@/components/Enquiry';
import { trackClick } from '@/lib/analytics/attrs';
import { cakeOps, cakeSources, drafts, loadCakeCatalogue } from '@/lib/cakes';
import { CakeCatalogueProvider } from '@/components/cakes/CakeCatalogue';
import {
  CakeFlavours,
  CakeHeroActions,
  CakeHeroCard,
  CakePortfolio,
  CakeStickyBar,
} from '@/components/cakes/CakeSections';

export async function generateMetadata(): Promise<Metadata> {
  const catalogue = await loadCakeCatalogue();
  const share = catalogue.hero?.front ?? catalogue.commissions[0]?.media.find((m) => m.src.og);
  return pageMeta({
    // "Eggless" is in the title because every cake is eggless -- the owner
    // confirmed the rate card on 7 Dec 2026, so this is no longer "on
    // request". It is the qualifier most Thane cake searches carry.
    title: 'Eggless Custom Birthday & Celebration Cakes in Thane | Selkie’s',
    description:
      'Eggless custom cakes made by Selkie’s in Hiranandani Estate, Thane West, with whole-wheat and ragi-gur options. See recent designs, discover flavours and check your date on WhatsApp.',
    path: '/cakes/',
    // A real cake from the catalogue when one is published (JPEG, which
    // WhatsApp previews reliably); otherwise the site's default card.
    image: share?.src.og
      ? { url: share.src.og, alt: share.alt ?? 'A custom cake made by Selkie’s' }
      : undefined,
  });
}

/**
 * Custom cakes, one canonical page.
 *
 * Order: the cake and the first move (check a date), then the proof (cakes
 * we've made), then the choice (flavours), then the practical answers.
 * Every path ends in a WhatsApp conversation; nothing here is a price, a
 * cart or a form (W-09). Content comes from the Cake Desk catalogue
 * (lib/cakes.ts); sections with nothing published are left out rather than
 * filled with placeholders.
 */
export default async function CakesPage() {
  const catalogue = await loadCakeCatalogue();

  return (
    <CakeCatalogueProvider initial={catalogue}>
      <section className="section ground-pink cake-hero">
        <div className="wrap cake-hero__grid">
          <div className="cake-hero__copy">
            <p className="eyebrow">Hiranandani Estate · Thane West</p>
            <h1 className="home-hero__title">Eggless custom cakes in Thane</h1>
            <p className="lede">
              A favourite flavour, a photo you’ve saved, a detail only they’d recognise. Tell us who the cake is for and
              when you need it. We’ll help you choose the flavour, size and finish.
            </p>
            <CakeHeroActions />
          </div>
          <CakeHeroCard />
        </div>
      </section>

      <CakePortfolio />

      <CakeFlavours />

      <section className="section wrap cake-details" id="good-to-know" aria-labelledby="good-to-know-h">
        <h2 id="good-to-know-h">Good to know</h2>
        <ul className="facts cake-facts">
          <li>
            <details>
              <summary>How much notice</summary>
              <p>
                Selected designs can be ready with 24 hours’ notice. Detailed and tiered cakes need longer, depending on
                the date, so tell us yours first.
              </p>
            </details>
          </li>
          <li>
            <details>
              <summary>What size to order</summary>
              <p>
                For cream cakes we suggest starting at around 750 g. Tell us how many guests you’re expecting and we’ll
                recommend the size.
              </p>
            </details>
          </li>
          <li>
            <details>
              <summary>Eggless and whole wheat</summary>
              <p>Our cakes are eggless, and a whole wheat version is available. Mention it when you message us.</p>
            </details>
          </li>
          <li>
            <details>
              <summary>Collection</summary>
              <p>
                From the café: {site.address.line1}, {site.address.line2}, {site.address.locality} ({site.address.floorCue}).
              </p>
            </details>
          </li>
          <li>
            <details>
              <summary>Larger orders and venues</summary>
              <p>
                For orders of around 5 kg or more we can look at venues beyond Thane, once we’ve checked the venue and the
                date with you.
              </p>
            </details>
          </li>
          <li>
            <details>
              <summary>How we confirm a cake</summary>
              <p>
                Send a reference picture straight to WhatsApp. We recommend a size from your guest count, then confirm the
                design, collection or delivery, and your quote privately in the same chat.
              </p>
            </details>
          </li>
          <li>
            <details>
              <summary>Offices and events</summary>
              <p>
                Planning cakes for an office or a recurring event?{' '}
                <a
                  href={whatsappLink(drafts.events, cakeSources.events)}
                  {...trackClick('contact_click', {
                    contact_method: 'whatsapp',
                    inquiry_type: 'custom_cake',
                    cta_id: 'cakes_events_whatsapp',
                    source_section: 'cakes_details',
                  })}
                >
                  Tell us about it on WhatsApp ↗
                </a>
              </p>
            </details>
          </li>
        </ul>
        <p className="meta cake-contact">
          Call or WhatsApp <span className="cake-contact__number">{site.phoneDisplay}</span> ·{' '}
          <a
            href={`tel:${site.phone}`}
            {...trackClick('contact_click', {
              contact_method: 'phone',
              inquiry_type: 'custom_cake',
              cta_id: 'cakes_details_phone',
              source_section: 'cakes_details',
            })}
          >
            Call now
          </a>
        </p>

        <CakeFaqSchema />
      </section>

      <section className="section ground-pink cake-close">
        <div className="wrap">
          <h2>Tell us who it’s for.</h2>
          <div className="actions">
            <a
              className="btn btn--primary"
              href={whatsappLink(drafts.date, cakeSources.closing)}
              {...trackClick('contact_click', {
                contact_method: 'whatsapp',
                inquiry_type: 'custom_cake',
                cta_id: 'cakes_footer_whatsapp',
                source_section: 'cakes_footer',
              })}
            >
              Check my date on WhatsApp
            </a>
          </div>
          {cakeOps.sameDayReply ? (
            <p className="meta" style={{ marginTop: '0.75rem' }}>
              We reply on WhatsApp, usually the same day.
            </p>
          ) : null}
        </div>
      </section>

      <CakeStickyBar />
    </CakeCatalogueProvider>
  );
}

/**
 * FAQPage markup for the "Good to know" accordion above. Keep this in sync
 * with the <details> items there if their question or answer copy changes.
 */
function CakeFaqSchema() {
  const faqs: { question: string; answer: string }[] = [
    {
      question: 'How much notice',
      answer:
        'Selected designs can be ready with 24 hours’ notice. Detailed and tiered cakes need longer, depending on the date, so tell us yours first.',
    },
    {
      question: 'What size to order',
      answer:
        'For cream cakes we suggest starting at around 750 g. Tell us how many guests you’re expecting and we’ll recommend the size.',
    },
    {
      question: 'Eggless and whole wheat',
      answer: 'Our cakes are eggless, and a whole wheat version is available. Mention it when you message us.',
    },
    {
      question: 'Collection',
      answer: `From the café: ${site.address.line1}, ${site.address.line2}, ${site.address.locality} (${site.address.floorCue}).`,
    },
    {
      question: 'Larger orders and venues',
      answer:
        'For orders of around 5 kg or more we can look at venues beyond Thane, once we’ve checked the venue and the date with you.',
    },
    {
      question: 'How we confirm a cake',
      answer:
        'Send a reference picture straight to WhatsApp. We recommend a size from your guest count, then confirm the design, collection or delivery, and your quote privately in the same chat.',
    },
    {
      question: 'Offices and events',
      answer: 'Planning cakes for an office or a recurring event? Tell us about it on WhatsApp.',
    },
  ];

  const data = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': `${site.url}/cakes/#good-to-know`,
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
