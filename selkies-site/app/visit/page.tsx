import type { Metadata } from 'next';
import { site } from '@/lib/site';

export const metadata: Metadata = {
  title: "Find us | Selkie's, 1st floor, The Walk, Hiranandani Estate, Thane",
  description:
    "Selkie's is on the 1st floor of The Walk in Hiranandani Estate, Thane — opposite PopTates, past Doolally. Directions, hours and parking.",
};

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
        <h1>First floor. Keep walking past PopTates.</h1>
        <p className="lede">
          Selkie&rsquo;s is at the far end of the first floor at The Walk. The
          floor looks like it stops at PopTates and Doolally — that is the bit
          that catches everyone out.
        </p>
        <div className="actions">
          <a className="btn btn--primary" href={site.maps}>
            Open in Maps
          </a>
          <a className="btn" href={`tel:${site.phone}`}>
            Call {site.phoneDisplay}
          </a>
        </div>
      </section>

      <section className="section ground-white">
        <div className="wrap">
          <h2>The walk up, in four steps</h2>
          <p className="meta">
            Photographs for each step still to be shot — this is the single
            highest-value asset on the site for getting people upstairs.
          </p>
          <ol className="cards" style={{ counterReset: 'step' }}>
            {steps.map((step, i) => (
              <li className="card" key={step.title}>
                <div className="plate plate--wide" aria-hidden="true">
                  photo {i + 1}
                </div>
                <h3 style={{ marginTop: '0.75rem' }}>
                  {i + 1}. {step.title}
                </h3>
                <p>{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section wrap">
        <h2>Practical things</h2>
        <ul className="facts">
          <li>
            <span>Address</span>
            <span>
              {site.address.line1}
              <br />
              {site.address.line2}
              <br />
              {site.address.locality}
            </span>
          </li>
          <li>
            <span>Floor</span>
            <span>{site.address.floorCue}</span>
          </li>
          <li>
            <span>Opens</span>
            <span className="tbd">Owner to confirm (around 10am)</span>
          </li>
          <li>
            <span>Closes</span>
            <span className="tbd">Owner to confirm</span>
          </li>
          <li>
            <span>Parking</span>
            <span className="tbd">Owner to confirm The Walk parking</span>
          </li>
          <li>
            <span>Phone</span>
            <span>
              <a href={`tel:${site.phone}`}>{site.phoneDisplay}</a>
            </span>
          </li>
        </ul>
      </section>

      <section className="section ground-pink">
        <div className="wrap">
          <h2>Can&rsquo;t come up?</h2>
          <p>
            We&rsquo;re on Swiggy and Zomato. Some things travel better than
            others — anything built on choux pastry is best eaten here.
          </p>
          <div className="actions">
            {site.swiggy ? (
              <a className="btn" href={site.swiggy}>
                Swiggy
              </a>
            ) : (
              <span className="tbd">Swiggy link to add</span>
            )}
            {site.zomato ? (
              <a className="btn" href={site.zomato}>
                Zomato
              </a>
            ) : (
              <span className="tbd">Zomato link to add</span>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
