'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { whatsappLink } from '@/components/Enquiry';
import { trackClick } from '@/lib/analytics/attrs';
import {
  cakeOps,
  cakeSources,
  coverMedia,
  detailMedia,
  drafts,
  firstCut,
  focalPosition,
  FORMAT_LABELS,
  imageSet,
  OCCASION_LABELS,
  type CakeMedia,
  type Commission,
  type Flavour,
} from '@/lib/cakes';
import { useCakes } from './CakeCatalogue';

/* ------------------------------------------------------------------ */
/* Shared bits                                                          */
/* ------------------------------------------------------------------ */

function Photo({ m, sizes, eager, className }: { m: CakeMedia; sizes: string; eager?: boolean; className?: string }) {
  const s = imageSet(m);
  return (
    <img
      className={className}
      src={s.src}
      srcSet={s.srcSet || undefined}
      sizes={sizes}
      width={s.width}
      height={s.height}
      alt={m.alt ?? ''}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={eager ? 'high' : undefined}
      style={{ objectPosition: focalPosition(m) }}
    />
  );
}

/** The site's postcard seal, used once per card, discreetly. */
function Seal() {
  return (
    <span className="postcard__stamp cake-seal" aria-hidden="true">
      <b>Made at Selkie’s</b>
      <span className="postcard__stamp-place">Thane</span>
    </span>
  );
}

const reduceMotion = () => {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
};

/* ------------------------------------------------------------------ */
/* A. Hero                                                              */
/* ------------------------------------------------------------------ */

export function CakeHeroActions() {
  const { catalogue } = useCakes();
  const hasCakes = catalogue.commissions.length > 0;
  return (
    <>
      <div className="actions">
        <a
          className="btn btn--primary"
          href={whatsappLink(drafts.date, cakeSources.hero)}
          {...trackClick('contact_click', {
            contact_method: 'whatsapp',
            inquiry_type: 'custom_cake',
            cta_id: 'cakes_hero_whatsapp',
            source_section: 'cakes_hero',
          })}
        >
          Check my date on WhatsApp
        </a>
        {hasCakes ? (
          <a
            className="btn"
            href="#cakes-made"
            onClick={(e) => {
              const target = document.getElementById('cakes-made');
              if (!target) return;
              e.preventDefault();
              target.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' });
              target.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
              history.replaceState(null, '', '#cakes-made');
            }}
          >
            See cakes we’ve made ↓
          </a>
        ) : null}
      </div>
      <p className="meta cake-hero__note">{cakeOps.quickNotice}</p>
    </>
  );
}

