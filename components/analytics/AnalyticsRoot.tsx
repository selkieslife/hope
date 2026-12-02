'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { analyticsConfig, hostAllowed } from '@/lib/analytics/config';
import {
  denyConsent,
  grantConsent,
  onConsentChange,
  readConsent,
  type ConsentState,
} from '@/lib/analytics/consent';
import { applyFlagParams } from '@/lib/analytics/flags';
import { captureLanding } from '@/lib/analytics/attribution';
import { isHopRoute } from '@/lib/analytics/page';
import { sendPageView, track } from '@/lib/analytics/dispatch';
import { ATTR_CLICK, ATTR_EXPOSURE, readEventName, readParams } from '@/lib/analytics/attrs';
import { EVENTS, type EventName } from '@/lib/analytics/schema';
import { ExposureTracker, type ExposureEntry } from '@/lib/analytics/exposure';
import { sanitizeReferrer } from '@/lib/analytics/url';

/**
 * The analytics runtime. Mounted once, in the root layout.
 *
 * It owns, and is the only owner of:
 *  - page views (real route changes only; QR hops excluded),
 *  - click events (one delegated listener for every [data-track] element),
 *  - exposure events (one IntersectionObserver for every [data-impression]),
 *  - the consent choice UI.
 *
 * When analytics is not configured (no GTM id, preview deployment, other
 * host) it renders nothing and attaches nothing.
 */

/* Module state survives React strict-mode double effects and re-mounts. */
let lastPageKey: string | null = null;
let currentInstance = 0;
let pageViewSentFor = -1;
let tracker: ExposureTracker | null = null;

export const CONSENT_OPEN_EVENT = 'selkies:consent-open';

function allowedParams(name: EventName, raw: Record<string, string>): Record<string, string> {
  const spec = EVENTS[name];
  const allowed = new Set<string>([...spec.required, ...spec.optional]);
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) if (allowed.has(k)) out[k] = v;
  return out;
}

function exposureKey(el: Element): string | null {
  const name = readEventName(el, ATTR_EXPOSURE);
  if (!name) return null;
  const p = readParams(el);
  const id = p.product_id ?? p.section_id;
  if (!id) return null;
  return `${name}|${id}|${p.list_id ?? ''}`;
}

function enabledHere(): boolean {
  try {
    return analyticsConfig.enabled && hostAllowed(analyticsConfig, window.location.hostname);
  } catch {
    return false;
  }
}

function sendCurrentPageViewOnce(): void {
  if (pageViewSentFor === currentInstance) return;
  if (isHopRoute(window.location.pathname)) return;
  if (sendPageView()) pageViewSentFor = currentInstance;
}

/* ------------------------------------------------------------------ */
/* Page views                                                          */
/* ------------------------------------------------------------------ */

function PageViews() {
  const pathname = usePathname();
  const search = useSearchParams()?.toString() ?? '';

  useEffect(() => {
    const key = `${pathname}?${search}`;
    if (key === lastPageKey) return; // strict-mode re-run, same URL
    lastPageKey = key;
    currentInstance += 1;
    tracker?.newPageView();
    if (isHopRoute(pathname)) return;
    sendCurrentPageViewOnce();
  }, [pathname, search]);

  return null;
}

/* ------------------------------------------------------------------ */
/* Root                                                                */
/* ------------------------------------------------------------------ */

export function AnalyticsRoot() {
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (!enabledHere()) return;
    applyFlagParams(window.location.search);
    if (!isHopRoute(window.location.pathname)) {
      const ref = sanitizeReferrer(document.referrer, window.location.origin);
      const external = ref && !ref.startsWith(window.location.origin) ? ref : null;
      captureLanding(window.location.search, external);
    }
    setActive(true);
  }, []);

  if (!active) return null;
  return (
    <>
      <Runtime />
      <Suspense fallback={null}>
        <PageViews />
      </Suspense>
      <ConsentBar />
    </>
  );
}

