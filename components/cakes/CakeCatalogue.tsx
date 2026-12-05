'use client';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { catalogueRequest, cleanCatalogue, type CakeCatalogue } from '@/lib/cakes';

/**
 * Holds the cake catalogue for /cakes/.
 *
 * Starts with the copy baked in at build (so the HTML is complete without
 * JavaScript), then asks the warehouse once for the published catalogue. A
 * newer revision replaces it; a failed or malformed answer changes nothing.
 *
 * `?cake_preview=<token>` shows the private staging catalogue instead, with a
 * banner, so editors can check a draft layout on the real page. Staging is
 * never fetched without the token, and the token is read-only.
 */

type State = { catalogue: CakeCatalogue; preview: boolean; refreshed: boolean };

const Ctx = createContext<State | null>(null);

export function useCakes(): State {
  const v = useContext(Ctx);
  if (!v) throw new Error('useCakes outside CakeCatalogueProvider');
  return v;
}

function previewToken(): string | null {
  try {
    const t = new URLSearchParams(window.location.search).get('cake_preview');
    return t && /^[0-9a-f]{20,80}$/.test(t) ? t : null;
  } catch {
    return null;
  }
}

export function CakeCatalogueProvider({ initial, children }: { initial: CakeCatalogue; children: ReactNode }) {
  const [state, setState] = useState<State>({ catalogue: initial, preview: false, refreshed: false });
  const asked = useRef(false);

  useEffect(() => {
    if (asked.current) return;
    asked.current = true;
    const token = previewToken();
    const [url, init] = catalogueRequest(token ? 'staging' : 'production', token ?? undefined);
    const ctl = new AbortController();
    const timer = window.setTimeout(() => ctl.abort(), 8000);
    fetch(url, { ...init, signal: ctl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((raw) => {
        const next = cleanCatalogue(raw);
        if (!next) return;
        if (token || next.revision !== initial.revision) {
          setState({ catalogue: next, preview: Boolean(token), refreshed: true });
        }
      })
      .catch(() => {
        /* keep the last known good catalogue */
      })
      .finally(() => window.clearTimeout(timer));
    return () => ctl.abort();
  }, [initial.revision]);

  // Deep links to a cake or flavour that arrived with the live catalogue.
  useEffect(() => {
    if (!state.refreshed) return;
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!/^(cake|flavour)-[a-z0-9-]+$/.test(id)) return;
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ block: 'start' });
      el.querySelector<HTMLElement>('h3')?.focus({ preventScroll: true });
    }
  }, [state.refreshed]);

  return (
    <Ctx.Provider value={state}>
      <div data-cake-catalogue={state.catalogue.env} data-cake-revision={state.catalogue.revision}>
        {state.preview ? (
          <p className="cake-preview-banner" role="status">
            Staging preview of the cake catalogue. Not public, and not what visitors see.
          </p>
        ) : null}
        {children}
      </div>
    </Ctx.Provider>
  );
}
