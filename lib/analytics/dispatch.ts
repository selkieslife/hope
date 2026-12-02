/**
 * The only code that writes website events to the dataLayer.
 *
 * Guarantees, in order:
 *  1. Analytics is configured and this host is allowed — otherwise nothing.
 *  2. Analytics consent is granted — otherwise the event is dropped, not
 *     queued (no pre-consent replay).
 *  3. The event and every parameter pass the contract in schema.ts —
 *     otherwise the event is dropped (or the bad parameter removed).
 *  4. Every push carries the FULL parameter key set, with absent keys set to
 *     undefined. GTM's data model merges pushes, so without this a
 *     product_id from one event would still be readable during the next.
 *  5. Nothing here can throw into the page.
 */

import { analyticsConfig, hostAllowed, type AnalyticsConfig } from './config';
import { readConsent } from './consent';
import { readFlags } from './flags';
import { takeArrival } from './attribution';
import { audienceFor, pageTypeFor, siteModeNow } from './page';
import {
  PARAM_KEYS,
  SCHEMA_VERSION,
  validateEvent,
  type EventName,
  type ParamKey,
} from './schema';
import { hasAttribution, sanitizeLocation, sanitizeReferrer } from './url';

export type Payload = Record<string, unknown> & { event: EventName };

export interface DispatchDeps {
  config: AnalyticsConfig;
  consent: () => string;
  push: (p: Payload) => void;
  warn: (msg: string) => void;
}

const defaultDeps: DispatchDeps = {
  config: analyticsConfig,
  consent: readConsent,
  push: (p) => {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(p);
  },
  warn: (msg) => {
    if (process.env.NODE_ENV !== 'production') console.warn(`[analytics] ${msg}`);
  },
};

let deps: DispatchDeps = defaultDeps;

/** Tests swap the environment; the app never calls this. */
export function __setDispatchDeps(next: Partial<DispatchDeps> | null): void {
  deps = next ? { ...defaultDeps, ...next } : defaultDeps;
}

/** A snapshot of what was last sent, for the reset logic and for tests. */
export function emptyPayload(): Record<ParamKey, undefined> {
  const out = {} as Record<ParamKey, undefined>;
  for (const k of PARAM_KEYS) out[k] = undefined;
  return out;
}

export function canSend(): boolean {
  try {
    if (!deps.config.enabled) return false;
    if (!hostAllowed(deps.config, window.location.hostname)) return false;
    return deps.consent() === 'granted';
  } catch {
    return false;
  }
}

/** Build (but do not push) an event. Exported for tests. */
export function buildPayload(
  name: EventName,
  params: Record<string, unknown>,
  ctx: { pathname: string; location?: string | null },
): Payload | null {
  const { ok, params: clean, problems } = validateEvent(name, params);
  problems.forEach((p) => deps.warn(p));
  if (!ok) return null;

  const pageType = pageTypeFor(ctx.pathname);
  const flags = readFlags();
  return {
    ...emptyPayload(),
    // Every event carries the sanitised current URL. Without it GA4 falls
    // back to the Google tag's stored location, which is stale after a
    // client-side navigation and not sanitised by this code.
    page_location: ctx.location ?? undefined,
    ...clean,
    page_type: pageType,
    audience_context: audienceFor(pageType),
    site_mode: siteModeNow(),
    schema_version: SCHEMA_VERSION,
    traffic_type: flags.internal ? 'internal' : undefined,
    debug_mode: flags.debug ? 'true' : undefined,
    event: name,
  };
}

export function track(name: EventName, params: Record<string, unknown>): boolean {
  try {
    if (!canSend()) return false;
    const payload = buildPayload(name, params, {
      pathname: window.location.pathname,
      location: sanitizeLocation(window.location.href),
    });
    if (!payload) return false;
    deps.push(payload);
    return true;
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------------ */
/* Page views                                                          */
/* ------------------------------------------------------------------ */

/** The sanitised URL of the previous page view, for SPA page_referrer. */
let lastLocation: string | null = null;

export function __resetPageState(): void {
  lastLocation = null;
}

/**
 * Send a page_view for the current URL. Called by the page-view owner
 * (components/analytics/AnalyticsRoot.tsx) on real route changes, and once
 * when consent is granted on an already-open page.
 */
export function sendPageView(): boolean {
  try {
    if (!canSend()) return false;
    const { href, search, origin, pathname } = window.location;

    // Apply the arrival record once, to the first page_view actually sent.
    const arrival = takeArrival();
    const extra = arrival && !hasAttribution(search) ? arrival.params : [];
    const location = sanitizeLocation(href, extra);
    if (!location) return false;

    let referrer: string | null;
    if (lastLocation) referrer = lastLocation;
    else if (arrival?.referrer) referrer = arrival.referrer;
    else referrer = sanitizeReferrer(document.referrer, origin);

    const payload = buildPayload(
      'page_view',
      {
        page_location: location,
        page_referrer: referrer ?? undefined,
        page_title: document.title,
      },
      { pathname },
    );
    if (!payload) return false;
    deps.push(payload);
    lastLocation = location;
    return true;
  } catch {
    return false;
  }
}
