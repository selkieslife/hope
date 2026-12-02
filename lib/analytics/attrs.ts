/**
 * Declarative tracking hooks.
 *
 * Components never call the tracker. They describe what an element means with
 * data attributes, and one delegated listener (components/analytics) turns a
 * deliberate activation or a qualified exposure into an event. That keeps the
 * hooks semantic and stable — independent of button wording, CSS classes or
 * DOM depth — and lets server components be instrumented without becoming
 * client components.
 *
 *   data-track="contact_click"            event fired on click / auxclick
 *   data-impression="product_impression"  event fired on qualified exposure
 *   data-track-<param>="value"            parameters, kebab-cased
 *
 * Pure and dependency-free so it can run on the server and in tests.
 */

import {
  isEventName,
  PARAM_KEYS,
  type EventName,
  type EventParams,
  type ParamKey,
} from './schema';

export const ATTR_CLICK = 'data-track';
export const ATTR_EXPOSURE = 'data-impression';
const PREFIX = 'data-track-';

type ClickEvent =
  | 'country_select'
  | 'category_select'
  | 'menu_filter_select'
  | 'product_open'
  | 'contact_click'
  | 'directions_click'
  | 'partner_click'
  | 'social_click';

type ExposureEvent = 'product_impression' | 'section_view';

export type DataAttrs = Record<string, string>;

function paramAttrs(params: Record<string, unknown>): DataAttrs {
  const out: DataAttrs = {};
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    out[PREFIX + key.replace(/_/g, '-')] = String(value);
  }
  return out;
}

/** Attributes for an element whose activation is an event. */
export function trackClick<E extends ClickEvent>(event: E, params: EventParams<E>): DataAttrs {
  return { [ATTR_CLICK]: event, ...paramAttrs(params) };
}

/** Attributes for an element whose qualified exposure is an event. */
export function trackExposure<E extends ExposureEvent>(event: E, params: EventParams<E>): DataAttrs {
  return { [ATTR_EXPOSURE]: event, ...paramAttrs(params) };
}

/**
 * A product card that is both seen (impression) and opened (click). The two
 * events share product context; each keeps only the parameters it allows.
 */
export function trackProductCard(
  params: EventParams<'product_impression'> & { interaction_type?: 'detail_page' | 'expand' },
  opts: { clickable?: boolean } = {},
): DataAttrs {
  const attrs: DataAttrs = { [ATTR_EXPOSURE]: 'product_impression', ...paramAttrs(params) };
  if (opts.clickable !== false && params.interaction_type) attrs[ATTR_CLICK] = 'product_open';
  return attrs;
}

/* ------------------------------------------------------------------ */
/* Reading back (browser)                                              */
/* ------------------------------------------------------------------ */

const KEY_BY_ATTR = new Map<string, ParamKey>(
  PARAM_KEYS.map((k) => [PREFIX + k.replace(/_/g, '-'), k]),
);

/** Raw parameters declared on an element. Unknown attributes are ignored. */
export function readParams(el: Element): Record<string, string> {
  const out: Record<string, string> = {};
  for (const attr of Array.from(el.attributes)) {
    const key = KEY_BY_ATTR.get(attr.name);
    if (key) out[key] = attr.value;
  }
  return out;
}

export function readEventName(el: Element, attr: typeof ATTR_CLICK | typeof ATTR_EXPOSURE): EventName | null {
  const name = el.getAttribute(attr);
  return isEventName(name) ? name : null;
}

/**
 * Identity for exposure dedupe. A section's identity is its section_id even
 * when it also carries the page's product_id as context — otherwise the
 * story, the kitchen layer and the visit tease on one product page would all
 * share one key and only the first would ever count.
 */
export function exposureKey(el: Element): string | null {
  const name = readEventName(el, ATTR_EXPOSURE);
  if (!name) return null;
  const p = readParams(el);
  const id = name === 'section_view' ? p.section_id : p.product_id;
  if (!id) return null;
  return `${name}|${id}|${p.list_id ?? ''}`;
}
