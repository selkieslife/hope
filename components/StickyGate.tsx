'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';

/**
 * One bottom bar per page. Routes that carry their own quick actions (the
 * cake page) hide the site-wide bar; everything else keeps it.
 */
export function StickyGate({ children }: { children: ReactNode }) {
  const path = usePathname() ?? '';
  if (/^\/cakes(\/|$)/.test(path)) return null;
  return <>{children}</>;
}
