'use client';

import { useEffect, useState } from 'react';
import { site } from '@/lib/site';

/**
 * "Today (Friday): 8:30am – 1am", worked out in India time on the guest's device.
 * Renders nothing on the server, so the static HTML never states a day that
 * may be wrong by the time it's read.
 */
export function TodayHours() {
  const [line, setLine] = useState<string | null>(null);

  useEffect(() => {
    const day = new Intl.DateTimeFormat('en-GB', {
      weekday: 'long',
      timeZone: 'Asia/Kolkata',
    }).format(new Date());
    const today = site.hours.find((h) => (h.days as readonly string[]).includes(day));
    if (today) setLine(`Today (${day}): ${today.label}`);
  }, []);

  if (!line) return null;
  return <p className="visit-block__today">{line}</p>;
}
