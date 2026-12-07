/**
 * Selkie's measurement contract — the single source of truth.
 *
 * Every event the website can emit is defined here: its name, its layer
 * (exposure / engagement / intent / diagnostic), which parameters it may
 * carry, which are required, and the controlled values those parameters may
 * take. The dispatcher refuses anything this file does not describe, so a
 * typo in a component cannot quietly create a new event or dimension in GA4.
 *
 * Documentation for each event (trigger rule, dedupe rule, what it does NOT
 * mean) lives in docs/analytics/README.md and must be updated with this file.
 *
 * Conventions
 * - Event names and controlled values: lower_snake_case.
 * - product_id is the product's permanent slug (lib/types.ts: "never
 *   changes"), the same key as Supabase products.slug. It keeps its hyphens
 *   because it is an identifier, not a label.
 * - Country values are the content slugs with hyphens turned to underscores
 *   (south-korea -> south_korea). product_country is where the DISH comes
 *   from, never where the visitor is.
 * - Inapplicable parameters are omitted, never filled with a default.
 */

export const SCHEMA_VERSION = '1';

/* ------------------------------------------------------------------ */
/* Controlled vocabularies                                             */
/* ------------------------------------------------------------------ */

export const PAGE_TYPES = [
  'home',
  'menu',
  'product',
  'country',
  'visit',
  'custom_cakes',
  'gifting',
  'event_supply',
  // Added 7 Dec 2026 with the SEO build-out: private gatherings (the owner
  // confirmed Selkie's will host them), the office snack-box page, and the
  // dog-friendly page.
  'parties',
  'office_snack_boxes',
  'pet_friendly',
  'qr_hop',
  'other',
] as const;

export const AUDIENCE_CONTEXTS = ['retail', 'commercial'] as const;

/** Which front door the browser is in (lib/mode.ts). Not a person identifier. */
export const SITE_MODES = ['outside', 'cafe'] as const;

export const SOURCE_SECTIONS = [
  'sticky_bar',
  'footer',
  'home_postcard_deck',
  'home_country_explorer',
  'visit_block',
  'visit_hero',
  'visit_delivery',
  'menu_view_toggle',
  'menu_taste_filter',
  'menu_jump_links',
  'menu_by_country',
  'menu_by_craving',
  'menu_other',
  'country_products',
  'product_pairings',
  'cakes_hero',
  'cakes_footer',
  'cakes_portfolio',
  'cakes_flavours',
  'cakes_details',
  'gifting_corporate_hero',
  'gifting_corporate_footer',
  'gifting_corporate_range',
  'event_supply_hero',
  'event_supply_footer',
  'event_supply_range',
  'parties_hero',
  'parties_footer',
  'snack_boxes_hero',
  'snack_boxes_footer',
  'pet_friendly_hero',
] as const;

/** Product collections that render product cards. */
export const LIST_IDS = [
  'home_postcard_deck',
  'home_country_explorer',
  'menu_by_country',
  'menu_by_craving',
  'menu_other',
  'country_products',
  'product_pairings',
  'gifting_corporate_range',
  'event_supply_range',
] as const;

/** Sections measured by section_view. Kept deliberately short. */
export const SECTION_IDS = [
  'country_explorer',
  'cafe_visit',
  'home_services',
  'product_story',
  'kitchen_story',
  'visit_tease',
  // Added 7 Dec 2026: the factual block on each dish page, and the
  // anonymised client-proof block the corporate buyer scrolls for.
  'dish_good_to_know',
  'corporate_proof',
] as const;

export const CONTACT_METHODS = ['whatsapp', 'phone'] as const;

/**
 * event_supply is the weddings & events supply page (DEC W-08: supply only).
 *
 * private_booking was unused while Selkie's hosted nothing on site. The owner
 * confirmed private gatherings on 7 Dec 2026, so /parties/ now emits it.
 */
export const INQUIRY_TYPES = [
  'custom_cake',
  'gifting',
  'event_supply',
  'private_booking',
  'general',
] as const;

export const PARTNER_PLATFORMS = ['swiggy', 'zomato'] as const;
export const SOCIAL_PLATFORMS = ['instagram'] as const;
export const PLATFORMS = [...PARTNER_PLATFORMS, ...SOCIAL_PLATFORMS] as const;

export const ACTION_TYPES = ['order_delivery'] as const;

export const INTERACTION_TYPES = ['detail_page', 'expand'] as const;

export const FILTER_TYPES = ['menu_view', 'taste_profile'] as const;
export const FILTER_VALUES = ['country', 'craving', 'all', 'light', 'rich', 'fruity'] as const;

