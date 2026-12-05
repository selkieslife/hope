/**
 * Custom cakes: the public catalogue behind /cakes/.
 *
 * One source of truth: the Cake Desk catalogue in the selkies-atelier-data
 * warehouse (schema cake_desk). Editors change it from the private Selkie's
 * Cake Desk artifact or from a Claude chat; the public page reads only the
 * published view, public.cake_catalogue().
 *
 * The page reads it twice:
 *   - at build, so every published cake is in the HTML (crawlable captions,
 *     working anchors without JavaScript, a share image);
 *   - in the browser, so a cake published from the desk appears without a
 *     redeploy.
 * If either read fails, the page keeps what it already has (the build copy,
 * or the committed snapshot below), so a failed update never blanks the page.
 *
 * The key below is Supabase's publishable key: it is meant to be public and
 * can only call what row-level security and grants allow (here, one read-only
 * function). No write credential exists anywhere in this repository.
 */

import snapshot from '@/content/cakes/catalogue.snapshot.json';

export const CAKE_API = {
  url: 'https://suxjcdqlkxiswsgqwzwg.supabase.co',
  publishableKey: 'sb_publishable_1XmA_Xkw4rehp8z7cPz98A_uvSKNe-L',
  mediaBase: 'https://suxjcdqlkxiswsgqwzwg.supabase.co/storage/v1/object/public/cakes/',
} as const;

/** Operational statements on the page. Change here, in one place. */
export const cakeOps = {
  /** Currently live wording ("We reply on WhatsApp, usually the same day"). */
  sameDayReply: true,
  quickNotice: 'Selected designs available with 24 hours’ notice.',
} as const;

export type MediaRole = 'whole' | 'slice' | 'closeup' | 'event_table' | 'first_cut_video';

export interface CakeMedia {
  id: string;
  kind: 'image' | 'video';
  role?: MediaRole;
  width?: number;
  height?: number;
  alt?: string;
  caption?: string;
  focal?: { x: number; y: number };
  src: Partial<Record<'w480' | 'w960' | 'w1600' | 'og' | 'poster' | 'video', string>>;
}

export interface Commission {
  anchor: string;
  title: string;
  occasions: string[];
  formats: string[];
  flavour?: { slug: string; name: string };
  flavour_line?: string;
  detail?: string;
  brief?: string;
  priority?: number;
  pinned?: boolean;
  cover?: string;
  media: CakeMedia[];
  published_at?: string;
}

export interface Flavour {
  slug: string;
  name: string;
  layers?: string;
  egg: 'eggless' | 'contains_egg' | 'unknown';
  wholewheat?: 'available' | 'not_available' | 'unknown';
  cafe_product?: string;
  celebration?: boolean;
  slice?: CakeMedia;
}

export interface CakeHero {
  anchor: string;
  title: string;
  flavour_line?: string;
  brief?: string;
  front: CakeMedia;
  reverse?: CakeMedia;
}

export interface CakeCatalogue {
  env: 'production' | 'staging';
  revision: number;
  generated_at?: string;
  hero: CakeHero | null;
  commissions: Commission[];
  flavours: Flavour[];
}

/* ------------------------------------------------------------------ */
/* Vocabulary                                                           */
/* ------------------------------------------------------------------ */

export const OCCASION_LABELS: Record<string, string> = {
  birthday: 'Birthdays',
  childrens: 'Children’s cakes',
  anniversary: 'Anniversaries',
  wedding_engagement: 'Weddings & engagements',
  office: 'Office',
  celebration: 'Celebrations',
};

export const FORMAT_LABELS: Record<string, string> = {
  single_tier: 'Single tier',
  tiered: 'Tiered',
  volcano_reveal: 'Volcano & reveal',
};

/* ------------------------------------------------------------------ */
/* Sanitising what the browser receives                                 */
/* ------------------------------------------------------------------ */

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function text(v: unknown, max = 220): string | undefined {
  if (typeof v !== 'string') return undefined;
  const t = v.replace(/\s+/g, ' ').trim();
  return t ? t.slice(0, max) : undefined;
}

