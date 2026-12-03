import { describe, expect, it } from 'vitest';
import { sanitizeLocation, sanitizeReferrer, hasAttribution } from '@/lib/analytics/url';
import { parseStored, CONSENT_TTL_DAYS } from '@/lib/analytics/consent';

describe('page_location sanitiser', () => {
  it('keeps only allowlisted parameters, lower-cased UTMs, no hash', () => {
    const out = sanitizeLocation(
      'https://WWW.selkies.in/cakes/?utm_source=Instagram&utm_medium=social&name=Asha&phone=9876543210&text=hello#top',
    );
    expect(out).toBe('https://www.selkies.in/cakes/?utm_source=instagram&utm_medium=social');
  });

  it('refuses UTM values that look like personal data or free text', () => {
    const out = sanitizeLocation(
      'https://www.selkies.in/?utm_source=asha@example.com&utm_medium=qr&utm_campaign=call 9876543210&utm_content=98765432100',
    );
    expect(out).toBe('https://www.selkies.in/?utm_medium=qr');
  });

  it('drops tracking/debug noise and keeps Google click ids and the menu view', () => {
    const out = sanitizeLocation(
      'https://www.selkies.in/menu/?view=craving&fbclid=abc&gtm_debug=123&selkies_internal=on&gclid=Cj0KC_x-1',
    );
    expect(out).toBe('https://www.selkies.in/menu/?gclid=Cj0KC_x-1&view=craving');
  });

  it('merges carried attribution without overriding the page', () => {
    expect(sanitizeLocation('https://www.selkies.in/world/japan/', [['utm_source', 'cafe'], ['utm_medium', 'qr']]))
      .toBe('https://www.selkies.in/world/japan/?utm_source=cafe&utm_medium=qr');
    expect(sanitizeLocation('https://www.selkies.in/?utm_source=google', [['utm_source', 'cafe'], ['evil', 'x']]))
      .toBe('https://www.selkies.in/?utm_source=google');
  });

  it('rejects non-web URLs', () => {
    expect(sanitizeLocation('javascript:alert(1)')).toBeNull();
    expect(sanitizeLocation('not a url')).toBeNull();
  });

  it('reduces external referrers to their origin', () => {
    expect(sanitizeReferrer('https://l.instagram.com/?u=https%3A%2F%2Fselkies.in&e=AT0', 'https://www.selkies.in'))
      .toBe('https://l.instagram.com/');
    expect(sanitizeReferrer('https://www.selkies.in/menu/?phone=1#x', 'https://www.selkies.in'))
      .toBe('https://www.selkies.in/menu/');
    expect(sanitizeReferrer('', 'https://www.selkies.in')).toBeNull();
  });

  it('detects attribution separately from functional params', () => {
    expect(hasAttribution('?view=craving')).toBe(false);
    expect(hasAttribution('?utm_source=cafe')).toBe(true);
  });
});

describe('stored consent', () => {
  const now = Date.UTC(2026, 11, 3);
  const day = 86400000;
  it('reads granted/denied and treats everything else as unset', () => {
    expect(parseStored(null, now)).toBe('unset');
    expect(parseStored('garbage', now)).toBe('unset');
    expect(parseStored(JSON.stringify({ analytics: 'yes', ts: now }), now)).toBe('unset');
    expect(parseStored(JSON.stringify({ analytics: 'granted', ts: now - day }), now)).toBe('granted');
    expect(parseStored(JSON.stringify({ analytics: 'denied', ts: now }), now)).toBe('denied');
  });
  it('expires a choice after the TTL and distrusts future timestamps', () => {
    expect(parseStored(JSON.stringify({ analytics: 'granted', ts: now - (CONSENT_TTL_DAYS + 1) * day }), now)).toBe('unset');
    expect(parseStored(JSON.stringify({ analytics: 'granted', ts: now + 5 * day }), now)).toBe('unset');
  });
});
