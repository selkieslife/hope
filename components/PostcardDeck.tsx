'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { trackClick, trackExposure } from '@/lib/analytics/attrs';
import { categoryValue, countryValue } from '@/lib/analytics/schema';

export interface Postcard {
  slug: string;
  name: string;
  image: string;
  imageAlt: string;
  imageWidth?: number;
  imageHeight?: number;
  imageSrcSet?: string;
  /** CSS object-position, when the photo needs a focal point. */
  imagePosition?: string;
  /** Country name as a guest would say it; empty if the item has none. */
  from: string;
  fromSlug: string;
  /** POS category, for analytics context only. */
  category: string;
  /** Text on the round stamp: the country, or "Made at Selkie's". */
  stamp: string;
  /** Optional second stamp line, e.g. "Thane" for our own creations. */
  stampPlace?: string;
  /** Eyebrow on the back: "From Japan" or "Made at Selkie's · Thane". */
  originLine: string;
  hook: string;
  taste?: string;
  howToEat?: string;
}

/**
 * The home page hero: a short deck of postcards, one per signature item.
 *
 * Front is the photograph, the name and a place stamp. Back is the outside-
 * mode layer only (hook, taste, how to eat it) -- "from our kitchen" and the
 * pairings stay held back for a guest who scans a QR in the cafe (DEC W-14),
 * so this component never receives them. It imports no content loader, same
 * reason as Bits.tsx: the loader reads Markdown off disk.
 *
 * The card is a real 3D flip (perspective + rotateY), not a content swap, so
 * it reads as one object turning over rather than a new screen appearing.
 * Arrow keys move the deck once it has focus; a horizontal swipe does the
 * same on touch. Reduced motion drops the turn and the settle animation to a
 * plain cut.
 */
