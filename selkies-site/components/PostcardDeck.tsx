'use client';

import { useState } from 'react';
import Link from 'next/link';

export interface Postcard {
  slug: string;
  name: string;
  image: string;
  imageAlt: string;
  /** Country name as a guest would say it; empty if the item has none. */
  from: string;
  fromSlug: string;
  hook: string;
  taste: string;
  howToEat?: string;
  /** False until a person has signed the story off (the fact-check gate). */
  approved: boolean;
}

/**
 * The home page hero: a short deck of postcards, one per signature item.
 *
 * Front is the photograph and the name. Back is the outside-mode layer only
 * (hook, taste, how to eat it). "From our kitchen" and the pairings stay held
 * back for guests who scan a QR in the cafe (DEC W-14), so this component
 * never receives them. It imports no content loader for the same reason
 * Bits.tsx does: the loader reads Markdown off disk.
 */
export function PostcardDeck({ cards }: { cards: Postcard[] }) {
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const card = cards[i];
  const go = (step: number) => {
    setI((i + step + cards.length) % cards.length);
    setFlipped(false);
  };

  return (
    <div className="deck" aria-roledescription="carousel" aria-label="Postcards from the menu">
      <div className="deck__stage">
        <span className="deck__sheet deck__sheet--a" aria-hidden="true" />
        <span className="deck__sheet deck__sheet--b" aria-hidden="true" />
        <div className="postcard" key={card.slug}>
          {flipped ? (
            <div className="postcard__back">
              <p className="eyebrow">{card.from ? `From ${card.from}` : 'Postcard'}</p>
              <h2 className="postcard__title">{card.name}</h2>
              <p>{card.hook}</p>
              <p className="meta">{card.taste}</p>
              {card.howToEat ? <p className="meta">{card.howToEat}</p> : null}
              {!card.approved ? (
                <p className="meta tbd">Draft: story not checked yet.</p>
              ) : null}
              <div className="postcard__links">
                <Link href={`/menu/${card.slug}`}>See it on the menu</Link>
                {card.fromSlug ? (
                  <Link href={`/world/${card.fromSlug}`}>All of {card.from}</Link>
                ) : null}
              </div>
              <button
                type="button"
                className="postcard__flip"
                onClick={() => setFlipped(false)}
              >
                Turn it over
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="postcard__front"
              onClick={() => setFlipped(true)}
              aria-label={`Read the story of ${card.name}`}
            >
              <img src={card.image} alt={card.imageAlt} />
              <span className="postcard__caption">
                <span className="postcard__name">{card.name}</span>
                <span className="postcard__cue">Read the story</span>
              </span>
            </button>
          )}
        </div>
      </div>
      <div className="deck__controls">
        <button type="button" className="circle" onClick={() => go(-1)} aria-label="Previous postcard">
          &lsaquo;
        </button>
        <span className="meta" aria-live="polite">
          Postcard {i + 1} of {cards.length}
        </span>
        <button type="button" className="circle" onClick={() => go(1)} aria-label="Next postcard">
          &rsaquo;
        </button>
      </div>
    </div>
  );
}
