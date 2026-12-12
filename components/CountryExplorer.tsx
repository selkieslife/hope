'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { trackClick, trackExposure } from '@/lib/analytics/attrs';
import { categoryValue, countryValue } from '@/lib/analytics/schema';

export interface CountryCard {
  slug: string;
  name: string;
  category: string;
  hook: string;
  taste?: string;
  /** Standard product photo, when one exists. Cards without one stay text-only. */
  image?: string;
  imageAlt?: string;
  imageWidth?: number;
  imageHeight?: number;
  imageSrcSet?: string;
  imagePosition?: string;
}

export interface CountryEntry {
  slug: string;
  name: string;
  cards: CountryCard[];
}

/**
 * "Where to next?": a scrollable row of country names, flanked by a pair of
 * round prev/next buttons that page the row — the explicit, discoverable
 * affordance for "there are more of these" that a hidden scrollbar alone
 * doesn't give. Below it, up to three postcards for whichever country is
 * selected.
 *
 * Picking a country stamps it — right there in the row, on the pill itself:
 * a rotated ink ring and a small pin mark, not a separate badge off to the
 * side. Only the one you chose gets it, never a row of stamps for all of
 * them (that would be noise, not a gesture).
 *
 * Each postcard is a small flip, not a navigation: front is place, category
 * and name; back is the story's hook and taste. Facts only — no price, no
 * stock claim. Content is passed in as plain data for the same reason as
 * PostcardDeck: no content-loader import in a client component.
 */
export function CountryExplorer({
  countries,
  initial,
}: {
  countries: CountryEntry[];
  /** Selected on a fresh visit; a valid ?country= deep link wins over it. */
  initial?: string;
}) {
  const fallback =
    countries.find((c) => c.slug === initial)?.slug ?? countries[0]?.slug ?? '';
  const [active, setActive] = useState(fallback);
  const country = countries.find((c) => c.slug === active) ?? countries[0];
  const scrollerRef = useRef<HTMLDivElement>(null);

  // A shared link such as /?country=italy opens on that country. Read after
  // mount so the static HTML stays identical for everyone; unknown values are
  // ignored rather than guessed at.
  useEffect(() => {
    const asked = new URLSearchParams(window.location.search).get('country');
    if (asked && asked !== fallback && countries.some((c) => c.slug === asked)) {
      setActive(asked);
      const pill = scrollerRef.current?.querySelector<HTMLElement>(`[data-country="${asked}"]`);
      pill?.scrollIntoView({ block: 'nearest', inline: 'center' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const page = (dir: number) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' });
  };

  return (
    <div className="atlas">
      <div className="places-row">
        <button
          type="button"
          className="places-nav"
          onClick={() => page(-1)}
          aria-label="Scroll countries left"
        >
          &lsaquo;
        </button>
        <div className="places-scroll">
          <div className="places" ref={scrollerRef} role="group" aria-label="Choose a country">
            {countries.map((c) => (
              <button
                key={c.slug}
                type="button"
                aria-pressed={c.slug === active}
                data-country={c.slug}
                onClick={() => setActive(c.slug)}
                {...(c.slug === active
                  ? {}
                  : trackClick('country_select', {
                      selected_country: countryValue(c.slug)!,
                      previous_country: countryValue(active),
                      source_section: 'home_country_explorer',
                    }))}
              >
                {c.slug === active ? <PinMark className="places-pin" /> : null}
                {c.name}
              </button>
            ))}
          </div>
        </div>
        <button
          type="button"
          className="places-nav"
          onClick={() => page(1)}
          aria-label="Scroll countries right"
        >
          &rsaquo;
        </button>
      </div>

      {country ? (
        <div aria-live="polite">
          <div className={`postgrid postgrid--n${Math.min(country.cards.length, 3)}`}>
            {country.cards.map((card, idx) => (
              <PostcardTile
                key={card.slug}
                card={card}
                place={country.name}
                countrySlug={country.slug}
                position={idx + 1}
                tint={idx % 3}
              />
            ))}
          </div>
          <p className="meta">
            <Link href={`/menu/?view=country#${country.slug}`}>
              See {country.name} on the World Menu →
            </Link>
            {' · '}
            <Link href={`/world/${country.slug}`}>More about {country.name} →</Link>
          </p>
        </div>
      ) : null}
    </div>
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
  countrySlug,
  position,
  tint,
}: {
  card: CountryCard;
  place: string;
  countrySlug: string;
  position: number;
  tint: number;
}) {
  const [flipped, setFlipped] = useState(false);
  const product = {
    product_id: card.slug,
    product_name: card.name,
    product_country: countryValue(countrySlug),
    category: categoryValue(card.category),
    list_id: 'home_country_explorer' as const,
    list_position: position,
    source_section: 'home_country_explorer' as const,
  };
  return (
    <article className="postal" {...trackExposure('product_impression', product)}>
      {flipped ? (
        <div className="reply">
          <p className="eyebrow">
            {place} &middot; {card.category}
          </p>
          <h3>{card.name}</h3>
          <p>{card.hook}</p>
          {card.taste ? <p className="meta">{card.taste}</p> : null}
          <Link className="reply__link" href={`/menu/${card.slug}`}>
            See it on the menu →
          </Link>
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
          {...trackClick('product_open', { ...product, interaction_type: 'expand' })}
        >
          {card.image ? (
            <img
              className="plate postal__photo"
              src={card.image}
              alt={card.imageAlt ?? ''}
              width={card.imageWidth}
              height={card.imageHeight}
              srcSet={card.imageSrcSet}
              sizes={card.imageSrcSet ? '9rem' : undefined}
              loading="lazy"
              decoding="async"
              style={card.imagePosition ? { objectPosition: card.imagePosition } : undefined}
            />
          ) : null}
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
