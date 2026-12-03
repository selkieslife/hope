/**
 * Arrival attribution that must survive one hop.
 *
 * Two real cases lose GA4's campaign data without this:
 *
 *  1. Printed QR codes resolve through /t, /q and /m, which then replace the
 *     URL client-side. The hop is not a page view, so whatever identified the
 *     scan must ride along to the destination's page_view.
 *  2. A visitor lands with UTMs (Instagram bio, GBP), browses, and accepts
 *     analytics two pages later. Their first sent page_view no longer has the
 *     UTMs in the address bar, and GA4 would call the session "direct".
 *
 * So the arrival's allowlisted campaign parameters (never anything else) and
 * the external referrer's origin are kept in sessionStorage — this tab only,
 * cleared when it closes, nothing about the person — and applied once to the
 * next page_view that is actually sent, if that page has no campaign
 * parameters of its own. Pre-consent clicks and impressions are not kept.
 */

import { attributionParams } from './url';

export const PENDING_KEY = 'selkies.analytics.arrival';
/** Matches GA4's default session timeout. */
export const PENDING_TTL_MS = 30 * 60 * 1000;

export interface Arrival {
  params: [string, string][];
  /** External referrer origin, if any. */
  referrer: string | null;
  ts: number;
}

export type QrPlacement = 'table' | 'tag' | 'menu';

/**
 * Default campaign for each in-store code, per docs/analytics/utm.md. Used
 * only when the printed URL carries no UTMs of its own, so codes already in
 * print are attributed without a reprint.
 */
export function qrDefaults(placement: QrPlacement, ref?: string): [string, string][] {
  const content = { table: 'table_tent', tag: 'name_tag', menu: 'menu_card' }[placement];
  const out: [string, string][] = [
    ['utm_source', 'cafe'],
    ['utm_medium', 'qr'],
    ['utm_campaign', 'in_store_menu'],
    ['utm_content', content],
  ];
  if (ref && /^[a-z0-9-]{1,64}$/.test(ref)) {
    out.push(['utm_term', placement === 'table' ? `table_${ref}` : ref]);
  }
  return out;
}

function read(): Arrival | null {
  try {
    const raw = window.sessionStorage.getItem(PENDING_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Arrival;
    if (!Array.isArray(v.params) || typeof v.ts !== 'number') return null;
    if (Date.now() - v.ts > PENDING_TTL_MS) return null;
    return v;
  } catch {
    return null;
  }
}

function write(v: Arrival): void {
  try {
    window.sessionStorage.setItem(PENDING_KEY, JSON.stringify(v));
  } catch {
    /* ignore */
  }
}

export function clearArrival(): void {
  try {
    window.sessionStorage.removeItem(PENDING_KEY);
  } catch {
    /* ignore */
  }
}

/** First load in a tab: remember how it arrived, if it says anything. */
export function captureLanding(search: string, referrerOrigin: string | null): void {
  if (read()) return;
  const params = attributionParams(search);
  if (!params.length && !referrerOrigin) return;
  write({ params, referrer: referrerOrigin, ts: Date.now() });
}

/** A QR hop: the scan is the arrival, and it replaces anything earlier. */
export function captureHop(search: string, placement: QrPlacement, ref?: string): void {
  const own = attributionParams(search);
  write({ params: own.length ? own : qrDefaults(placement, ref), referrer: null, ts: Date.now() });
}

/** Take the pending arrival (once). */
export function takeArrival(): Arrival | null {
  const v = read();
  clearArrival();
  return v;
}

export function peekArrival(): Arrival | null {
  return read();
}