/** product.category (POS-owned) lower-cased, plus the menu's own sections. */
export const CATEGORIES = [
  'desserts',
  'breads',
  'savouries',
  'coffee',
  'gelato',
  'other_drinks',
] as const;

/**
 * Every CTA that emits an intent event. A cta_id identifies the placement,
 * never the wording, so copy can change without breaking reports.
 */
export const CTA_IDS = [
  // site chrome
  'sticky_whatsapp',
  'footer_phone',
  'footer_whatsapp',
  'footer_instagram',
  'footer_swiggy',
  'footer_zomato',
  // shared visit block (home + /visit; page_type tells them apart)
  'visit_block_directions',
  'visit_block_phone',
  'visit_block_whatsapp',
  // /visit
  'visit_hero_directions',
  'visit_hero_phone',
  'visit_delivery_swiggy',
  'visit_delivery_zomato',
  // enquiry blocks
  'cakes_hero_whatsapp',
  'cakes_hero_phone',
  'cakes_footer_whatsapp',
  'cakes_footer_phone',
  // /cakes/: one id per kind of cake enquiry; which cake or flavour rides in
  // cake_id / flavour_id (stable anchors, never names)
  'cakes_design_whatsapp',
  'cakes_flavour_whatsapp',
  'cakes_events_whatsapp',
  'cakes_details_phone',
  'sticky_cakes_whatsapp',
  'gifting_corporate_hero_whatsapp',
  'gifting_corporate_hero_phone',
  'gifting_corporate_footer_whatsapp',
  'gifting_corporate_footer_phone',
  'event_supply_hero_whatsapp',
  'event_supply_hero_phone',
  'event_supply_footer_whatsapp',
  'event_supply_footer_phone',
  // /parties/ -- private gatherings, kitty parties, workshops
  'parties_hero_whatsapp',
  'parties_hero_phone',
  'parties_footer_whatsapp',
  'parties_footer_phone',
  // /gifting/office-snack-boxes/
  'snack_boxes_hero_whatsapp',
  'snack_boxes_hero_phone',
  'snack_boxes_footer_whatsapp',
  'snack_boxes_footer_phone',
  // /pet-friendly/
  'pet_friendly_hero_directions',
  'pet_friendly_hero_phone',
] as const;

export type PageType = (typeof PAGE_TYPES)[number];
export type AudienceContext = (typeof AUDIENCE_CONTEXTS)[number];
export type SiteMode = (typeof SITE_MODES)[number];
export type SourceSection = (typeof SOURCE_SECTIONS)[number];
export type ListId = (typeof LIST_IDS)[number];
export type SectionId = (typeof SECTION_IDS)[number];
export type ContactMethod = (typeof CONTACT_METHODS)[number];
export type InquiryType = (typeof INQUIRY_TYPES)[number];
export type Platform = (typeof PLATFORMS)[number];
export type ActionType = (typeof ACTION_TYPES)[number];
export type InteractionType = (typeof INTERACTION_TYPES)[number];
export type FilterType = (typeof FILTER_TYPES)[number];
export type FilterValue = (typeof FILTER_VALUES)[number];
export type Category = (typeof CATEGORIES)[number];
export type CtaId = (typeof CTA_IDS)[number];

/* ------------------------------------------------------------------ */
/* Parameter registry                                                  */
/* ------------------------------------------------------------------ */

type ParamRule =
  | { kind: 'enum'; values: readonly string[] }
  | { kind: 'pattern'; re: RegExp; max: number }
  | { kind: 'int'; min: number; max: number }
  | { kind: 'text'; max: number }
  | { kind: 'url' };

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SNAKE = /^[a-z0-9]+(?:_[a-z0-9]+)*$/;

