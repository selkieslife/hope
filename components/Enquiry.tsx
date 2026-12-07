import { site } from '@/lib/site';
import { trackClick } from '@/lib/analytics/attrs';
import type { CtaId, InquiryType } from '@/lib/analytics/schema';

/**
 * Every commercial path ends in a conversation, not a cart.
 *
 * The WhatsApp link carries a source tag in the prefilled message, so an
 * enquiry can be attributed to the page it started on without any tracking
 * the guest cannot see. That tag is what makes "did the website produce
 * enquiries" answerable in the Monday scorecard, and it is the
 * `website_reference` column of the enquiry register
 * (docs/analytics/enquiry_register_template.csv).
 *
 * The tag identifies the page the message started from — only if the guest
 * actually sends it and leaves the tag in. It does not say which campaign
 * brought them to the site. Neither the message nor the tag is ever sent to
 * analytics; the click event carries only controlled values.
 */
export function whatsappLink(message: string, source: string): string {
  const text = `${message} [${source}]`;
  return `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`;
}

/** Where an enquiry block sits. Each placement owns two cta_ids. */
export type EnquiryPlacement =
  | 'cakes_hero'
  | 'cakes_footer'
  | 'gifting_corporate_hero'
  | 'gifting_corporate_footer'
  | 'event_supply_hero'
  | 'event_supply_footer'
  | 'parties_hero'
  | 'parties_footer'
  | 'snack_boxes_hero'
  | 'snack_boxes_footer';

// Compile-time check that every placement's cta_ids exist in the contract.
const _ctaCheck: Record<EnquiryPlacement, [CtaId, CtaId]> = {
  cakes_hero: ['cakes_hero_whatsapp', 'cakes_hero_phone'],
  cakes_footer: ['cakes_footer_whatsapp', 'cakes_footer_phone'],
  gifting_corporate_hero: ['gifting_corporate_hero_whatsapp', 'gifting_corporate_hero_phone'],
  gifting_corporate_footer: ['gifting_corporate_footer_whatsapp', 'gifting_corporate_footer_phone'],
  event_supply_hero: ['event_supply_hero_whatsapp', 'event_supply_hero_phone'],
  event_supply_footer: ['event_supply_footer_whatsapp', 'event_supply_footer_phone'],
  parties_hero: ['parties_hero_whatsapp', 'parties_hero_phone'],
  parties_footer: ['parties_footer_whatsapp', 'parties_footer_phone'],
  snack_boxes_hero: ['snack_boxes_hero_whatsapp', 'snack_boxes_hero_phone'],
  snack_boxes_footer: ['snack_boxes_footer_whatsapp', 'snack_boxes_footer_phone'],
};

export function EnquiryCta({
  label,
  message,
  source,
  note,
  inquiryType,
  placement,
}: {
  label: string;
  message: string;
  source: string;
  note?: string;
  inquiryType: InquiryType;
  placement: EnquiryPlacement;
}) {
  const [waId, phoneId] = _ctaCheck[placement];
  return (
    <div>
      <div className="actions">
        <a
          className="btn btn--primary"
          href={whatsappLink(message, source)}
          {...trackClick('contact_click', {
            contact_method: 'whatsapp',
            inquiry_type: inquiryType,
            cta_id: waId,
            source_section: placement,
          })}
        >
          {label}
        </a>
        <a
          className="btn"
          href={`tel:${site.phone}`}
          {...trackClick('contact_click', {
            contact_method: 'phone',
            inquiry_type: inquiryType,
            cta_id: phoneId,
            source_section: placement,
          })}
        >
          Call {site.phoneDisplay}
        </a>
      </div>
      {note ? (
        <p className="meta" style={{ marginTop: '0.75rem' }}>
          {note}
        </p>
      ) : null}
    </div>
  );
}
