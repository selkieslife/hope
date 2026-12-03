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

/**
 * A product photograph, or a plain plate standing in until it is shot.
 *
 * Width and height come from content/image-manifest.json where known, so the
 * browser reserves the space before the file arrives. Off-screen photos load
 * lazily; pass `priority` for the one photo a page opens on.
 */
export function Plate({
  src,
  image,
  alt,
  width,
  height,
  srcSet,
  position,
  sizes,
  wide = false,
  priority = false,
}: {
  src?: string;
  /** Older name for `src`, kept so existing call sites read the same. */
  image?: string;
  alt?: string;
  width?: number;
  height?: number;
  srcSet?: string;
  position?: string;
  sizes?: string;
  wide?: boolean;
  priority?: boolean;
}) {
  const className = wide ? 'plate plate--wide' : 'plate';
  const url = src ?? image;
  if (url)
    return (
      <img
        className={className}
        src={url}
        alt={alt ?? ''}
        width={width}
        height={height}
        srcSet={srcSet}
        sizes={srcSet ? sizes ?? (wide ? '(max-width: 30rem) 100vw, 26rem' : '5rem') : undefined}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        style={position ? { objectPosition: position } : undefined}
      />
    );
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
        <Plate
          src={item.image}
          alt={item.imageAlt}
          width={item.imageWidth}
          height={item.imageHeight}
          srcSet={item.imageSrcSet}
          position={item.imagePosition}
        />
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
