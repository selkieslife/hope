import type { Metadata } from 'next';
import Link from 'next/link';
import { pageMeta } from '@/lib/seo';
import { site } from '@/lib/site';
import { VisitBlock } from '@/components/VisitBlock';
import { trackClick } from '@/lib/analytics/attrs';

/**
 * Retargeted 7 Dec 2026 (SEO audit, cluster B). Selkie's is open to midnight
 * on weeknights and 1am Friday to Sunday, while the cafés around it close at
 * 11 to 11:30pm. "Open late" is the one thing this page can win on that the
 * neighbours cannot copy, so it goes in the title.
 */
export const metadata: Metadata = pageMeta({
  title: "Café Open Late in Hiranandani Estate, Thane | Selkie's at The Walk",
  description:
    "Selkie's is open 8:30am to midnight, and to 1am Friday to Sunday, on the first floor of The Walk, Hiranandani Estate, Thane West. Follow the photographed route past PopTates.",
  path: '/visit/',
});

/**
 * Visit.
 *
 * The footfall diagnosis found that the constraint is not the product, it is
 * that Selkie's is invisible at the moment someone decides where to go — and
 * that direction requests are falling even as impressions rise. A first-floor
 * unit at the far end of a mall is a wayfinding problem before it is a
 * marketing one.
 *
 * So the most valuable thing on this page is not the map embed, it is the
 * photographed walk up. Someone standing on the ground floor should be able
 * to match what is on their screen to what is in front of them.
 */
export default function VisitPage() {
  const steps = [
    {
      title: 'Start at the screen by Aromas',
      body: 'Ground floor, in the garden area. The tall vertical screen is ours — if gelato is playing, you are in the right place.',
      image: '/img/visit/step-1-aromas.webp',
      imageAlt:
        "Ground-floor walkway near Aromas at The Walk, Hiranandani Estate, Thane — the start of the walk up to Selkie's",
      imageWidth: 1086,
      imageHeight: 1448,
      imageSrcSet: '/img/visit/step-1-aromas-800.webp 800w, /img/visit/step-1-aromas.webp 1086w',
    },
    {
      title: 'Take the stairs or lift to the first floor',
      body: 'Either works. The lift comes out on the same side.',
      image: '/img/visit/step-2-lift-lobby.webp',
      imageAlt: 'Lift and stairs lobby at The Walk, Hiranandani Estate, Thane, up to the first floor',
      imageWidth: 1200,
      imageHeight: 1600,
      imageSrcSet:
        '/img/visit/step-2-lift-lobby-800.webp 800w, /img/visit/step-2-lift-lobby.webp 1200w',
    },
    {
      title: 'Turn towards PopTates and keep going',
      body: 'Most people stop here, because the floor looks like it ends at PopTates and Doolally. It does not.',
      image: '/img/visit/step-3-poptates.webp',
      imageAlt:
        'First-floor walkway past PopTates at The Walk, Hiranandani Estate, Thane, continuing on towards Selkie’s',
      imageWidth: 960,
      imageHeight: 1280,
      imageSrcSet: '/img/visit/step-3-poptates-800.webp 800w, /img/visit/step-3-poptates.webp 960w',
    },
    {
      title: 'We are just past them, on the left',
      body: 'Opposite PopTates. Look for the Selkie’s shopfront.',
      image: '/img/visit/step-4-storefront.webp',
      imageAlt: "Selkie's Café shopfront, first floor, The Walk, Hiranandani Estate, Thane",
      imageWidth: 960,
      imageHeight: 1280,
      imageSrcSet:
        '/img/visit/step-4-storefront-800.webp 800w, /img/visit/step-4-storefront.webp 960w',
    },
  ];

  return (
    <>
      <section className="section wrap">
        <p className="eyebrow">Find us</p>
        <h1>
          Visit Selkie&rsquo;s at The Walk, Hiranandani Estate — open late
        </h1>
        <p className="lede">
          Savouries and coffee from 8:30am, desserts till midnight, and till
          1am on Friday, Saturday and Sunday. First floor. Keep walking past
          PopTates. Selkie&rsquo;s is at the far end of the first floor at The
          Walk — the floor looks like it stops at PopTates and Doolally, and
          that is the bit that catches everyone out.
        </p>
        <div className="actions">
          <a
            className="btn btn--primary"
            href={site.maps}
            {...trackClick('directions_click', {
              cta_id: 'visit_hero_directions',
              source_section: 'visit_hero',
            })}
          >
            Get directions
          </a>
          <a
            className="btn"
            href={`tel:${site.phone}`}
            {...trackClick('contact_click', {
              contact_method: 'phone',
              inquiry_type: 'general',
              cta_id: 'visit_hero_phone',
              source_section: 'visit_hero',
            })}
          >
            Call {site.phoneDisplay}
          </a>
        </div>
      </section>

      <section className="section ground-white">
        <div className="wrap">
          <h2>The walk up, in four steps</h2>
          <ol className="cards" style={{ counterReset: 'step' }}>
            {steps.map((step, i) => (
              <li className="card" key={step.title}>
                <img
                  className="card__photo"
                  src={step.image}
                  alt={step.imageAlt}
                  width={step.imageWidth}
                  height={step.imageHeight}
                  srcSet={step.imageSrcSet}
                  sizes="(max-width: 40rem) 100vw, 22rem"
                  loading={i === 0 ? 'eager' : 'lazy'}
                  fetchPriority={i === 0 ? 'high' : 'auto'}
                  decoding="async"
                />
                <h3>
                  {i + 1}. {step.title}
                </h3>
                <p>{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section wrap">
        <VisitBlock heading="Hours, map and contact" />
        <p className="meta" style={{ marginTop: '1rem' }}>
          Bringing a dog? <Link href="/pet-friendly">Where dogs can sit →</Link>
          <br />
          Booking for a group? <Link href="/parties">Private gatherings →</Link>
        </p>
      </section>

      <section className="section ground-pink">
        <div className="wrap">
          <h2>Can&rsquo;t come up?</h2>
          <p>
            We&rsquo;re on Swiggy and Zomato.
          </p>
          <div className="actions">
            {site.swiggy ? (
              <a
                className="btn"
                href={site.swiggy}
                {...trackClick('partner_click', {
                  platform: 'swiggy',
                  action_type: 'order_delivery',
                  cta_id: 'visit_delivery_swiggy',
                  source_section: 'visit_delivery',
                })}
              >
                Swiggy
              </a>
            ) : null}
            {site.zomato ? (
              <a
                className="btn"
                href={site.zomato}
                {...trackClick('partner_click', {
                  platform: 'zomato',
                  action_type: 'order_delivery',
                  cta_id: 'visit_delivery_zomato',
                  source_section: 'visit_delivery',
                })}
              >
                Zomato
              </a>
            ) : null}
          </div>
        </div>
      </section>
    </>
  );
}