function Runtime() {
  useEffect(() => {
    /* ---- clicks: one listener, capture phase, innermost tracked element */
    const onActivate = (e: MouseEvent) => {
      try {
        if (e.type === 'auxclick' && e.button !== 1) return;
        if (e.type === 'click' && e.button !== 0) return;
        const target = e.target as Element | null;
        const el = target?.closest?.(`[${ATTR_CLICK}]`);
        if (!el) return;
        const name = readEventName(el, ATTR_CLICK);
        if (!name) return;
        track(name, allowedParams(name, readParams(el)));
      } catch {
        /* never interfere with the click */
      }
    };
    document.addEventListener('click', onActivate, true);
    document.addEventListener('auxclick', onActivate, true);

    /* ---- exposure */
    if (typeof IntersectionObserver === 'undefined') {
      return () => {
        document.removeEventListener('click', onActivate, true);
        document.removeEventListener('auxclick', onActivate, true);
      };
    }

    const t = new ExposureTracker({
      setTimeout: (fn, ms) => window.setTimeout(fn, ms),
      clearTimeout: (id) => window.clearTimeout(id as number),
      isDocumentVisible: () => document.visibilityState === 'visible',
      viewportHeight: () => window.innerHeight,
      keyOf: exposureKey,
      emit: (el) => {
        const name = readEventName(el, ATTR_EXPOSURE);
        if (name) track(name, allowedParams(name, readParams(el)));
      },
    });
    tracker = t;

    const thresholds = Array.from({ length: 21 }, (_, i) => i / 20);
    const io = new IntersectionObserver(
      (entries) => t.onEntries(entries as unknown as ExposureEntry[]),
      { threshold: thresholds },
    );

    const scan = () => {
      const marked = new Set(document.querySelectorAll(`[${ATTR_EXPOSURE}]`));
      for (const el of t.tracked()) {
        if (!el.isConnected || !marked.has(el)) {
          io.unobserve(el);
          t.remove(el);
        }
      }
      const known = new Set(t.tracked());
      marked.forEach((el) => {
        if (known.has(el)) return;
        t.add(el);
        io.observe(el);
      });
    };

    let frame = 0;
    const schedule = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        scan();
      });
    };

    const mo = new MutationObserver((records) => {
      for (const r of records) {
        if (r.type === 'attributes' && r.target instanceof Element) t.refresh(r.target);
      }
      schedule();
    });
    mo.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: [
        ATTR_EXPOSURE,
        'data-track-product-id',
        'data-track-section-id',
        'data-track-list-id',
      ],
    });

    const onVis = () => t.onVisibilityChange();
    document.addEventListener('visibilitychange', onVis);
    scan();

    return () => {
      document.removeEventListener('click', onActivate, true);
      document.removeEventListener('auxclick', onActivate, true);
      document.removeEventListener('visibilitychange', onVis);
      if (frame) window.cancelAnimationFrame(frame);
      mo.disconnect();
      io.disconnect();
      t.dispose();
      if (tracker === t) tracker = null;
    };
  }, []);

  return null;
}

/* ------------------------------------------------------------------ */
/* Consent UI                                                          */
/* ------------------------------------------------------------------ */

function ConsentBar() {
  const [state, setState] = useState<ConsentState>('unset');
  const [open, setOpen] = useState(false);
  const firstButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const s = readConsent();
    setState(s);
    setOpen(s === 'unset');
    const off = onConsentChange((next) => {
      setState(next);
      if (next === 'granted') sendCurrentPageViewOnce();
    });
    const reopen = () => {
      setState(readConsent());
      setOpen(true);
      window.setTimeout(() => firstButton.current?.focus(), 0);
    };
    window.addEventListener(CONSENT_OPEN_EVENT, reopen);
    return () => {
      off();
      window.removeEventListener(CONSENT_OPEN_EVENT, reopen);
    };
  }, []);

  if (!open) return null;

  return (
    <div className="consent" role="region" aria-label="Analytics choice">
      <p>
        <strong>Can we count visits?</strong> We use Google Analytics and
        Microsoft Clarity to see which pages and dishes people look at, so we
        can make the site better. No ads, and we never record names, numbers
        or messages.
        {state !== 'unset' ? (
          <> Analytics is currently <strong>{state === 'granted' ? 'on' : 'off'}</strong>.</>
        ) : null}
      </p>
      <div className="consent__actions">
        <button
          ref={firstButton}
          type="button"
          className="btn btn--primary"
          onClick={() => {
            grantConsent();
            setOpen(false);
          }}
        >
          Allow analytics
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            denyConsent();
            setOpen(false);
          }}
        >
          No thanks
        </button>
      </div>
    </div>
  );
}
