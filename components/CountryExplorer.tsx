'use client';

import { useState } from 'react';
import Link from 'next/link';

export interface CountryCard {
  slug: string;
  name: string;
  category: string;
  hook: string;
  taste?: string;
}

export interface CountryEntry {
  slug: string;
  name: string;
  cards: CountryCard[];
}

/**
 * "Where to next?": a row of country names plus a native select (so this
 * works with a keyboard, a screen reader and a thumb equally well), and below
 * it up to three postcards for whichever country is selected.
 *
 * Picking a country stamps it -- one mark for the one you chose, not a row of
 * stamps for all of them (that would be noise, not a gesture). The stamp
 * re-plays on every change via `key={active}`, which remounts it and restarts
 * the CSS animation.
 *
 * Each postcard is a small flip, not a navigation: front is place, category
 * and name; back is the story's hook and taste. Facts only -- no price, no
 * stock claim. Content is passed in as plain data for the same reason as
 * PostcardDeck: no content-loader import in a client component.
 */
export function CountryExplorer({ countries }: { countries: CountryEntry[] }) {
  const [active, setActive] = useState(countries[0]?.slug ?? '');
  const country = countries.find((c) => c.slug === active) ?? countries[0];

  return (
    <div className="atlas">
      <div className="places-scroll">
        <div className="places" role="group" aria-label="Choose a country">
          {countries.map((c) => (
            <button
              key={c.slug}
              type="button"
              aria-pressed={c.slug === active}
              onClick={() => setActive(c.slug)}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>
      <label className="places-select">
        Jump to a country ({countries.length} total)
        <select
          aria-label="All countries"
          value={active}
          onChange={(e) => setActive(e.target.value)}
        >
          {countries.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </label>

      {country ? (
        <div aria-live="polite">
          <div className="stamp-wrap">
            <CountryStamp key={country.slug} name={country.name} />
          </div>
          <div className="postgrid">
            {country.cards.map((card, idx) => (
              <PostcardTile key={card.slug} card={card} place={country.name} tint={idx % 3} />
            ))}
          </div>
          <p className="meta">
            <Link href="/menu">See {country.name} on the World Menu →</Link>
            {' · '}
            <Link href={`/world/${country.slug}`}>More about {country.name} →</Link>
          </p>
        </div>
      ) : null}
    </div>
  );
}

/**
 * The one-mark gesture: a round ink stamp for the country just picked. Purely
 * decorative -- the aria-live region on the panel it sits in already
 * announces the change, so this carries no text to a screen reader.
 */
function CountryStamp({ name }: { name: string }) {
  return (
    <span className="country-stamp" aria-hidden="true">
      <PinMark className="country-stamp__pin" />
      <span className="country-stamp__name">{name}</span>
    </span>
  );
}

function PinMark({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="13"
      height="13"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"
        fill="currentColor"
      />
    </svg>
  );
}

const tints = ['ground-pink', 'ground-blue', 'ground-grey'];

function PostcardTile({
  card,
  place,
  tint,
}: {
  card: CountryCard;
  place: string;
  tint: number;
}) {
  const [flipped, setFlipped] = useState(false);
  return (
    <article className="postal">
      {flipped ? (
        <div className="reply">
          <p className="eyebrow">
            {place} &middot; {card.category}
          </p>
          <h3>{card.name}</h3>
          <p>{card.hook}</p>
          {card.taste ? <p className="meta">{card.taste}</p> : null}
          <button type="button" onClick={() => setFlipped(false)}>
            ↶ Front
          </button>
        </div>
      ) : (
        <button
          type="button"
          className={`mail ${tints[tint]}`}
          aria-expanded={false}
          onClick={() => setFlipped(true)}
        >
          <p className="eyebrow">
            {place} &middot; {card.category}
          </p>
          <span className="serif">{card.name}</span>
          <span className="meta">Turn over ↶</span>
        </button>
      )}
    </article>
  );
}
