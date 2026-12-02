'use client';

import { whatsappLink } from './Enquiry';

/**
 * The longer form, for buyers who would rather write it all down than start a
 * chat.
 *
 * There is no enquiry backend yet (the `enquiries` table has RLS on and no
 * insert policy), and a form that posts nowhere silently loses the lead. So
 * on submit the answers are composed into one WhatsApp message to the number
 * that is actually answered, and the buyer sends it themselves. When a real
 * endpoint exists, swap the submit handler; the fields stay the same.
 *
 * Consent is a separate, unticked box: the existing WhatsApp list was built
 * from billing numbers with no marketing opt-in, and this is where that stops.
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
  const heading: Record<typeof type, string> = {
    cake: 'cake enquiry',
    corporate: 'corporate gifting enquiry',
    events: 'event supply enquiry',
  };

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const lines = fields
      .map((field) => {
        const value = String(data.get(field.name) ?? '').trim();
        return value ? `${field.label}: ${value}` : '';
      })
      .filter(Boolean);
    const consent = data.get('marketingConsent') === 'yes' ? 'yes' : 'no';
    const message = [
      `Hi Selkie’s, here is my ${heading[type]}.`,
      ...lines,
      `OK to send occasional news: ${consent}`,
    ].join('\n');
    window.location.href = whatsappLink(message, source);
  }

  return (
    <form className="stack" onSubmit={onSubmit} aria-label="Enquiry">
      {fields.map((field) => (
        <div className="field" key={field.name}>
          <label htmlFor={`f-${field.name}`}>{field.label}</label>
          {field.type === 'textarea' ? (
            <textarea id={`f-${field.name}`} name={field.name} placeholder={field.placeholder} />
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
          Send on WhatsApp
        </button>
      </div>
      <p className="meta">
        This opens WhatsApp with your details filled in, so the enquiry reaches
        us directly. Nothing is sent until you press send there.
      </p>
    </form>
  );
}
