'use client';

import { useEffect, useState } from 'react';
import { tables } from '@/content/links';

/**
 * The anchor on arrival.
 *
 * A guest scans because something drawn on their table caught their eye, so
 * the page should mention that thing rather than opening on a generic
 * country header. The table numbers and their illustrated details are known
 * at build time, so this is a lookup, not a fetch.
 */
export function TableAnchor({ country }: { country: string }) {
  const [table, setTable] = useState<(typeof tables)[number] | null>(null);

  useEffect(() => {
    try {
      const id = localStorage.getItem('selkies.cafe.table');
      if (!id) return;
      const found = tables.find((t) => t.id === id && t.country === country);
      setTable(found ?? null);
    } catch {
      /* ignore */
    }
  }, [country]);

  if (!table || !table.details.length) return null;

  return (
    <p className="meta only-cafe" style={{ marginTop: '0.75rem' }}>
      Table {table.id}. {capitalise(listed(table.details))} on the table in
      front of you {table.details.length > 1 ? 'belong' : 'belongs'} to this
      page.
    </p>
  );
}

function listed(items: string[]): string {
  if (items.length === 1) return items[0];
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

function capitalise(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
