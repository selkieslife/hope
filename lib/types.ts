/**
 * Selkie's shared content model.
 *
 * One model serves both front doors:
 *   - outside visitors (Google, Maps, Instagram bio, WhatsApp forwards)
 *   - in-cafe visitors (table / name-tag / menu QR)
 *
 * `Product` deliberately mirrors the Supabase `products` table, which is itself
 * synced one-way from the PetPooja menu export via Sheets. Anything PetPooja
 * owns is marked POS-OWNED below and must never be edited here -- fix it in
 * PetPooja and re-export. Everything else is website-owned enrichment.
 */

export type Slug = string;

/* ------------------------------------------------------------------ */
/* Products                                                            */
/* ------------------------------------------------------------------ */

/** Diet tag. Matches the PetPooja / FSSAI marks used on the menu. */
export type DietType = 'veg' | 'egg' | 'non-veg' | 'gluten-free';

/** Top-level craving, the first question of the "By craving" view. */
export type CravingKind = 'sweet' | 'savoury' | 'drink';

/** Second question of the "By craving" view. */
export type CravingProfile = 'light' | 'rich' | 'fruity';

/**
 * How reliably an item is on the counter.
 *
 * DEC W-10: phase 1 does NOT display these. No "available now" claim is made
 * anywhere on the site until there is a daily staff check-off to back it.
 * The field exists so the data is ready; `showAvailability` in site.ts is the
 * single switch that turns display on in phase 2.
 */
export type AvailabilityType = 'everyday' | 'weekends' | 'seasonal' | 'pre-order';

/** Where an item can be sold. Drives which pages may list it. */
export type Channel = 'outlet' | 'cakes' | 'gifting';

export interface Product {
  /* --- POS-OWNED: synced from PetPooja, do not edit by hand --- */
  /** Stable id from the POS export. */
  posId: string;
  /** Exact POS name. Shown nowhere; `name` is what guests read. */
  posName: string;
  category: string;
  diet: DietType[];

  /* --- WEBSITE-OWNED enrichment --- */
  /** URL-safe permanent address. Never changes, never encodes a country. */
  slug: Slug;
  /** Guest-facing name. */
  name: string;
  /** One line under the name on menu rows. Plain, appetising, no history. */
  blurb: string;
  /** Part of the signature range: eligible for a story and a name-tag QR. */
  signature: boolean;
  craving: CravingKind;
  profile: CravingProfile[];
  availability: AvailabilityType;
  channels: Channel[];
  /** Photo in /public/img/products. Empty string = not shot yet. */
  image: string;
  imageAlt: string;
  /** CSS object-position for the standard photo, e.g. '50% 35%'. Optional. */
  imagePosition?: string;
  /**
   * A separate photo for the home page postcard, only when one was supplied
   * on purpose. Replacing `image` never touches this; without it the
   * postcard uses `image`.
   */
  heroImage?: string;
  heroImageAlt?: string;
  heroImagePosition?: string;
  /** Can go into a corporate gift box. */
  giftBoxEligible: boolean;
  /**
   * The country a guest would say this is from, if any. Matches Supabase's
   * `origin_country` one-for-one: one product, one origin country, no
   * origin/inspired-by split (owner's call, 2 Dec 2026 -- "Pesto Sando ->
   * Italy, Coleslaw Sando -> Netherlands"). Undefined means the item is
   * "ours" and carries no passport.
   */
  originCountry?: Slug;
}

/* ------------------------------------------------------------------ */
/* Countries                                                           */
/* ------------------------------------------------------------------ */

/** A short cultural idea, tied to a country and (optionally) to products. */
export interface CultureNote {
  /** Short title, e.g. "Restrained sweetness". */
  title: string;
  /** Two or three sentences. Specific, never a postcard cliche. */
  body: string;
  /** Products this idea explains. */
  products: Slug[];
}

export interface Country {
  slug: Slug;
  /** Country name as a guest would say it. */
  name: string;
  /** Hook line used on country cards. One surprising, specific sentence. */
  hook: string;
  /** The item the hook is about -- card photo and name come from it. */
  hookProduct: Slug;
  /** Two or three sentences introducing the country's table. */
  intro: string;
  cultureNotes: CultureNote[];
  /** Illustration set used on the physical table and the page header. */
  illustration: string;
  sources: string[];
  approvedBy: string;
  approvedOn: string;
}

