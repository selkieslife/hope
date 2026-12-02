'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { enterCafeMode } from '@/lib/mode';
import { analyticsConfig } from '@/lib/analytics/config';
import { captureHop, type QrPlacement } from '@/lib/analytics/attribution';

/**
 * What every printed code actually points at.
 *
 * Codes resolve through /t, /q and /m rather than straight at a page, so a
 * table can change country and an item can be renamed or retired without
 * anyone reprinting a tag. The hop also puts the site into cafe mode and
 * records which placement the scan came from, which is what makes scans
 * countable by table and by tag in the scorecard.
 *
 * The hop is invisible: by the time the page paints, the redirect is away.
 */
export function QrLanding({
  to,
  table,
  label,
  placement,
  qrRef,
}: {
  to: string;
  table?: string;
  label: string;
  /** Which printed code this is, for scan attribution. */
  placement: QrPlacement;
  /** Table id or product slug. */
  qrRef?: string;
}) {
  const router = useRouter();

  useEffect(() => {
    enterCafeMode(table);
    // The hop is not a page view; carry the scan's campaign to the
    // destination's page_view instead (lib/analytics/attribution.ts).
    if (analyticsConfig.enabled) captureHop(window.location.search, placement, qrRef);
    router.replace(to);
  }, [router, to, table, placement, qrRef]);

  return (
    <section className="section wrap">
      <p className="eyebrow">Selkie&rsquo;s</p>
      <h1>{label}</h1>
      <p className="lede">Opening&hellip;</p>
      <p>
        <a className="btn" href={to}>
          Continue
        </a>
      </p>
    </section>
  );
}