function cleanMedia(raw: unknown): CakeMedia | null {
  if (!raw || typeof raw !== 'object') return null;
  const m = raw as Record<string, unknown>;
  const src: CakeMedia['src'] = {};
  const s = (m.src ?? {}) as Record<string, unknown>;
  for (const k of ['w480', 'w960', 'w1600', 'og', 'poster', 'video'] as const) {
    const u = s[k];
    if (typeof u === 'string' && u.startsWith(CAKE_API.mediaBase)) src[k] = u;
  }
  if (!src.w480 && !src.w960 && !src.w1600 && !src.poster) return null;
  const f = (m.focal ?? {}) as Record<string, unknown>;
  const fx = Number(f.x);
  const fy = Number(f.y);
  return {
    id: String(m.id ?? ''),
    kind: m.kind === 'video' ? 'video' : 'image',
    role: typeof m.role === 'string' ? (m.role as MediaRole) : undefined,
    width: Number(m.width) || undefined,
    height: Number(m.height) || undefined,
    alt: text(m.alt, 200),
    caption: text(m.caption, 200),
    focal: { x: fx >= 0 && fx <= 1 ? fx : 0.5, y: fy >= 0 && fy <= 1 ? fy : 0.5 },
    src,
  };
}

/** Validate an untrusted catalogue; anything malformed is dropped, never rendered. */
export function cleanCatalogue(raw: unknown): CakeCatalogue | null {
  if (!raw || typeof raw !== 'object') return null;
  const c = raw as Record<string, unknown>;
  if (c.error || !Array.isArray(c.commissions) || !Array.isArray(c.flavours)) return null;
  const commissions: Commission[] = [];
  for (const r of c.commissions as Record<string, unknown>[]) {
    const anchor = String(r.anchor ?? '');
    const title = text(r.title, 80);
    if (!SLUG.test(anchor) || !title) continue;
    const media = (Array.isArray(r.media) ? r.media : []).map(cleanMedia).filter(Boolean) as CakeMedia[];
    if (!media.some((m) => m.kind === 'image')) continue;
    const fl = r.flavour as Record<string, unknown> | undefined;
    commissions.push({
      anchor,
      title,
      occasions: (Array.isArray(r.occasions) ? r.occasions : []).filter((x): x is string => typeof x === 'string'),
      formats: (Array.isArray(r.formats) ? r.formats : []).filter((x): x is string => typeof x === 'string'),
      flavour: fl && SLUG.test(String(fl.slug)) && text(fl.name) ? { slug: String(fl.slug), name: text(fl.name)! } : undefined,
      flavour_line: text(r.flavour_line, 140),
      detail: text(r.detail, 160),
      brief: text(r.brief, 220),
      priority: Number(r.priority) || 100,
      pinned: r.pinned === true,
      cover: typeof r.cover === 'string' ? r.cover : undefined,
      media,
      published_at: typeof r.published_at === 'string' ? r.published_at : undefined,
    });
  }
  const flavours: Flavour[] = [];
  for (const r of c.flavours as Record<string, unknown>[]) {
    const slug = String(r.slug ?? '');
    const name = text(r.name, 80);
    if (!SLUG.test(slug) || !name) continue;
    flavours.push({
      slug,
      name,
      layers: text(r.layers, 300),
      egg: r.egg === 'eggless' || r.egg === 'contains_egg' ? r.egg : 'unknown',
      wholewheat: r.wholewheat === 'available' || r.wholewheat === 'not_available' ? r.wholewheat : 'unknown',
      cafe_product: typeof r.cafe_product === 'string' && SLUG.test(r.cafe_product) ? r.cafe_product : undefined,
      celebration: r.celebration === true,
      slice: cleanMedia(r.slice) ?? undefined,
    });
  }
  let hero: CakeHero | null = null;
  const h = c.hero as Record<string, unknown> | null;
  if (h && typeof h === 'object') {
    const front = cleanMedia(h.front);
    const reverse = cleanMedia(h.reverse);
    const anchor = String(h.anchor ?? '');
    const title = text(h.title, 80);
    if (front && SLUG.test(anchor) && title) {
      hero = {
        anchor,
        title,
        flavour_line: text(h.flavour_line, 140),
        brief: text(h.brief, 220),
        front,
        // Only this cake's own slice or close-up may sit on the reverse.
        reverse: reverse && (reverse.role === 'slice' || reverse.role === 'closeup') ? reverse : undefined,
      };
    }
  }
  return {
    env: c.env === 'staging' ? 'staging' : 'production',
    revision: Number(c.revision) || 0,
    generated_at: typeof c.generated_at === 'string' ? c.generated_at : undefined,
    hero,
    commissions,
    flavours,
  };
}

export const SNAPSHOT: CakeCatalogue = cleanCatalogue(snapshot)!;