export function PostcardDeck({ cards }: { cards: Postcard[] }) {
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const dir = useRef(0);
  const first = useRef(true);

  const frontRef = useRef<HTMLButtonElement>(null);
  const backTitleRef = useRef<HTMLHeadingElement>(null);
  /** Set only when the visitor turns the card, so paging never steals focus. */
  const moveFocus = useRef(false);

  const card = cards[i];
  const n = cards.length;
  const product = {
    product_id: card.slug,
    product_name: card.name,
    product_country: countryValue(card.fromSlug),
    category: categoryValue(card.category),
    list_id: 'home_postcard_deck' as const,
    list_position: i + 1,
    source_section: 'home_postcard_deck' as const,
  };

  const turn = (toBack: boolean) => {
    moveFocus.current = true;
    setFlipped(toBack);
  };

  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    (flipped ? backTitleRef.current : frontRef.current)?.focus({ preventScroll: true });
  }, [flipped]);

  const go = (step: number) => {
    dir.current = step;
    setI((v) => (v + step + n) % n);
    setFlipped(false);
  };

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const el = cardRef.current;
    const d = dir.current;
    if (!el || !d) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    el.animate(
      [
        { transform: `translateX(${d * 22}%) rotate(${d * 14}deg)`, opacity: 0.35 },
        { transform: 'rotate(4deg)', opacity: 1 },
      ],
      { duration: 450, easing: 'ease-out' },
    );
  }, [i]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      go(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      go(1);
    }
  };

  const onTouchStart = (e: React.TouchEvent) => {
    touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (!touch.current) return;
    const dx = touch.current.x - e.changedTouches[0].clientX;
    const dy = touch.current.y - e.changedTouches[0].clientY;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) go(Math.sign(dx));
    touch.current = null;
  };

  return (
    <div
      className="deck"
      onKeyDown={onKeyDown}
      role="region"
      aria-roledescription="carousel"
      aria-label="Postcards from the World Menu"
    >
      <div
        className="deck__stage"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <span className="deck__sheet deck__sheet--a" aria-hidden="true" />
        <span className="deck__sheet deck__sheet--b" aria-hidden="true" />
        {/* Keyed by product so a swap is a new element: an impression
            belongs to the card that was actually on screen. */}
        <div
          key={card.slug}
          ref={cardRef}
          className={`postcard${flipped ? ' postcard--flipped' : ''}`}
          {...trackExposure('product_impression', product)}
          role="group"
          aria-roledescription="postcard"
          aria-label={`${i + 1} of ${n}: ${card.name}`}
        >
          <button
            ref={frontRef}
            type="button"
            className="postcard__front"
            onClick={() => turn(true)}
            aria-label={`Turn over: the story of ${card.name}, ${card.originLine}`}
            aria-hidden={flipped}
            inert={flipped}
            tabIndex={flipped ? -1 : 0}
            style={flipped ? { pointerEvents: 'none' } : undefined}
            {...trackClick('product_open', { ...product, interaction_type: 'expand' })}
          >
            <img
              key={card.image}
              src={card.image}
              alt={card.imageAlt}
              width={card.imageWidth}
              height={card.imageHeight}
              srcSet={card.imageSrcSet}
              sizes={card.imageSrcSet ? '(max-width: 32rem) 92vw, 30rem' : undefined}
              // The first card is the page's largest paint; the rest load
              // only when turned to, one at a time.
              loading={i === 0 ? 'eager' : 'lazy'}
              fetchPriority={i === 0 ? 'high' : 'auto'}
              decoding="async"
              style={card.imagePosition ? { objectPosition: card.imagePosition } : undefined}
            />
            <span className="postcard__stamp" aria-hidden="true">
              <span>{card.stamp}</span>
              {card.stampPlace ? <span className="postcard__stamp-place">{card.stampPlace}</span> : null}
              <b>
                {String(i + 1).padStart(2, '0')}/{String(n).padStart(2, '0')}
              </b>
            </span>
            <span className="postcard__caption">
              <span className="postcard__name">{card.name}</span>
              <span className="postcard__cue">Turn over ↶</span>
            </span>
          </button>

          <div
            className="postcard__back"
            aria-hidden={!flipped}
            inert={!flipped}
            style={!flipped ? { pointerEvents: 'none' } : undefined}
          >
            <p className="eyebrow">{card.originLine}</p>
            <h2 className="postcard__title" ref={backTitleRef} tabIndex={-1}>
              {card.name}
            </h2>
            <p>{card.hook}</p>
            {card.taste ? <p className="meta">{card.taste}</p> : null}
            {card.howToEat ? <p className="meta">{card.howToEat}</p> : null}
            <div className="postcard__links">
              <Link
                href={`/menu/${card.slug}`}
                tabIndex={flipped ? 0 : -1}
                {...trackClick('product_open', { ...product, interaction_type: 'detail_page' })}
              >
                See it on the menu
              </Link>
              {card.fromSlug ? (
                <Link href={`/world/${card.fromSlug}`} tabIndex={flipped ? 0 : -1}>
                  All of {card.from}
                </Link>
              ) : null}
            </div>
            <button
              type="button"
              className="postcard__flip"
              onClick={() => turn(false)}
              tabIndex={flipped ? 0 : -1}
            >
              ↶ See front
            </button>
          </div>
        </div>
      </div>
      <div className="deck__controls">
        <button
          type="button"
          className="deck__chevron"
          onClick={() => go(-1)}
          aria-label="Previous postcard"
        >
          &lsaquo;
        </button>
        <div className="deck__dots" role="group" aria-label="Choose a postcard">
          {cards.map((c, idx) => (
            <button
              key={c.slug}
              type="button"
              className="deck__dot"
              aria-label={`Postcard ${idx + 1} of ${n}: ${c.name}`}
              aria-current={idx === i ? 'true' : undefined}
              onClick={() => {
                if (idx === i) return;
                dir.current = idx > i ? 1 : -1;
                setI(idx);
                setFlipped(false);
              }}
            />
          ))}
        </div>
        <span className="sr-only" aria-live="polite">
          Postcard {i + 1} of {n}: {card.name}
        </span>
        <button
          type="button"
          className="deck__chevron"
          onClick={() => go(1)}
          aria-label="Next postcard"
        >
          &rsaquo;
        </button>
      </div>
    </div>
  );
}
