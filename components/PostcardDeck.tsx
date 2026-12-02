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
  /** Country name as a guest would say it; empty if the item has none. */
  from: string;
  fromSlug: string;
  /** POS category, for analytics context only. */
  category: string;
  hook: string;
  taste: string;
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
    <div className="deck" onKeyDown={onKeyDown}>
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
        >
          <button
            type="button"
            className="postcard__front"
            onClick={() => setFlipped(true)}
            aria-label={`Read the story of ${card.name}`}
            aria-hidden={flipped}
            tabIndex={flipped ? -1 : 0}
            style={flipped ? { pointerEvents: 'none' } : undefined}
            {...trackClick('product_open', { ...product, interaction_type: 'expand' })}
          >
            <img src={card.image} alt={card.imageAlt} />
            {card.from ? (
              <span className="postcard__stamp" aria-hidden="true">
                <span>{card.from}</span>
                <b>
                  {String(i + 1).padStart(2, '0')}/{String(n).padStart(2, '0')}
                </b>
              </span>
            ) : null}
            <span className="postcard__caption">
              <span className="postcard__name">{card.name}</span>
              <span className="postcard__cue">Turn over ↶</span>
            </span>
          </button>

          <div
            className="postcard__back"
            aria-hidden={!flipped}
            style={!flipped ? { pointerEvents: 'none' } : undefined}
          >
            <p className="eyebrow">{card.from ? `From ${card.from}` : 'Postcard'}</p>
            <h2 className="postcard__title">{card.name}</h2>
            <p>{card.hook}</p>
            <p className="meta">{card.taste}</p>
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
              onClick={() => setFlipped(false)}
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
