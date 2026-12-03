/**
 * URL sanitisation — allowlist, never blocklist.
 *
 * GA4 receives page_location and page_referrer from here and nowhere else
 * (the GTM tags are configured to use these values, see docs). Anything not
 * on the allowlist is dropped, so a parameter nobody anticipated — a phone
 * number pasted into a link, a WhatsApp ?text=, a GTM debug token, a Meta
 * click id — cannot reach GA4 just because it was in the address bar.
 */

/** Campaign parameters GA4 uses for attribution. */
export const ATTRIBUTION_PARAMS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
  'utm_id',
  'utm_source_platform',
  // Google Ads auto-tagging. Kept so Ads can be linked later without a code
  // change; they are click identifiers, not personal data, and the site
  // never logs them anywhere else.
  'gclid',
  'gbraid',
  'wbraid',
] as const;

/** Site-state parameters that change what a page shows. */
export const FUNCTIONAL_PARAMS = ['view'] as const;

const KEEP = new Set<string>([...ATTRIBUTION_PARAMS, ...FUNCTIONAL_PARAMS]);

/** Campaign values: lowercase, controlled characters, bounded length. */
const CAMPAIGN_VALUE = /^[a-z0-9][a-z0-9_.\-]{0,99}$/;
/** Click identifiers are opaque tokens. */
const CLICK_ID = /^[A-Za-z0-9_\-]{1,200}$/;
const VIEW_VALUE = /^(country|craving)$/;

function cleanValue(key: string, value: string): string | null {
  if (key === 'gclid' || key === 'gbraid' || key === 'wbraid') {
    return CLICK_ID.test(value) ? value : null;
  }
  if (key === 'view') return VIEW_VALUE.test(value) ? value : null;
  // UTMs: normalise case (convention is lowercase) and refuse anything that
  // looks like free text, an email or a phone number.
  const v = value.trim().toLowerCase();
  if (!CAMPAIGN_VALUE.test(v)) return null;
  if (/@/.test(v) || /\d{7,}/.test(v)) return null;
  return v;
}

/** Allowed params from a query string, cleaned, in a stable order. */
export function allowedParams(search: string): [string, string][] {
  const out: [string, string][] = [];
  let params: URLSearchParams;
  try {
    params = new URLSearchParams(search);
  } catch {
    return out;
  }
  const order = [...ATTRIBUTION_PARAMS, ...FUNCTIONAL_PARAMS] as readonly string[];
  for (const key of order) {
    const value = params.get(key);
    if (value === null) continue;
    const clean = cleanValue(key, value);
    if (clean !== null) out.push([key, clean]);
  }
  return out;
}

export function hasAttribution(search: string): boolean {
  return allowedParams(search).some(([k]) => k !== 'view');
}

/** Only the attribution subset (no functional params). */
export function attributionParams(search: string): [string, string][] {
  return allowedParams(search).filter(([k]) => k !== 'view');
}

/**
 * page_location: origin + path + allowlisted query. Hash is dropped (in-page
 * anchors are not pages). Host is lower-cased.
 */
export function sanitizeLocation(href: string, extra: [string, string][] = []): string | null {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  const kept = allowedParams(url.search);
  const keys = new Set(kept.map(([k]) => k));
  for (const [k, v] of extra) {
    if (!keys.has(k) && KEEP.has(k)) {
      const clean = cleanValue(k, v);
      if (clean !== null) kept.push([k, clean]);
    }
  }
  // One canonical order, so the same page always yields the same string.
  const order = [...ATTRIBUTION_PARAMS, ...FUNCTIONAL_PARAMS] as readonly string[];
  kept.sort((x, y) => order.indexOf(x[0]) - order.indexOf(y[0]));
  const query = kept.length ? `?${new URLSearchParams(kept).toString()}` : '';
  return `${url.protocol}//${url.host.toLowerCase()}${url.pathname}${query}`;
}

/**
 * page_referrer. External referrers are reduced to their origin — enough for
 * GA4 to classify the source (google.com, instagram.com), nothing more.
 * Same-origin referrers are sanitised like page_location.
 */
export function sanitizeReferrer(referrer: string, currentOrigin: string): string | null {
  if (!referrer) return null;
  let url: URL;
  try {
    url = new URL(referrer);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  if (url.origin === currentOrigin) return sanitizeLocation(referrer);
  return `${url.protocol}//${url.host.toLowerCase()}/`;
}
