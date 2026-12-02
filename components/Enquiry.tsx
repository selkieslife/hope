import { site } from '@/lib/site';

/**
 * Every commercial path ends in a conversation, not a cart.
 *
 * The WhatsApp link carries a source tag in the prefilled message, so an
 * enquiry can be attributed to the page it started on without any tracking
 * the guest cannot see. That tag is what makes "did the website produce
 * enquiries" answerable in the Monday scorecard.
 */
export function whatsappLink(message: string, source: string): string {
  const text = `${message} [${source}]`;
  return `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`;
}

export function EnquiryCta({
  label,
  message,
  source,
  note,
}: {
  label: string;
  message: string;
  source: string;
  note?: string;
}) {
  return (
    <div>
      <div className="actions">
        <a className="btn btn--primary" href={whatsappLink(message, source)}>
          {label}
        </a>
        <a className="btn" href={`tel:${site.phone}`}>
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
