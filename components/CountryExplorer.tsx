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
 * "Explore a country": a row of country names plus a native select (so this
 * works with a keyboard, a screen reader and a thumb equally well), and below
 * it up to three postcards for whichever country is selected.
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
