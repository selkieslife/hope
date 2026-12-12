import type { Slug } from '@/lib/types';

/**
 * Editorial order for the home page and every country list.
 *
 * This file is the single source of truth for:
 *   - the order countries appear in (home "Where to next?", World Menu
 *     "By country", sitemap, anything that calls allCountries())
 *   - the home page postcard deck sequence
 *   - which products each country previews on the home page
 *
 * Owner-approved 3 Dec 2026. The question it answers is "why Selkie's rather
 * than another café?", so it leads with the distinctive discoveries, not
 * alphabetical order and not the most familiar items.
 *
 * Everything here is a slug. Display names, images, diet marks, stories and
 * links all still come from content/products.ts and content/stories, so a
 * rename or a new photo never needs an edit here.
 */

/**
 * Country order. Countries with content but not listed here are kept, after
 * these, in alphabetical order (see lib/content.ts), so a new country page
 * can never silently disappear.
 */
export const countryOrder: Slug[] = [
  'japan',
  'hungary',
  'italy',
  'france',
  'australia',
  'taiwan',
  'poland',
  'switzerland',
  'vietnam',
  'china',
  'mexico',
  'philippines',
  'uae',
  'greece',
  'united-states',
  'united-kingdom',
  'south-korea',
  'netherlands',
];

/** Selected on a fresh home page visit with no ?country= deep link. */
export const defaultHomeCountry: Slug = 'japan';

/**
 * The home page postcard deck, in order. A card shows only once its product
 * has a photograph and a story (see buildDeck in app/page.tsx), so a slug can
 * sit here ahead of its photo without a broken or placeholder card going live.
 */
export const heroSequence: Slug[] = [
  'japanese-cream-puff',
  'rigo-jancsi',
  'golden-hour',
  'strawberry-fraisier',
  'fairy-bread-roll',
  'dark-chocolate-babka',
  'tiramisu',
];

/**
 * Honest origin label for hero items that are Selkie's own creations and so
 * carry no country. Never give one of these a foreign country to fit the
 * postcard template.
 */
export const madeHereLabel = {
  stamp: "Made at Selkie's",
  place: 'Thane',
  /** Full line, used on the back of the card and in screen-reader text. */
  full: "Made at Selkie's · Thane",
};

/**
 * Curated home page previews, in order. Countries not listed fall back to
 * their products in catalogue order, signature first, at most three. Never
 * padded: a one-product country shows one card.
 */
export const homeCountryPreviews: Record<Slug, Slug[]> = {
  japan: ['japanese-cream-puff', 'tangzhong-milk-bread', 'seven-seeds-milk-bread'],
  hungary: ['rigo-jancsi'],
  italy: ['tiramisu', 'nutella-chocolate-pastry', 'dark-chocolate-bomboloni'],
  france: ['strawberry-fraisier', 'french-cheesecake', 'biscoff-cheesecake'],
  australia: ['fairy-bread-roll'],
  taiwan: ['taiwan-mocha-bun', 'rose-bloom', 'orange-custard-bread'],
  poland: ['dark-chocolate-babka'],
  switzerland: ['hazelnut-chocolate-braid'],
};

/** How many cards a country preview may show. */
export const maxPreviewCards = 3;
