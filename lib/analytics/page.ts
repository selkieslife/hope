/**
 * Page context, derived from the real routes in app/.
 */

import type { AudienceContext, PageType, SiteMode } from './schema';

/** The printed-QR redirect hops. They are not page views. */
export function isHopRoute(pathname: string): boolean {
  return /^\/(t|q)\/[^/]+\/?$/.test(pathname) || /^\/m\/?$/.test(pathname);
}

export function pageTypeFor(pathname: string): PageType {
  const p = pathname.endsWith('/') ? pathname : `${pathname}/`;
  if (p === '/') return 'home';
  if (p === '/menu/') return 'menu';
  if (/^\/menu\/[^/]+\/$/.test(p)) return 'product';
  if (/^\/world\/[^/]+\/$/.test(p)) return 'country';
  if (p === '/visit/') return 'visit';
  if (p === '/cakes/') return 'custom_cakes';
  if (p === '/gifting/corporate/') return 'gifting';
  if (p === '/gifting/events/') return 'event_supply';
  if (p === '/gifting/office-snack-boxes/') return 'office_snack_boxes';
  if (p === '/parties/') return 'parties';
  if (p === '/pet-friendly/') return 'pet_friendly';
  if (isHopRoute(pathname)) return 'qr_hop';
  return 'other';
}

/**
 * Retail pages serve guests; commercial pages serve buyers and planners.
 * Pages that are neither (QR hops, 404) carry no audience_context.
 */
export function audienceFor(pageType: PageType): AudienceContext | undefined {
  if (
    pageType === 'gifting' ||
    pageType === 'event_supply' ||
    pageType === 'office_snack_boxes'
  ) {
    return 'commercial';
  }
  if (pageType === 'qr_hop' || pageType === 'other') return undefined;
  return 'retail';
}

export function siteModeNow(): SiteMode {
  try {
    return document.documentElement.getAttribute('data-mode') === 'cafe' ? 'cafe' : 'outside';
  } catch {
    return 'outside';
  }
}