/* ------------------------------------------------------------------ */
/* Stories                                                             */
/* ------------------------------------------------------------------ */

/**
 * The layered reveal.
 *
 * Outside the cafe a visitor sees `hook` and `taste` only -- enough to want the thing and enough for Google to index,
 * but the reveal itself is held back as a reason to visit (DEC W-14).
 *
 * `fromOurKitchen` and `origin` are the in-cafe layers, reached by scanning a
 * name tag or a table.
 *
 * The design test: after putting the phone down, can a guest tell the person
 * opposite one interesting thing about the food and one thing about how
 * Selkie's makes or chooses it?
 */
export interface Story {
  /** Product slug this story belongs to. */
  product: Slug;

  /** 10-second layer: what it is, in one sentence. */
  hook: string;
  /** One line on how it tastes. */
  taste: string;
  /** How to eat it, when that genuinely changes the experience. */
  howToEat?: string;
  /** In-cafe layer: one specific thing about how Selkie's makes or picks it. */
  fromOurKitchen: string;
  /** In-cafe layer: where it comes from. Two or three paragraphs at most. */
  origin: string;

  /* --- fact-check gate: a story without these does not render --- */
  sources: string[];
  approvedBy: string;
  /** ISO date. Empty string = not approved, page shows a draft notice. */
  approvedOn: string;
}

/* ------------------------------------------------------------------ */
/* Pairings, tables, QR                                                */
/* ------------------------------------------------------------------ */

export interface Pairing {
  from: Slug;
  to: Slug;
  /** Short reason, shown to the guest. */
  reason: string;
}

/** A physical table in the outlet. Rotate `country` without reprinting. */
export interface Table {
  id: string;
  country: Slug;
  /** Which illustrated details are on this table, for the anchor on arrival. */
  details: string[];
}

export type QrPlacement = 'tag' | 'table' | 'menu' | 'screen';

/**
 * Every printed code resolves through here, so a target can change after
 * printing and every scan is attributable (DEC W-12).
 */
export interface QrCode {
  slug: Slug;
  placement: QrPlacement;
  /** Site-relative target. */
  target: string;
  /** Free-text note, e.g. "name tag, counter tray 2". */
  note?: string;
}

/* ------------------------------------------------------------------ */
/* Enquiries                                                           */
/* ------------------------------------------------------------------ */

export type EnquiryType = 'cake' | 'corporate' | 'events';

/**
 * Shape handed to the enquiry tracker. The site itself takes no payment and
 * shows no price (DEC W-09) -- every path ends in a quote conversation.
 */
export interface Enquiry {
  type: EnquiryType;
  /** Page or QR the enquiry started from. */
  source: string;
  occasion?: string;
  date?: string;
  quantity?: string;
  message?: string;
  /** Explicit marketing consent. Absent = transactional contact only. */
  marketingConsent: boolean;
}

/* ------------------------------------------------------------------ */
/* View models                                                         */
/* ------------------------------------------------------------------ */

/**
 * A menu row, flattened.
 *
 * The loader reads Markdown off disk, so anything that imports it is
 * server-only. Rows are rendered inside the client-side menu view, so the
 * server resolves them into this plain shape first and hands it over. It also
 * keeps the client bundle to what is actually on screen rather than the whole
 * catalogue plus every story.
 */
export interface MenuRowItem {
  slug: Slug;
  name: string;
  /** Story hook where there is one, product blurb otherwise. */
  line: string;
  /** Country name, or empty for items that are ours. */
  from: string;
  image: string;
  imageAlt: string;
  imageWidth?: number;
  imageHeight?: number;
  imageSrcSet?: string;
  imagePosition?: string;
  /** POS category, for analytics context only. */
  category: string;
  /** Country slug, or empty. `from` is its display name. */
  countrySlug: string;
}

/* ------------------------------------------------------------------ */
/* Modes                                                               */
/* ------------------------------------------------------------------ */

/** Which front door the visitor came through. */
export type Mode = 'outside' | 'cafe';
