import type { Pairing, ProductCountry, QrCode, Table } from '@/lib/types';

/**
 * Product -> country links.
 *
 * A product may have none, one or several. 'origin' means the dish is from
 * there; 'inspired-by' means it is Selkie's own, drawing on that tradition.
 * Nothing is forced to carry a single passport -- which is why item URLs are
 * /menu/[item] and never /world/[country]/[item].
 */
export const productCountries: ProductCountry[] = [
  { product: 'japanese-cream-puff', country: 'japan', role: 'origin' },
  { product: 'japanese-cream-puff', country: 'france', role: 'inspired-by' },
  { product: 'tangzhong-milk-bread', country: 'japan', role: 'origin' },
  { product: 'seven-seeds-milk-bread', country: 'japan', role: 'inspired-by' },
  { product: 'golden-caterpillar-bread', country: 'japan', role: 'inspired-by' },

  { product: 'rigo-jancsi', country: 'hungary', role: 'origin' },

  { product: 'fairy-bread-roll', country: 'australia', role: 'origin' },

  { product: 'dubai-chocolate', country: 'uae', role: 'origin' },

  { product: 'tiramisu', country: 'italy', role: 'origin' },
  { product: 'gelato', country: 'italy', role: 'origin' },

  { product: 'hazelnut-chocolate-braid', country: 'switzerland', role: 'origin' },

  { product: 'dark-chocolate-babka', country: 'poland', role: 'origin' },

  { product: 'long-john-cruller', country: 'united-states', role: 'origin' },

  { product: 'caramel-cafe-bonbon', country: 'spain', role: 'origin' },

  { product: 'pesto-chicken-sando', country: 'italy', role: 'inspired-by' },
];

/**
 * Pairings. Shown in the cafe as "pair it with", and used to answer
 * "what should I have next" without claiming anything about stock.
 */
export const pairings: Pairing[] = [
  {
    from: 'japanese-cream-puff',
    to: 'espresso',
    reason: 'The cream is barely sweet, so a straight shot sits well beside it.',
  },
  {
    from: 'rigo-jancsi',
    to: 'caramel-cafe-bonbon',
    reason: 'Two rich things that do not fight: one bitter underneath, one sweet.',
  },
  {
    from: 'dubai-chocolate',
    to: 'espresso',
    reason: 'Pistachio and tahini are heavy. Something bitter resets the palate.',
  },
  {
    from: 'fairy-bread-roll',
    to: 'golden-hour',
    reason: 'Both are built to be fun rather than serious.',
  },
  {
    from: 'dark-chocolate-babka',
    to: 'cappuccino',
    reason: 'Babka is a bread, and bread wants milk coffee.',
  },
  {
    from: 'hazelnut-chocolate-braid',
    to: 'cappuccino',
    reason: 'The way it is eaten in Switzerland: torn, with something milky.',
  },
  {
    from: 'cheesy-chicken-bread',
    to: 'espresso',
    reason: 'Savoury and rich; the coffee cuts through it.',
  },
  {
    from: 'tiramisu',
    to: 'espresso',
    reason: 'The dessert is already built on coffee. Keep going.',
  },
  {
    from: 'gelato',
    to: 'caramel-cafe-bonbon',
    reason: 'Cold and hot in the same sitting.',
  },
  {
    from: 'pesto-chicken-sando',
    to: 'golden-hour',
    reason: 'Something fruity after something herby and salty.',
  },
];

/**
 * The twelve tables.
 *
 * `country` is rotated from here. Because every printed code points at
 * /t/[id] and not at a country page, a table can change country without
 * anything being reprinted.
 *
 * `details` names the illustrated things actually drawn on that table, so a
 * guest who scans because one caught their eye lands on an anchor that
 * mentions it. Fill these in once the table artwork is finalised.
 */
export const tables: Table[] = [
  { id: '01', country: 'japan', details: ['the wave', 'the paper lantern'] },
  { id: '02', country: 'japan', details: ['the tea whisk'] },
  { id: '03', country: 'hungary', details: ['the violin', 'the postcard'] },
  { id: '04', country: 'australia', details: ['the hundreds and thousands'] },
  { id: '05', country: 'italy', details: ['the moka pot'] },
  { id: '06', country: 'switzerland', details: ['the braid', 'the mountain'] },
  { id: '07', country: 'japan', details: ['the wave', 'the paper lantern'] },
  { id: '08', country: 'uae', details: ['the pistachio'] },
  { id: '09', country: 'spain', details: ['the two layers'] },
  { id: '10', country: 'poland', details: ['the twist'] },
  { id: '11', country: 'australia', details: ['the hundreds and thousands'] },
  { id: '12', country: 'italy', details: ['the moka pot'] },
];

/**
 * The QR registry.
 *
 * Every printed code resolves through here. Change the target, not the print
 * run. `placement` is what makes scans attributable in the scorecard.
 */
export const qrCodes: QrCode[] = [
  { slug: 'japanese-cream-puff', placement: 'tag', target: '/menu/japanese-cream-puff', note: 'name tag, dessert counter' },
  { slug: 'rigo-jancsi', placement: 'tag', target: '/menu/rigo-jancsi', note: 'name tag, dessert counter' },
  { slug: 'dubai-chocolate', placement: 'tag', target: '/menu/dubai-chocolate', note: 'name tag, dessert counter' },
  { slug: 'fairy-bread-roll', placement: 'tag', target: '/menu/fairy-bread-roll', note: 'name tag, dessert counter' },
  { slug: 'dark-chocolate-babka', placement: 'tag', target: '/menu/dark-chocolate-babka', note: 'name tag, bread shelf' },
  { slug: 'hazelnut-chocolate-braid', placement: 'tag', target: '/menu/hazelnut-chocolate-braid', note: 'name tag, bread shelf' },
  { slug: 'tangzhong-milk-bread', placement: 'tag', target: '/menu/tangzhong-milk-bread', note: 'name tag, bread shelf' },
  { slug: 'caramel-cafe-bonbon', placement: 'menu', target: '/menu/caramel-cafe-bonbon', note: 'coffee menu card' },
  { slug: 'golden-hour', placement: 'menu', target: '/menu/golden-hour', note: 'coffee menu card' },
];
