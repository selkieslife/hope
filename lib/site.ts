/**
 * Site-wide constants.
 *
 * NAP (name, address, phone) must stay identical to the Google Business
 * Profile listing -- consistency is a prominence signal, and the GBP audit
 * flagged it. If you change it here, change it there in the same sitting.
 */

export const site = {
  name: "Selkie's",
  /** Used in <title>; keep the search words in, per the GBP work. */
  titleSuffix: "Selkie's | Global bakes, desserts & coffee | The Walk, Thane",
  tagline: 'Travel the world, one bite at a time.',
  /** One line that answers "what is this" for a stranger. */
  oneLiner:
    'Desserts, bakes and coffee from around the world, baked here in Hiranandani Estate.',

  address: {
    line1: '1st Floor, The Walk Garden Area',
    line2: 'b/w PopTates & Doolally',
    locality: 'Hiranandani Estate, Thane West',
    region: 'Maharashtra',
    postalCode: '400607',
    country: 'IN',
    /** The cue that does real work. Keep this wording. */
    floorCue: '1st floor, opposite PopTates',
  },

  /** Primary must be the number actually answered in-store. */
  phone: '+917208073680',
  phoneDisplay: '072080 73680',
  /** Cake and B2B enquiries. */
  whatsapp: '917208073680',

  instagram: 'https://www.instagram.com/selkies.in/',
  maps: 'https://maps.app.goo.gl/D7HJ4KuNr9iokyJr5',

  /** Aggregators live in Visit and the footer only -- never in the nav. */
  swiggy: 'https://www.swiggy.com/direct/brand/636074?source=swiggy-direct&subSource=google',
  zomato: 'https://link.zomato.com/xqzv/rshare?id=15522515030563f98',

  nav: [
    { href: '/menu', label: 'World Menu' },
    { href: '/cakes', label: 'Cakes' },
    { href: '/gifting/corporate', label: 'Gifting & Catering' },
    { href: '/visit', label: 'Visit' },
  ],
} as const;

/**
 * DEC W-10. Phase 1 makes no "available now" claim anywhere. Flip this only
 * once a daily staff check-off exists to back it -- a guest who scans "on the
 * counter today" and finds it sold out trusts the next claim less.
 */
export const showAvailability = false;