export function CakeHeroCard() {
  const { catalogue } = useCakes();
  const [turned, setTurned] = useState(false);
  const backTitle = useRef<HTMLHeadingElement>(null);
  const frontBtn = useRef<HTMLButtonElement>(null);
  const moved = useRef(false);

  // The pinned hero; failing that, the first published cake as a still card.
  const hero = catalogue.hero;
  const fallback = !hero && catalogue.commissions[0];
  const front = hero?.front ?? (fallback ? coverMedia(fallback) : undefined);
  const title = hero?.title ?? (fallback ? fallback.title : '');
  const reverse = hero?.reverse;

  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    (turned ? backTitle.current : frontBtn.current)?.focus({ preventScroll: true });
  }, [turned]);

  if (!front) {
    // Text-first: no photo has been published yet. Nothing invented.
    return (
      <div className="cake-hero__card cake-hero__card--text">
        <div className="deck__sheet deck__sheet--b" aria-hidden="true" />
        <div className="cake-note">
          <Seal />
          <p className="eyebrow">What to send us</p>
          <ul>
            <li>Who the cake is for, and the occasion</li>
            <li>The date you need it</li>
            <li>Roughly how many guests</li>
            <li>A photo you’ve saved, if you have one</li>
          </ul>
          <p className="meta">We’ll suggest a flavour, a size and a finish.</p>
        </div>
      </div>
    );
  }

  const label = reverse?.role === 'slice' ? 'See inside ↶' : 'A closer look ↶';
  return (
    <figure className="cake-hero__card" aria-label={`${title}, a cake we made`}>
      <div className="deck__sheet deck__sheet--b" aria-hidden="true" />
      <div className={`postcard cake-postcard${turned ? ' postcard--flipped' : ''}`}>
        <div className="postcard__front cake-postcard__face" aria-hidden={turned} inert={turned}>
          <Photo m={front} sizes="(min-width: 52rem) 34rem, 92vw" eager className="cake-postcard__img" />
          <Seal />
          <figcaption className="postcard__caption">
            <span className="postcard__name">{title}</span>
            {reverse ? (
              <button
                ref={frontBtn}
                type="button"
                className="postcard__flip cake-flip"
                onClick={() => {
                  moved.current = true;
                  setTurned(true);
                }}
              >
                {label}
              </button>
            ) : null}
          </figcaption>
        </div>
        {reverse ? (
          <div className="postcard__back cake-postcard__face cake-postcard__back" aria-hidden={!turned} inert={!turned}>
            <Photo m={reverse} sizes="(min-width: 52rem) 34rem, 92vw" className="cake-postcard__img cake-postcard__img--back" />
            <div className="cake-postcard__text">
              <h2 className="h3 postcard__title" tabIndex={-1} ref={backTitle}>
                {reverse.role === 'slice' ? `Inside the ${title}` : title}
              </h2>
              {hero?.flavour_line ? <p>{hero.flavour_line}</p> : null}
              {hero?.brief ? <p className="meta">{hero.brief}</p> : null}
              <button
                type="button"
                className="postcard__flip"
                onClick={() => {
                  moved.current = true;
                  setTurned(false);
                }}
              >
                Turn back ↷
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </figure>
  );
}

/* ------------------------------------------------------------------ */
/* B. Portfolio                                                         */
/* ------------------------------------------------------------------ */

function chipsFor(list: Commission[]): { key: string; label: string }[] {
  // Filters earn their place only once the collection is big enough.
  if (list.length < 9) return [];
  const counts = new Map<string, number>();
  for (const c of list) {
    for (const o of c.occasions) counts.set(`o:${o}`, (counts.get(`o:${o}`) ?? 0) + 1);
    for (const f of c.formats) counts.set(`f:${f}`, (counts.get(`f:${f}`) ?? 0) + 1);
  }
  const chips = [...counts.entries()]
    .filter(([, n]) => n >= 2)
    .map(([key]) => ({
      key,
      label: key.startsWith('o:') ? OCCASION_LABELS[key.slice(2)] ?? key.slice(2) : FORMAT_LABELS[key.slice(2)] ?? key.slice(2),
    }));
  return chips.length >= 2 ? chips : [];
}

export function CakePortfolio() {
  const { catalogue } = useCakes();
  const list = catalogue.commissions;
  const [filter, setFilter] = useState<string | null>(null);
  const chips = useMemo(() => chipsFor(list), [list]);
  const shown = filter
    ? list.filter((c) => (filter.startsWith('o:') ? c.occasions : c.formats).includes(filter.slice(2)))
    : list;

  if (!list.length) return null;
  return (
    <section className="section cake-portfolio" id="cakes-made" aria-labelledby="cakes-made-h">
      <div className="wrap">
        <h2 id="cakes-made-h" tabIndex={-1}>
          Cakes we’ve made
        </h2>
        {chips.length ? (
          <div className="views cake-filters" role="group" aria-label="Show cakes for">
            <button type="button" aria-pressed={filter === null} onClick={() => setFilter(null)}>
              All
            </button>
            {chips.map((ch) => (
              <button key={ch.key} type="button" aria-pressed={filter === ch.key} onClick={() => setFilter(ch.key)}>
                {ch.label}
              </button>
            ))}
          </div>
        ) : null}
        <ul className="postgrid cake-grid">
          {shown.map((c, i) => (
            <CakeCard key={c.anchor} c={c} eager={i < 1} />
          ))}
        </ul>
      </div>
    </section>
  );
}

function CakeCard({ c, eager }: { c: Commission; eager: boolean }) {
  const cover = coverMedia(c);
  const detail = detailMedia(c);
  const clip = firstCut(c);
  const [showDetail, setShowDetail] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pushed = useRef(false);
  const shownMedia = showDetail && detail ? detail : cover;

  const openClip = () => {
    const d = dialogRef.current;
    if (!d) return;
    d.showModal();
    history.pushState({ cakeClip: c.anchor }, '');
    pushed.current = true;
  };
  const closeClip = (fromHistory = false) => {
    const d = dialogRef.current;
    d?.querySelector('video')?.pause();
    if (d?.open) d.close();
    if (pushed.current && !fromHistory) {
      pushed.current = false;
      history.back();
    }
    pushed.current = false;
  };

  useEffect(() => {
    const onPop = () => {
      if (dialogRef.current?.open) closeClip(true);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  });

  return (
    <li className="cake-card" id={`cake-${c.anchor}`}>
      <div className="cake-card__frame">
        <Photo m={shownMedia} sizes="(min-width: 52rem) 21rem, (min-width: 34rem) 46vw, 92vw" eager={eager} className="cake-card__img" />
      </div>
      <div className="cake-card__body">
        <h3 tabIndex={-1}>{c.title}</h3>
        {c.flavour_line ? <p className="cake-card__flavour">{c.flavour_line}</p> : c.flavour ? <p className="cake-card__flavour">{c.flavour.name}</p> : null}
        {c.detail ? <p className="cake-card__detail">{c.detail}</p> : null}
        {showDetail && c.brief ? <p className="meta">{c.brief}</p> : null}
        <div className="cake-card__actions">
          <a
            className="cake-card__ask"
            href={whatsappLink(drafts.commission(c.title), cakeSources.design)}
            {...trackClick('contact_click', {
              contact_method: 'whatsapp',
              inquiry_type: 'custom_cake',
              cta_id: 'cakes_design_whatsapp',
              source_section: 'cakes_portfolio',
              cake_id: c.anchor,
            })}
          >
            Ask about this cake ↗
          </a>
          {detail || c.brief ? (
            <button type="button" className="linkish cake-card__reveal" aria-pressed={showDetail} onClick={() => setShowDetail((v) => !v)}>
              {showDetail ? 'Back to the cake ↷' : detail?.role === 'slice' ? 'See inside ↶' : detail ? 'A closer look ↶' : 'Read the brief ↶'}
            </button>
          ) : null}
          {clip ? (
            <button type="button" className="linkish cake-card__reveal" onClick={openClip}>
              See the first cut ↗
            </button>
          ) : null}
        </div>
      </div>
      {clip ? (
        <dialog
          ref={dialogRef}
          className="cake-clip"
          aria-label={`The first cut: ${c.title}`}
          onCancel={(e) => {
            e.preventDefault();
            closeClip();
          }}
        >
          <div className="cake-clip__inner">
            <video
              controls
              playsInline
              preload="none"
              poster={clip.src.poster ?? clip.src.w960}
              width={clip.width}
              height={clip.height}
            >
              <source src={clip.src.video} />
            </video>
            <p className="meta">
              {clip.caption ?? `A short clip of the first cut into the ${c.title}.`}
            </p>
            <div className="actions">
              <button type="button" className="btn" onClick={() => dialogRef.current?.querySelector('video')?.pause()}>
                Pause
              </button>
              <button type="button" className="btn" onClick={() => closeClip()}>
                Close
              </button>
            </div>
          </div>
        </dialog>
      ) : null}
    </li>
  );
}

/* ------------------------------------------------------------------ */
/* C. Flavours                                                          */
/* ------------------------------------------------------------------ */

function FlavourFacts({ f }: { f: Flavour }) {
  const parts: ReactNode[] = [];
  if (f.egg === 'eggless') parts.push('Eggless');
  if (f.egg === 'contains_egg') parts.push('Contains egg');
  if (f.wholewheat === 'available') parts.push('Whole wheat on request');
  if (f.cafe_product && f.celebration) {
    parts.push(
      <span key="cafe">
        A celebration cake adapted from <Link href={`/menu/${f.cafe_product}/`}>the {f.name.toLowerCase()} we serve in the café</Link>
      </span>,
    );
  }
  if (!parts.length) return null;
  return (
    <p className="meta">
      {parts.map((p, i) => (
        <span key={i}>
          {i ? ' · ' : ''}
          {p}
        </span>
      ))}
    </p>
  );
}

export function CakeFlavours() {
  const { catalogue } = useCakes();
  const list = catalogue.flavours;
  if (!list.length) return null;
  return (
    <section className="section ground-cream cake-flavours" id="flavours" aria-labelledby="flavours-h">
      <div className="wrap">
        <h2 id="flavours-h" tabIndex={-1}>
          What would you like inside?
        </h2>
        <p className="lede">
          Perhaps they always choose chocolate. Perhaps there’s a dessert at the café they’ve been talking about ever
          since. Start with a flavour and we’ll take it from there.
        </p>
        <ul className="cake-menu">
          {list.map((f) => (
            <li key={f.slug} id={`flavour-${f.slug}`} className="cake-menu__row">
              {f.slice ? (
                <div className="cake-menu__crop">
                  <Photo m={f.slice} sizes="6rem" />
                </div>
              ) : null}
              <div className="cake-menu__text">
                <h3 tabIndex={-1}>{f.name}</h3>
                {f.layers ? <p>{f.layers}</p> : null}
                <FlavourFacts f={f} />
              </div>
              <a
                className="cake-menu__ask"
                href={whatsappLink(drafts.flavour(f.name), cakeSources.flavour)}
                {...trackClick('contact_click', {
                  contact_method: 'whatsapp',
                  inquiry_type: 'custom_cake',
                  cta_id: 'cakes_flavour_whatsapp',
                  source_section: 'cakes_flavours',
                  flavour_id: f.slug,
                })}
              >
                Plan a cake with this flavour ↗
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Route-aware quick actions (one bar, cake route only)                  */
/* ------------------------------------------------------------------ */

export function CakeStickyBar() {
  const { catalogue } = useCakes();
  return (
    <nav className="sticky sticky--cakes" aria-label="Quick actions">
      {catalogue.commissions.length ? <a href="#cakes-made">See cakes</a> : null}
      {catalogue.flavours.length ? <a href="#flavours">Explore flavours</a> : null}
      <a
        href={whatsappLink(drafts.date, cakeSources.bar)}
        {...trackClick('contact_click', {
          contact_method: 'whatsapp',
          inquiry_type: 'custom_cake',
          cta_id: 'sticky_cakes_whatsapp',
          source_section: 'sticky_bar',
        })}
      >
        WhatsApp about a cake
      </a>
    </nav>
  );
}
