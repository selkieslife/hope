import Link from 'next/link';
import type { MenuRowItem } from '@/lib/types';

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
export function MenuRow({ item }: { item: MenuRowItem }) {
  return (
    <li className="row">
      <Link href={`/menu/${item.slug}`}>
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

export function MenuRows({ items }: { items: MenuRowItem[] }) {
  return (
    <ul className="rows">
      {items.map((item) => (
        <MenuRow key={item.slug} item={item} />
      ))}
    </ul>
  );
}

/**
 * The fact-check gate made visible.
 *
 * A story or country page without a named approver and a date still renders,
 * but says so. An unchecked historical claim in front of a guest who knows
 * the subject is expensive for a premium brand, and a silent draft is how
 * that happens.
 */
export function DraftNotice({ what }: { what: string }) {
  return (
    <p className="draft">
      <strong>Draft.</strong> This {what} has not been checked and approved
      yet. Sources are listed at the foot of the page.
    </p>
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
