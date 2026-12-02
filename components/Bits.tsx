import Link from 'next/link';
import type { MenuRowItem } from '@/lib/types';
import { trackProductCard } from '@/lib/analytics/attrs';
import {
  categoryValue,
  countryValue,
  type ListId,
  type SourceSection,
} from '@/lib/analytics/schema';

/** Which product collection a row belongs to, for impressions and opens. */
export interface ListContext {
  id: ListId;
  section: SourceSection;
}

/**
 * Presentational pieces only.
 *
 * Nothing here imports the content loader. The loader reads Markdown off
 * disk, so importing it from a component that also renders inside the
 * client-side menu view would drag `node:fs` into the browser bundle. Server
 * pages resolve content and pass plain data down.
 */

/** Stands in for a photograph until the real one is shot. */
export function Plate({
  image,
  alt,
  wide = false,
}: {
  image?: string;
  alt?: string;
  wide?: boolean;
}) {
  const className = wide ? 'plate plate--wide' : 'plate';
  if (image) return <img className={className} src={image} alt={alt ?? ''} />;
  return (
    <div className={className} aria-hidden="true">
      photo
    </div>
  );
}

/**
 * A menu row. Every item links to its permanent address — never a
 * country-nested one, so an item with several influences, or none, still has
 * one page that Google indexes once.
 */
export function MenuRow({
  item,
  list,
  position,
}: {
  item: MenuRowItem;
  list?: ListContext;
  position?: number;
}) {
  const attrs =
    list && position
      ? trackProductCard({
          product_id: item.slug,
          product_name: item.name,
          product_country: countryValue(item.countrySlug),
          category: categoryValue(item.category),
          list_id: list.id,
          list_position: position,
          source_section: list.section,
          interaction_type: 'detail_page',
        })
      : {};
  return (
    <li className="row">
      <Link href={`/menu/${item.slug}`} {...attrs}>
        <Plate image={item.image} alt={item.imageAlt} />
        <div>
          <div className="row__name">{item.name}</div>
          <p className="row__blurb">{item.line}</p>
          {item.from ? <p className="row__from">{item.from}</p> : null}
        </div>
      </Link>
    </li>
  );
}

export function MenuRows({ items, list }: { items: MenuRowItem[]; list?: ListContext }) {
  return (
    <ul className="rows">
      {items.map((item, i) => (
        <MenuRow key={item.slug} item={item} list={list} position={i + 1} />
      ))}
    </ul>
  );
}

export function Sources({ items }: { items: string[] }) {
  if (!items.length) return null;
  return (
    <div className="sources">
      <strong>Sources</strong>
      <ul>
        {items.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
    </div>
  );
}

export function Prose({ paragraphs }: { paragraphs: string[] }) {
  return (
    <>
      {paragraphs.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </>
  );
}