/** Request for the published catalogue (build time and browser). */
export function catalogueRequest(env: 'production' | 'staging' = 'production', preview?: string): [string, RequestInit] {
  return [
    `${CAKE_API.url}/rest/v1/rpc/cake_catalogue`,
    {
      method: 'POST',
      headers: {
        apikey: CAKE_API.publishableKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ p_env: env, p_preview: preview ?? null }),
    },
  ];
}

/**
 * Build-time read. Falls back to the committed snapshot when the warehouse
 * is unreachable (offline builds, CI), so a build never fails on it.
 */
let buildRead: Promise<CakeCatalogue> | null = null;

export function loadCakeCatalogue(): Promise<CakeCatalogue> {
  // One read per build process, shared by /cakes/ and the menu item pages.
  buildRead ??= readCatalogue();
  return buildRead;
}

async function readCatalogue(): Promise<CakeCatalogue> {
  if (process.env.CAKES_OFFLINE === '1') return SNAPSHOT;
  try {
    const [url, init] = catalogueRequest('production');
    const res = await fetch(url, { ...init, signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`status ${res.status}`);
    const clean = cleanCatalogue(await res.json());
    if (!clean) throw new Error('malformed catalogue');
    return clean;
  } catch (e) {
    console.warn(`[cakes] catalogue unavailable at build (${String(e)}); using the committed snapshot`);
    return SNAPSHOT;
  }
}

/* ------------------------------------------------------------------ */
/* Images                                                               */
/* ------------------------------------------------------------------ */

const EDGES = { w480: 480, w960: 960, w1600: 1600 } as const;

/** srcset with true widths (derivatives keep the photo's proportions). */
export function imageSet(m: CakeMedia): { src: string; srcSet: string; width?: number; height?: number } {
  const w = m.width ?? 0;
  const h = m.height ?? 0;
  const entries: string[] = [];
  for (const k of ['w480', 'w960', 'w1600'] as const) {
    const u = m.src[k];
    if (!u) continue;
    const long = Math.max(w, h);
    const scale = long ? Math.min(1, EDGES[k] / long) : 1;
    entries.push(`${u} ${Math.round((w || EDGES[k]) * scale)}w`);
  }
  const src = m.src.w960 ?? m.src.w1600 ?? m.src.w480 ?? m.src.poster ?? '';
  return { src, srcSet: entries.join(', '), width: w || undefined, height: h || undefined };
}

export function focalPosition(m: CakeMedia): string {
  const f = m.focal ?? { x: 0.5, y: 0.5 };
  return `${Math.round(f.x * 100)}% ${Math.round(f.y * 100)}%`;
}

/** The detail photo a card can turn to: this cake's slice, else a close-up. */
export function detailMedia(c: Commission): CakeMedia | undefined {
  return c.media.find((m) => m.kind === 'image' && m.role === 'slice') ??
    c.media.find((m) => m.kind === 'image' && m.role === 'closeup');
}

export function coverMedia(c: Commission): CakeMedia {
  return c.media.find((m) => m.id === c.cover && m.kind === 'image') ??
    c.media.find((m) => m.kind === 'image' && m.role === 'whole') ??
    c.media.find((m) => m.kind === 'image')!;
}

export function firstCut(c: Commission): CakeMedia | undefined {
  return c.media.find((m) => m.kind === 'video' && m.role === 'first_cut_video' && m.src.video);
}

/* ------------------------------------------------------------------ */
/* WhatsApp drafts                                                      */
/* ------------------------------------------------------------------ */

export const drafts = {
  date: 'Hi Selkie’s! I’d like to check a date for a custom cake.',
  commission: (name: string) => `Hi Selkie’s! I loved the ${name} on your site. Could we plan something like it?`,
  flavour: (name: string) => `Hi Selkie’s! I’d love to plan a cake around ${name}.`,
  events:
    'Hi Selkie’s! I’m planning cakes for an office or an event and would like to talk about a larger or recurring order.',
};

/**
 * Staff read these tags in WhatsApp to see where an enquiry started
 * (docs/analytics/enquiry_register.md). They are appended by whatsappLink().
 */
export const cakeSources = {
  hero: 'web-cakes',
  closing: 'web-cakes-foot',
  bar: 'web-cakes-bar',
  design: 'web-cake-design',
  flavour: 'web-cake-flavour',
  events: 'web-cakes-events',
} as const;
