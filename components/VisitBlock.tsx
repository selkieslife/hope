import { site } from '@/lib/site';
import { TodayHours } from './TodayHours';
import { trackClick, trackExposure } from '@/lib/analytics/attrs';

const dayShort: Record<string, string> = {
  Monday: 'Mon', Tuesday: 'Tue', Wednesday: 'Wed', Thursday: 'Thu',
  Friday: 'Fri', Saturday: 'Sat', Sunday: 'Sun',
};

/**
 * The one Visit block, used on the home page and on /visit.
 *
 * Everything a first-time guest needs to decide and to arrive, in one card:
 * where the pin is, whether we are open when they want to come, how to get
 * directions, and a person to reach. Hours come from site.hours, the same
 * data the JSON-LD uses, so the page and Google can't drift apart.
 */
export function VisitBlock({ heading = 'Visit Selkie’s', headingLevel = 2 }: {
  heading?: string;
  headingLevel?: 1 | 2;
}) {
  const H = headingLevel === 1 ? 'h1' : 'h2';
  return (
    <div className="visit-block" {...trackExposure('section_view', { section_id: 'cafe_visit' })}>
      <div className="visit-block__map">
        <iframe
          src={site.mapEmbed}
          title="Selkie’s on Google Maps — 1st floor, The Walk, Hiranandani Estate"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
      </div>

      <div className="visit-block__info">
        <p className="eyebrow">Visit</p>
        <H className="visit-block__title">{heading}</H>

        <address className="visit-block__address">
          {site.address.line1}
          <br />
          {site.address.line2}, {site.address.locality}
        </address>
        <p className="visit-block__cue">
          First floor — keep walking past PopTates and Doolally.
        </p>

        <div className="visit-block__hours">
          <TodayHours />
          <dl>
            {site.hours.map((h) => (
              <div key={h.label}>
                <dt>
                  {dayShort[h.days[0]]}&ndash;{dayShort[h.days[h.days.length - 1]]}
                </dt>
                <dd>{h.label}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="actions">
          <a
            className="btn btn--primary"
            href={site.maps}
            {...trackClick('directions_click', {
              cta_id: 'visit_block_directions',
              source_section: 'visit_block',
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
              cta_id: 'visit_block_phone',
              source_section: 'visit_block',
            })}
          >
            Call {site.phoneDisplay}
          </a>
          <a
            className="btn"
            href={`https://wa.me/${site.whatsapp}`}
            {...trackClick('contact_click', {
              contact_method: 'whatsapp',
              inquiry_type: 'general',
              cta_id: 'visit_block_whatsapp',
              source_section: 'visit_block',
            })}
          >
            WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
}
