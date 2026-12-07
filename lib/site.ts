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
  /**
   * Home <title>. SEO audit, 7 Dec 2026: the old title led with the brand
   * name, which only wins searches that already name Selkie's. This leads
   * with the category and the place, which is what a stranger types.
   */
  titleSuffix: "World Café & Bakery in Hiranandani Estate, Thane | Selkie's",
  tagline: 'Travel the world, one bite at a time.',
  /**
   * The home H1. Kept apart from the tagline: the audit found the H1 was the
   * tagline, so the page's main heading carried no search words at all.
   */
  h1: 'A world café and bakery at The Walk, Hiranandani Estate',
  /**
   * One line that answers "what is this" for a stranger.
   *
   * Positioning note, 7 Dec 2026: Selkie's is a world café, all day -- not a
   * dessert shop. Savouries lead the daytime (the barista hours are still
   * being set), desserts carry the late evening, and the terrace is the
   * reason a neighbour comes at 4pm rather than 10pm.
   */
  oneLiner:
    'Savouries and coffee from 8:30am, world desserts and bakes till late, dogs welcome on the terrace — all baked here in Hiranandani Estate.',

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

  /**
   * Neighbourhoods and roads Selkie's actually draws from, in the owner's
   * own priority order (7 Dec 2026). Used by schema `areaServed`.
   *
   * This widens who Google understands the business serves. It does NOT
   * widen Map Pack reach, which ranks on distance from the searcher -- see
   * the "Limits" section of the positioning note. No neighbourhood landing
   * pages: the audit decided against them.
   */
  areaServed: [
    'Hiranandani Estate, Thane West',
    'Patlipada, Thane West',
    'Brahmand, Thane West',
    'Manpada, Thane West',
    'Ghodbunder Road, Thane West',
    'Majiwada, Thane',
    'Thane West',
  ],

  /**
   * Amenities, as house rules actually allow them (Aurum, 7 Dec 2026):
   * dogs in the outdoor seating overlooking the park, water bowls on
   * request. Never claim to be "the only" dog-friendly café at The Walk --
   * Doolally markets itself as pet-friendly too.
   */
  amenities: [
    { name: 'Dogs allowed (outdoor seating)', value: true },
    { name: 'Outdoor seating', value: true },
    { name: 'Dine-in', value: true },
    { name: 'Takeaway', value: true },
  ],

  /**
   * The terms a corporate buyer checks before they will send an enquiry.
   *
   * SEO audit, 7 Dec 2026: B2B trust scored 2/10 because the gifting pages
   * state none of these. They are left null rather than guessed -- the page
   * renders only the ones that are filled in, the same rule /cakes/ follows
   * for unpublished cakes. A guessed minimum order or lead time is worse
   * than a missing one: a buyer plans around it and then we miss it.
   *
   * Aurum to fill before this page earns its enquiries.
   */
  b2b: {
    /** Order value, not a box count: Aurum, 7 Dec 2026. */
    minimumOrder: 'Rs 5,000' as string | null,
    /** Aurum, 7 Dec 2026. */
    leadTime: '5 working days for under 25 boxes, longer for larger orders' as string | null,
    /** Confirmed by Aurum, 7 Dec 2026. */
    gstInvoice: true as boolean | null,
    /**
     * A monitored mailbox, on the selkies.in domain.
     *
     * Held empty on purpose (Aurum, 7 Dec 2026). A personal Gmail address was
     * published here for about half an hour and taken down: a procurement
     * team comparing vendors reads a free mailbox as a smaller operation, and
     * a published address gets scraped within days.
     *
     * The page leaves the row out while this is null, so the only written
     * route in is WhatsApp. That is a real gap for a buyer whose employer
     * will not transact over WhatsApp -- fill this in as soon as there is an
     * address on the domain.
     */
    email: null as string | null,
    /**
     * Where we have actually delivered, not where we would like to. Powai and
     * Goregaon are the December 2026 corporate order; anywhere else is an
     * honest "ask us" rather than an implied route we have never run.
     */
    deliversTo: ['Thane', 'Mumbai — Powai and Goregaon delivered, elsewhere on request'],
  },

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
