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
  maps: 'https://maps.app.goo.gl/',

  /** Aggregators live in Visit and the footer only -- never in the nav. */
  swiggy: '',
  zomato: '',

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

/**
 * Facts nobody has confirmed yet. Anything listed here either does not render
 * or renders with a visible placeholder, so an unchecked number can never
 * quietly ship. Delete the entry once it has been confirmed and hard-coded.
 */
export const verifyBeforeLaunch = [
  {
    key: 'hours',
    what: 'Opening and closing hours, including whether they differ at weekends.',
    why: 'Used on Visit, in the schema markup and (phase 2) on the home hero.',
    status: 'Open ~10am since mid-Oct 2026. Closing time unconfirmed.',
  },
  {
    key: 'country-count',
    what: 'How many countries the live menu actually covers.',
    why: 'The hero line "desserts from N countries" is a countable claim.',
    status: `Content currently carries ${''}— see /menu for the real figure.`,
  },
  {
    key: 'ratings',
    what: 'Swiggy / Google / Zomato rating and review counts on the day of launch.',
    why: 'Proof block on Visit. Changes weekly; never ship a stale number.',
    status: 'Not rendered until confirmed.',
  },
  {
    key: 'route-photos',
    what: 'Photos of the walk up from the ground-floor screen near Aromas.',
    why: '"Find us upstairs" is the single highest-value asset for footfall.',
    status: 'Not shot.',
  },
  {
    key: 'product-photos',
    what: 'Real photography for every product; coffee shots after the barista joins.',
    why: 'Critical path for the whole site. Placeholders render as plates.',
    status: 'Not shot.',
  },
  {
    key: 'freshness-windows',
    what: 'Which items genuinely have a short eat-it-here window, and how long.',
    why: 'DEC W-15. A freshness claim that is not true is worse than none.',
    status: 'Choux window is an estimate and is marked as a draft.',
  },
  {
    key: 'story-approval',
    what: 'Every historical claim in every story.',
    why: 'A wrong origin story in front of a knowledgeable guest is expensive.',
    status: 'Stories carry sources; none is owner-approved yet.',
  },
  {
    key: 'gifting-coverage',
    what: 'Delivery coverage, minimum order and lead time for corporate boxes.',
    why: 'A buyer plans around these. Guessing loses the order.',
    status: 'Copy leaves these as owner-fill blanks.',
  },
] as const;
