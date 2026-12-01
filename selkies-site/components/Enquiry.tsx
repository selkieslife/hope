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

/**
 * The longer form, for buyers who would rather write it all down than start a
 * chat. Consent is a separate, unticked box: the existing WhatsApp list was
 * built from billing numbers with no marketing opt-in, and this is where that
 * stops.
 *
 * action is left for the owner to point at the enquiry tracker (a Google Form
 * endpoint, a Supabase function, or Formspree). Until then it does nothing,
 * which is better than silently losing an enquiry.
 */
export function EnquiryForm({
  type,
  source,
  fields,
}: {
  type: 'cake' | 'corporate' | 'events';
  source: string;
  fields: { name: string; label: string; type?: string; placeholder?: string }[];
}) {
  return (
    <form className="stack" method="post" action="" aria-label="Enquiry">
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="source" value={source} />

      {fields.map((field) => (
        <div className="field" key={field.name}>
          <label htmlFor={`f-${field.name}`}>{field.label}</label>
          {field.type === 'textarea' ? (
            <textarea
              id={`f-${field.name}`}
              name={field.name}
              placeholder={field.placeholder}
            />
          ) : (
            <input
              id={`f-${field.name}`}
              name={field.name}
              type={field.type ?? 'text'}
              placeholder={field.placeholder}
            />
          )}
        </div>
      ))}

      <label className="checkline">
        <input type="checkbox" name="marketingConsent" value="yes" />
        <span>
          Send me occasional news about new bakes and seasonal boxes. We will
          not share your number, and you can stop any time.
        </span>
      </label>

      <div className="actions" style={{ marginTop: 0 }}>
        <button className="btn btn--primary" type="submit">
          Send enquiry
        </button>
      </div>
      <p className="meta">
        Prefer WhatsApp? <a href={whatsappLink('Hi Selkie’s, I have an enquiry.', source)}>Message us instead.</a>
      </p>
    </form>
  );
}