/** Every parameter the site may send, and what a valid value looks like. */
export const PARAMS = {
  // shared page context (added by the dispatcher, never by components)
  page_type: { kind: 'enum', values: PAGE_TYPES },
  audience_context: { kind: 'enum', values: AUDIENCE_CONTEXTS },
  site_mode: { kind: 'enum', values: SITE_MODES },
  schema_version: { kind: 'enum', values: [SCHEMA_VERSION] },

  // page_location: on every event (sanitised in lib/analytics/url.ts);
  // page_referrer and page_title: page_view only
  page_location: { kind: 'url' },
  page_referrer: { kind: 'url' },
  page_title: { kind: 'text', max: 100 },

  // placement
  source_section: { kind: 'enum', values: SOURCE_SECTIONS },
  cta_id: { kind: 'enum', values: CTA_IDS },
  section_id: { kind: 'enum', values: SECTION_IDS },

  // product context
  product_id: { kind: 'pattern', re: SLUG, max: 64 },
  // A published cake's permanent anchor on /cakes/ (survives title changes).
  cake_id: { kind: 'pattern', re: SLUG, max: 64 },
  // A cake flavour's permanent slug on /cakes/.
  flavour_id: { kind: 'pattern', re: SLUG, max: 64 },
  product_name: { kind: 'text', max: 80 },
  product_country: { kind: 'pattern', re: SNAKE, max: 40 },
  category: { kind: 'enum', values: CATEGORIES },
  list_id: { kind: 'enum', values: LIST_IDS },
  list_position: { kind: 'int', min: 1, max: 200 },
  interaction_type: { kind: 'enum', values: INTERACTION_TYPES },

  // discovery controls
  selected_country: { kind: 'pattern', re: SNAKE, max: 40 },
  previous_country: { kind: 'pattern', re: SNAKE, max: 40 },
  filter_type: { kind: 'enum', values: FILTER_TYPES },
  filter_value: { kind: 'enum', values: FILTER_VALUES },

  // intent
  contact_method: { kind: 'enum', values: CONTACT_METHODS },
  inquiry_type: { kind: 'enum', values: INQUIRY_TYPES },
  platform: { kind: 'enum', values: PLATFORMS },
  action_type: { kind: 'enum', values: ACTION_TYPES },

  // GA4 reserved: staff/test handling (see lib/analytics/flags.ts)
  traffic_type: { kind: 'enum', values: ['internal'] },
  debug_mode: { kind: 'enum', values: ['true'] },
} as const satisfies Record<string, ParamRule>;

export type ParamKey = keyof typeof PARAMS;
export const PARAM_KEYS = Object.keys(PARAMS) as ParamKey[];

/* ------------------------------------------------------------------ */
/* Event registry                                                      */
/* ------------------------------------------------------------------ */

export type Layer = 'page' | 'exposure' | 'engagement' | 'intent' | 'diagnostic';

interface EventSpec {
  layer: Layer;
  required: readonly ParamKey[];
  optional: readonly ParamKey[];
  /** Proposed GA4 key event (INTENT). Discovery events never are. */
  keyEvent: boolean;
  /** How the event is triggered on the page. */
  trigger: 'route' | 'click' | 'visibility';
}

const PRODUCT_CONTEXT = ['product_name', 'product_country', 'category'] as const;

export const EVENTS = {
  page_view: {
    layer: 'page',
    trigger: 'route',
    required: ['page_location'],
    optional: ['page_referrer', 'page_title'],
    keyEvent: false,
  },
  country_select: {
    layer: 'engagement',
    trigger: 'click',
    required: ['selected_country', 'source_section'],
    optional: ['previous_country'],
    keyEvent: false,
  },
  category_select: {
    layer: 'engagement',
    trigger: 'click',
    required: ['category', 'source_section'],
    optional: [],
    keyEvent: false,
  },
  menu_filter_select: {
    layer: 'engagement',
    trigger: 'click',
    required: ['filter_type', 'filter_value', 'source_section'],
    optional: [],
    keyEvent: false,
  },
  product_impression: {
    layer: 'exposure',
    trigger: 'visibility',
    required: ['product_id', 'list_id', 'list_position', 'source_section'],
    optional: [...PRODUCT_CONTEXT],
    keyEvent: false,
  },
  product_open: {
    layer: 'engagement',
    trigger: 'click',
    required: ['product_id', 'interaction_type', 'source_section'],
    optional: [...PRODUCT_CONTEXT, 'list_id', 'list_position'],
    keyEvent: false,
  },
  section_view: {
    layer: 'exposure',
    trigger: 'visibility',
    required: ['section_id'],
    optional: ['product_id', 'product_country'],
    keyEvent: false,
  },
  contact_click: {
    layer: 'intent',
    trigger: 'click',
    required: ['contact_method', 'inquiry_type', 'cta_id', 'source_section'],
    optional: ['product_id', 'cake_id', 'flavour_id'],
    keyEvent: true,
  },
  directions_click: {
    layer: 'intent',
    trigger: 'click',
    required: ['cta_id', 'source_section'],
    optional: [],
    keyEvent: true,
  },
  partner_click: {
    layer: 'intent',
    trigger: 'click',
    required: ['platform', 'action_type', 'cta_id', 'source_section'],
    optional: ['product_id'],
    keyEvent: true,
  },
  social_click: {
    layer: 'diagnostic',
    trigger: 'click',
    required: ['platform', 'cta_id', 'source_section'],
    optional: [],
    keyEvent: false,
  },
} as const satisfies Record<string, EventSpec>;

