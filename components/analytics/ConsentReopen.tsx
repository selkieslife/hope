'use client';

import { useEffect, useState } from 'react';
import { analyticsConfig, hostAllowed } from '@/lib/analytics/config';
import { CONSENT_OPEN_EVENT } from './AnalyticsRoot';

/**
 * Footer link that reopens the analytics choice, so consent can be withdrawn
 * as easily as it was given. Renders nothing where analytics is not active.
 */
export function ConsentReopen() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    try {
      setShow(analyticsConfig.enabled && hostAllowed(analyticsConfig, window.location.hostname));
    } catch {
      setShow(false);
    }
  }, []);

  if (!show) return null;
  return (
    <>
      <br />
      <button
        type="button"
        className="linkish"
        onClick={() => window.dispatchEvent(new Event(CONSENT_OPEN_EVENT))}
      >
        Analytics choices
      </button>
    </>
  );
}
