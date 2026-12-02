import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import { site } from '@/lib/site';
import { VisitBlock } from '@/components/VisitBlock';
import { trackClick } from '@/lib/analytics/attrs';

export const metadata: Metadata = pageMeta({
  title: "Visit Selkie's Café | The Walk, Hiranandani Estate, Thane",
  description:
    "Find Selkie's at Shop 1023, first floor of The Walk, Hiranandani Estate, Thane West. Open Google Maps and follow the route past PopTates.",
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
    },
    {
      title: 'Take the stairs or lift to the first floor',
      body: 'Either works. The lift comes out on the same side.',
    },
    {
      title: 'Turn towards PopTates and keep going',
      body: 'Most people stop here, because the floor looks like it ends at PopTates and Doolally. It does not.',
    },
    {
      title: 'We are just past them, on the left',
      body: 'Opposite PopTates. Look for the Selkie’s shopfront.',
    },
  ];

  return (
    <>
      <section className="section wrap">
        <p className="eyebrow">Find us</p>
        <h1>Visit Selkie&rsquo;s at The Walk, Hiranandani Estate</h1>
        <p className="lede">
          First floor. Keep walking past PopTates. Selkie&rsquo;s is at the far
          end of the first floor at The Walk — the floor looks like it stops at
          PopTates and Doolally, and that is the bit that catches everyone out.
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
                {/* Route photos go here, one per step, once shot. Until then
                    the card is text-only rather than showing an empty plate. */}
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
