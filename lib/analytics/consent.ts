/**
 * Consent boundary.
 *
 * The site had no consent mechanism, so this is the only one: no second CMP
 * sits beside it. The approach is deliberately conservative and the policy
 * choices are named so the owner can change them knowingly (see
 * docs/analytics/README.md, "Consent"):
 *
 *  - Before a choice: GTM is not loaded. No Google or Microsoft request is
 *    made, no analytics cookie is set, and website events are dropped (not
 *    queued).
 *  - Accept: Google consent mode is updated (analytics_storage granted; all
 *    advertising signals stay denied — the site runs no ads), GTM loads, and a
 *    page_view for the page the visitor is on is sent. Earlier clicks and
 *    impressions are NOT replayed.
 *  - Reject: nothing loads; the choice is remembered.
 *  - Withdraw (footer link): consent mode and Clarity are told "denied",
 *    website events stop immediately, and first-party analytics cookies are
 *    removed. GTM already in memory stays until the next page load, but every
 *    tag in it requires analytics_storage.
 *  - Return visit: the stored choice is applied in <head> before anything
 *    else runs. A choice expires after CONSENT_TTL_DAYS and is asked again.
 *
 * This is a technical implementation, not legal advice.
 */

import { analyticsConfig, gtmScriptUrl, type AnalyticsConfig } from './config';

export const CONSENT_KEY = 'selkies.consent.v1';
export const CONSENT_TTL_DAYS = 365;
const DAY = 24 * 60 * 60 * 1000;

export type ConsentState = 'granted' | 'denied' | 'unset';

interface StoredConsent {
  analytics: 'granted' | 'denied';
  ts: number;
}

export function parseStored(raw: string | null, now: number): ConsentState {
  if (!raw) return 'unset';
  try {
    const v = JSON.parse(raw) as StoredConsent;
    if (v.analytics !== 'granted' && v.analytics !== 'denied') return 'unset';
    if (typeof v.ts !== 'number' || now - v.ts > CONSENT_TTL_DAYS * DAY || v.ts > now + DAY) return 'unset';
    return v.analytics;
  } catch {
    return 'unset';
  }
}

/* ------------------------------------------------------------------ */
/* Runtime (browser)                                                   */
/* ------------------------------------------------------------------ */

type Listener = (state: ConsentState) => void;
const listeners = new Set<Listener>();
/** In-memory fallback when storage is unavailable (private browsing). */
let memoryState: ConsentState | null = null;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    clarity?: (...args: unknown[]) => void;
    __selkiesGtmLoaded?: boolean;
  }
}

export function readConsent(): ConsentState {
  if (memoryState) return memoryState;
  try {
    return parseStored(window.localStorage.getItem(CONSENT_KEY), Date.now());
  } catch {
    return 'unset';
  }
}

export function onConsentChange(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// GTM reads consent commands as `arguments` objects, exactly as gtag.js
// pushes them; a plain array would be ignored.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function gtag(..._args: unknown[]): void {
  window.dataLayer = window.dataLayer || [];
  // eslint-disable-next-line prefer-rest-params
  window.dataLayer.push(arguments);
}

export function loadGtm(config: AnalyticsConfig = analyticsConfig): void {
  if (window.__selkiesGtmLoaded) return;
  const src = gtmScriptUrl(config);
  if (!src) return;
  window.__selkiesGtmLoaded = true;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  const s = document.createElement('script');
  s.async = true;
  s.src = src;
  document.head.appendChild(s);
}

function store(state: 'granted' | 'denied'): void {
  memoryState = state;
  try {
    window.localStorage.setItem(CONSENT_KEY, JSON.stringify({ analytics: state, ts: Date.now() }));
    memoryState = null;
  } catch {
    /* keep the in-memory choice for this page only */
  }
}

const ANALYTICS_COOKIES = [/^_ga$/, /^_ga_/, /^_gid$/, /^_gat/, /^_clck$/, /^_clsk$/];

function clearAnalyticsCookies(): void {
  const names = document.cookie
    .split(';')
    .map((c) => c.split('=')[0]?.trim())
    .filter((n): n is string => Boolean(n) && ANALYTICS_COOKIES.some((re) => re.test(n!)));
  const host = window.location.hostname;
  const parts = host.split('.');
  const domains = [host, ...parts.slice(1).map((_, i) => '.' + parts.slice(i + 1).join('.')), '.' + host];
  for (const name of names) {
    for (const domain of ['', ...domains]) {
      document.cookie = `${name}=; Max-Age=0; path=/${domain ? `; domain=${domain}` : ''}`;
    }
  }
}

export function grantConsent(): void {
  store('granted');
  gtag('consent', 'update', { analytics_storage: 'granted' });
  loadGtm();
  try {
    window.clarity?.('consentv2', { analytics_Storage: 'granted', ad_Storage: 'denied' });
  } catch {
    /* Clarity not loaded yet: its GTM tag passes consent itself */
  }
  listeners.forEach((fn) => fn('granted'));
}

export function denyConsent(): void {
  const wasGranted = readConsent() === 'granted';
  store('denied');
  if (wasGranted) {
    gtag('consent', 'update', { analytics_storage: 'denied' });
    try {
      window.clarity?.('consentv2', { analytics_Storage: 'denied', ad_Storage: 'denied' });
    } catch {
      /* ignore */
    }
    clearAnalyticsCookies();
  }
  listeners.forEach((fn) => fn('denied'));
}

/* ------------------------------------------------------------------ */
/* <head> bootstrap                                                    */
/* ------------------------------------------------------------------ */

/**
 * Runs before first paint. Establishes the dataLayer and default-denied
 * consent, and — only when analytics is configured, the host is allowed and a
 * stored choice says "granted" — loads GTM. Kept small and dependency-free.
 */
export function consentBootstrapScript(config: AnalyticsConfig = analyticsConfig): string {
  const src = gtmScriptUrl(config);
  return `
(function () {
  window.dataLayer = window.dataLayer || [];
  function gtag(){ window.dataLayer.push(arguments); }
  gtag('consent', 'default', {
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    wait_for_update: 500
  });
  gtag('set', 'ads_data_redaction', true);
  var enabled = ${JSON.stringify(config.enabled)};
  var hosts = ${JSON.stringify(config.hosts)};
  if (!enabled || hosts.indexOf(location.hostname.toLowerCase()) === -1) return;
  try {
    var raw = localStorage.getItem(${JSON.stringify(CONSENT_KEY)});
    var v = raw ? JSON.parse(raw) : null;
    var fresh = v && typeof v.ts === 'number' && (Date.now() - v.ts) < ${CONSENT_TTL_DAYS * DAY};
    if (!(fresh && v.analytics === 'granted')) return;
  } catch (e) { return; }
  gtag('consent', 'update', { analytics_storage: 'granted' });
  window.__selkiesGtmLoaded = true;
  window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  var s = document.createElement('script');
  s.async = true;
  s.src = ${JSON.stringify(src)};
  document.head.appendChild(s);
})();
`.trim();
}
