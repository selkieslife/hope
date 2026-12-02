/**
 * Site-wide constants.
 *
 * NAP (name, address, phone) must stay identical to the Google Business
 * Profile listing -- consistency is a prominence signal, and the GBP audit
 * flagged it. If you change it here, change it there in the same sitting.
 */

export const site = {
  name: "Selkie's",
  /** Preferred host. Every canonical, sitemap entry and schema @id hangs off this. */
  url: 'https://www.selkies.in',
  /** Home <title>; keep the search words in, per the GBP and SEO work. */
  titleSuffix: "Selkie's Café & Bakery | Hiranandani Estate, Thane West",
  tagline: 'Travel the world, one bite at a time.',
  /** One line that answers "what is this" for a stranger. */
  oneLiner:
    'Desserts, bakes and coffee from around the world, baked here in Hiranandani Estate.',

  address: {
    /** Matches the Google Business Profile listing (Shop 1023, Castalia CHS). */
    line1: 'Shop 1023, 1st Floor, The Walk',
    line2: 'Castalia CHS, Hiranandani Estate',
    locality: 'Thane West',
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
  /**
   * The full Google Maps place URL for the GBP pin, not a maps.app.goo.gl
   * short link: short links have returned "Invalid Dynamic Link" here before.
   */
  maps: "https://www.google.com/maps/place/Selkie's/@19.2554781,72.9847169,17z/data=!3m1!4b1!4m6!3m5!1s0x3be7bb3b608443f7:0x717b5b25b15bd1a4!8m2!3d19.2554781!4d72.9847169!16s%2Fg%2F11xygj6r6q",
  geo: { latitude: 19.2554781, longitude: 72.9847169 },

  /**
   * Opening hours, exactly as the Google Business Profile lists them
   * (2 Dec 2026). One source for the Visit block and the JSON-LD: change
   * them here and in GBP in the same sitting. `closes` past midnight is
   * written as the next-day clock time, schema.org's convention.
   */
  hours: [
    { days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday'], opens: '08:30', closes: '23:59', label: '8:30am – midnight' },
    { days: ['Friday', 'Saturday', 'Sunday'], opens: '08:30', closes: '01:00', label: '8:30am – 1am' },
  ],

  /** Keyless Google Maps embed, centred on the GBP pin. */
  mapEmbed:
    "https://www.google.com/maps?q=Selkie's,+The+Walk,+Hiranandani+Estate,+Thane+West&ll=19.2554781,72.9847169&z=17&output=embed",

  /** Aggregators live in Visit and the footer only -- never in the nav. */
  swiggy: 'https://www.swiggy.com/direct/brand/636074?source=swiggy-direct&subSource=google',
  zomato: 'https://link.zomato.com/xqzv/rshare?id=15522515030563f98',
  /** Canonical listing pages, for schema sameAs (the order links above are share/deep links). */
  listings: [
    'https://www.zomato.com/mumbai/selkies-hiranandani-estate-thane-west-thane',
    'https://www.swiggy.com/city/mumbai/selkies-kasarwadawali-thane-west-rest1094867',
  ],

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
