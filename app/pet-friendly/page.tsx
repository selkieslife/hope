import type { Metadata } from 'next';
import Link from 'next/link';
import { pageMeta } from '@/lib/seo';
import { site } from '@/lib/site';
import { trackClick } from '@/lib/analytics/attrs';

/**
 * Dog-friendly.
 *
 * House rules as the owner stated them, 7 Dec 2026: dogs in the outdoor
 * seating overlooking the park, water bowls on request, and The Walk itself
 * places no pet restrictions.
 *
 * Two deliberate omissions.
 *
 * First, the page never says "the only" dog-friendly café at The Walk.
 * Doolally markets itself as pet-friendly on the same floor, so the claim
 * would be both wrong and easy to disprove — and a café caught overclaiming
 * on its own doorstep loses more than the search term is worth.
 *
 * Second, there is no dog menu here. Bought-in plain dog biscuits were
 * discussed but are not on the counter, and this page will not say they are.
 * Guest dogs are also the one case where our own range is actively unsafe:
 * chocolate, raisins, xylitol and nuts run through most of what we bake, and
 * sweetened whipped cream upsets a lot of dogs. Saying so plainly is better
 * service than a treat we do not yet stock.
 *
 * Still gated before merge: the rules need briefing to every shift, and the
 * page wants two or three photos of guest dogs with their owners' consent.
 * It carries no dog photograph because none exists yet.
 */
export const metadata: Metadata = pageMeta({
  title: "Dog-Friendly Café at The Walk, Hiranandani Estate | Selkie's",
  description:
    "Dogs are welcome in the outdoor seating at Selkie's, first floor of The Walk, Hiranandani Estate, Thane West, overlooking the park. Water bowls on request. Open 8:30am till late.",
  path: '/pet-friendly/',
});

export default function PetFriendlyPage() {
  return (
    <>
      <section className="section wrap">
        <p className="eyebrow">The Walk, Hiranandani Estate · Thane West</p>
        <h1>Dogs are welcome at Selkie&rsquo;s</h1>
        <p className="lede">
          Bring them to the outdoor seating on our side of the first floor,
          looking out over the park. Ask any of the team for a water bowl.
          We&rsquo;re open from 8:30am, so an early walk and a coffee work
          together.
        </p>
        <div className="actions">
          <a
            className="btn btn--primary"
            href={site.maps}
            {...trackClick('directions_click', {
              cta_id: 'pet_friendly_hero_directions',
              source_section: 'pet_friendly_hero',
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
              cta_id: 'pet_friendly_hero_phone',
              source_section: 'pet_friendly_hero',
            })}
          >
            Call {site.phoneDisplay}
          </a>
        </div>
      </section>

      <section className="section ground-white">
        <div className="wrap">
          <h2>The house rules, in full</h2>
          <ul className="cards">
            <li className="card">
              <h3>Outdoor seating only</h3>
              <p>
                Dogs are welcome in the outdoor seating overlooking the park,
                not in the indoor dining room. It is a kitchen rule, not a
                judgement on your dog.
              </p>
            </li>
            <li className="card">
              <h3>Water is on us</h3>
              <p>
                Ask any of the team and a bowl comes out. You do not need to
                order anything first.
              </p>
            </li>
            <li className="card">
              <h3>On a lead, and with you</h3>
              <p>
                Please keep them leashed and at your table. The Walk is a busy
                walkway and the first floor has a lot of foot traffic.
              </p>
            </li>
            <li className="card">
              <h3>Please don&rsquo;t share our bakes</h3>
              <p>
                Chocolate, raisins, xylitol and nuts run through most of what
                we make, and all four are genuinely bad for dogs — sweetened
                cream upsets a lot of them too. Bring their own treat and
                we&rsquo;ll bring the water.
              </p>
            </li>
          </ul>
        </div>
      </section>

      <section className="section wrap">
        <h2>Finding the outdoor seating</h2>
        <p>
          We&rsquo;re on the first floor at The Walk, at the far end — past
          PopTates, on the left. The floor looks like it stops before us, which
          catches almost everyone out the first time. The outdoor tables are on
          our side, facing the park.
        </p>
        <p className="meta">
          <Link href="/visit">The walk up, photographed step by step →</Link>
          <br />
          Bringing a group as well as a dog?{' '}
          <Link href="/parties">Private gatherings →</Link>
        </p>
      </section>
    </>
  );
}
