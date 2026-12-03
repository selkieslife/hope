'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { CravingProfile, MenuRowItem } from '@/lib/types';
import { MenuRows } from './Bits';
import { trackClick } from '@/lib/analytics/attrs';
import { categoryValue, type FilterValue } from '@/lib/analytics/schema';

/**
 * A filter button fires menu_filter_select only when it changes something:
 * the already-selected option carries no tracking attribute.
 */
function filterAttrs(
  type: 'menu_view' | 'taste_profile',
  value: FilterValue,
  selected: boolean,
) {
  if (selected) return {};
  return trackClick('menu_filter_select', {
    filter_type: type,
    filter_value: value,
    source_section: type === 'menu_view' ? 'menu_view_toggle' : 'menu_taste_filter',
  });
}

export interface CountryGroup {
  slug: string;
  name: string;
  hook: string;
  items: MenuRowItem[];
}

export interface CravingGroup {
  key: string;
  label: string;
  /** Rows carry their taste profiles so filtering needs no second lookup. */
  items: (MenuRowItem & { profile: CravingProfile[] })[];
}

type View = 'country' | 'craving';

/**
 * The World Menu, in two views over one set of items.
 *
 * Which view opens first depends on the door the visitor came through,
 * because they are asking different questions. Someone outside is working out
 * what this place is, so the countries lead. Someone sitting at a table has
 * already decided to be here and is asking what to order, so cravings lead.
 *
 * The toggle is always there; the default is only a guess at the question.
 */
export function MenuViews({
  countries,
  cravings,
  others = [],
}: {
  countries: CountryGroup[];
  cravings: CravingGroup[];
  /**
   * Items with no country of origin (most coffee and drinks). Listed under
   * the countries so every dish is one plain link from /menu/ in the default
   * view too, not only behind the craving toggle.
   */
  others?: { key: string; label: string; items: MenuRowItem[] }[];
}) {
  // The server-rendered HTML has to match the first client render, so both
  // start on the outside default and the effect corrects it. The swap happens
  // in the first frame, before anyone has scrolled.
  const [view, setView] = useState<View>('country');
  const [profile, setProfile] = useState<string>('all');

  useEffect(() => {
    // A link to one country's section (/menu/?view=country#japan) must land
    // on the country view, whichever door the visitor came through.
    const hash = window.location.hash.slice(1);
    if (hash && countries.some((c) => c.slug === hash)) {
      setView('country');
      return;
    }
    const asked = new URLSearchParams(window.location.search).get('view');
    if (asked === 'craving' || asked === 'country') {
      setView(asked);
      return;
    }
    if (document.documentElement.getAttribute('data-mode') === 'cafe') {
      setView('craving');
    }
  }, []);

  return (
    <>
      <div className="views" role="group" aria-label="Menu view">
        <button
          type="button"
          aria-pressed={view === 'country'}
          onClick={() => setView('country')}
          {...filterAttrs('menu_view', 'country', view === 'country')}
        >
          By country
        </button>
        <button
          type="button"
          aria-pressed={view === 'craving'}
          onClick={() => setView('craving')}
          {...filterAttrs('menu_view', 'craving', view === 'craving')}
        >
          By craving
        </button>
      </div>

      {view === 'country' ? (
        <CountryView countries={countries} others={others} />
      ) : (
        <CravingView cravings={cravings} profile={profile} onProfile={setProfile} />
      )}
    </>
  );
}

function CountryView({
  countries,
  others,
}: {
  countries: CountryGroup[];
  others: { key: string; label: string; items: MenuRowItem[] }[];
}) {
  return (
    <div>
      {others.length ? (
        <nav className="views" aria-label="Jump to" style={{ flexWrap: 'wrap' }}>
          {others.map((group) => {
            const category = categoryValue(group.label);
            return (
              <a
                key={group.key}
                href={`#${group.key}`}
                {...(category
                  ? trackClick('category_select', {
                      category,
                      source_section: 'menu_jump_links',
                    })
                  : {})}
              >
                {group.label}
              </a>
            );
          })}
        </nav>
      ) : null}
      {countries.map((country) => (
        <section className="craving-group country-group" id={country.slug} key={country.slug}>
          <h2>
            <Link href={`/world/${country.slug}`} style={{ textDecoration: 'none' }}>
              {country.name}
            </Link>
          </h2>
          <p className="lede" style={{ fontSize: '1rem' }}>
            {country.hook}
          </p>
          <MenuRows
            items={country.items}
            list={{ id: 'menu_by_country', section: 'menu_by_country' }}
          />
        </section>
      ))}
      {others.map((group) =>
        group.items.length ? (
          <section className="craving-group" id={group.key} key={group.key}>
            <h2>{group.label}</h2>
            <MenuRows items={group.items} list={{ id: 'menu_other', section: 'menu_other' }} />
          </section>
        ) : null,
      )}
    </div>
  );
}

/**
 * "By craving" is the in-cafe decision tool: two questions and a short list,
 * rather than a long menu to read standing up. It filters what is on the
 * menu. It says nothing about what is on the counter right now, because
 * nothing backs that claim yet.
 */
function CravingView({
  cravings,
  profile,
  onProfile,
}: {
  cravings: CravingGroup[];
  profile: string;
  onProfile: (p: string) => void;
}) {
  const profiles = [
    { key: 'all', label: 'Anything' },
    { key: 'light', label: 'Light' },
    { key: 'rich', label: 'Rich' },
    { key: 'fruity', label: 'Fruity' },
  ];

  return (
    <div>
      <p className="eyebrow">Narrow it down</p>
      <div className="views" style={{ marginTop: 0 }} role="group" aria-label="Taste">
        {profiles.map((p) => (
          <button
            key={p.key}
            type="button"
            aria-pressed={profile === p.key}
            onClick={() => onProfile(p.key)}
            {...filterAttrs('taste_profile', p.key as FilterValue, profile === p.key)}
          >
            {p.label}
          </button>
        ))}
      </div>

      {cravings.map((group) => {
        const items =
          profile === 'all'
            ? group.items
            : group.items.filter((i) =>
                i.profile.includes(profile as CravingProfile),
              );
        if (!items.length) return null;
        return (
          <section className="craving-group" key={group.key}>
            <h2>{group.label}</h2>
            <MenuRows items={items} list={{ id: 'menu_by_craving', section: 'menu_by_craving' }} />
          </section>
        );
      })}

      <p className="meta" style={{ marginTop: '2rem' }}>
        Out of something? Ask us what&rsquo;s fresh today.
      </p>
    </div>
  );
}