export type EventName = keyof typeof EVENTS;
export const EVENT_NAMES = Object.keys(EVENTS) as EventName[];

/** Added to every event by the dispatcher. */
export const CONTEXT_KEYS = ['page_location', 'page_type', 'audience_context', 'site_mode', 'schema_version'] as const;
export const FLAG_KEYS = ['traffic_type', 'debug_mode'] as const;

/* ------------------------------------------------------------------ */
/* Typed payloads for components                                       */
/* ------------------------------------------------------------------ */

type ParamValue<K extends ParamKey> = (typeof PARAMS)[K] extends { kind: 'enum'; values: readonly (infer V)[] }
  ? V
  : (typeof PARAMS)[K] extends { kind: 'int' }
    ? number
    : string;

type Req<E extends EventName> = (typeof EVENTS)[E]['required'][number];
type Opt<E extends EventName> = (typeof EVENTS)[E]['optional'][number];

/** The parameters a component supplies for event E (context is added later). */
export type EventParams<E extends EventName> = { [K in Req<E>]: ParamValue<K> } & {
  [K in Opt<E>]?: ParamValue<K>;
};

/* ------------------------------------------------------------------ */
/* Validation                                                          */
/* ------------------------------------------------------------------ */

export function isEventName(name: unknown): name is EventName {
  return typeof name === 'string' && Object.prototype.hasOwnProperty.call(EVENTS, name);
}

/** Returns the value if valid for the param, otherwise undefined. */
export function cleanParam(key: ParamKey, value: unknown): string | number | undefined {
  const rule = PARAMS[key] as ParamRule;
  if (value === undefined || value === null || value === '') return undefined;
  switch (rule.kind) {
    case 'enum': {
      const v = String(value);
      return rule.values.includes(v) ? v : undefined;
    }
    case 'pattern': {
      const v = String(value);
      return v.length <= rule.max && rule.re.test(v) ? v : undefined;
    }
    case 'int': {
      const n = typeof value === 'number' ? value : Number(value);
      return Number.isInteger(n) && n >= rule.min && n <= rule.max ? n : undefined;
    }
    case 'text': {
      const v = String(value).replace(/\s+/g, ' ').trim();
      if (!v) return undefined;
      return v.length > rule.max ? v.slice(0, rule.max) : v;
    }
    case 'url': {
      // URLs are only ever produced by lib/analytics/url.ts; this is a
      // last-line length guard (GA4 truncates page_location at 1000).
      const v = String(value);
      return /^https?:\/\//.test(v) && v.length <= 1000 ? v : undefined;
    }
  }
}

export interface ValidationResult {
  ok: boolean;
  params: Partial<Record<ParamKey, string | number>>;
  problems: string[];
}

/**
 * Keep only parameters the event allows, each validated. An event missing a
 * required parameter is rejected whole: a contact_click with no inquiry_type
 * is worse than no event, because it would be counted as something.
 */
export function validateEvent(name: EventName, raw: Record<string, unknown>): ValidationResult {
  const spec = EVENTS[name] as EventSpec;
  const allowed = new Set<ParamKey>([...spec.required, ...spec.optional]);
  const params: Partial<Record<ParamKey, string | number>> = {};
  const problems: string[] = [];

  for (const [key, value] of Object.entries(raw)) {
    if (value === undefined) continue;
    if (!allowed.has(key as ParamKey)) {
      problems.push(`${name}: parameter "${key}" is not allowed`);
      continue;
    }
    const clean = cleanParam(key as ParamKey, value);
    if (clean === undefined) {
      problems.push(`${name}: invalid value for "${key}"`);
      continue;
    }
    params[key as ParamKey] = clean;
  }

  for (const key of spec.required) {
    if (params[key] === undefined) problems.push(`${name}: missing required "${key}"`);
  }

  const ok = spec.required.every((k) => params[k] !== undefined);
  return { ok, params, problems };
}

/* ------------------------------------------------------------------ */
/* Small helpers shared by components                                  */
/* ------------------------------------------------------------------ */

/** south-korea -> south_korea */
export function countryValue(slug: string | undefined): string | undefined {
  if (!slug) return undefined;
  return slug.replace(/-/g, '_');
}

/** 'Desserts' -> 'desserts'; unknown categories are dropped, not invented. */
export function categoryValue(category: string | undefined): Category | undefined {
  if (!category) return undefined;
  const v = category.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  return (CATEGORIES as readonly string[]).includes(v) ? (v as Category) : undefined;
}
