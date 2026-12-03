/**
 * Staff and test traffic.
 *
 * The café's Wi-Fi is shared with guests, so excluding its IP would delete
 * real customers. Instead a staff or test browser marks itself:
 *
 *   https://www.selkies.in/?selkies_internal=on    this browser is staff/test
 *   https://www.selkies.in/?selkies_internal=off   back to normal
 *   https://www.selkies.in/?selkies_debug=on       GA4 DebugView for this tab
 *
 * "internal" is stored in this browser only and adds traffic_type=internal to
 * every event; GA4's Internal traffic data filter (started in Testing) then
 * removes it. Neither switch identifies anyone, and both parameters are
 * stripped from page_location by the URL allowlist.
 */

export const INTERNAL_KEY = 'selkies.analytics.internal';
export const DEBUG_KEY = 'selkies.analytics.debug';

export interface Flags {
  internal: boolean;
  debug: boolean;
}

export function applyFlagParams(search: string): void {
  let params: URLSearchParams;
  try {
    params = new URLSearchParams(search);
  } catch {
    return;
  }
  const internal = params.get('selkies_internal');
  const debug = params.get('selkies_debug');
  try {
    if (internal === 'on') window.localStorage.setItem(INTERNAL_KEY, '1');
    if (internal === 'off') window.localStorage.removeItem(INTERNAL_KEY);
    if (debug === 'on') window.sessionStorage.setItem(DEBUG_KEY, '1');
    if (debug === 'off') window.sessionStorage.removeItem(DEBUG_KEY);
  } catch {
    /* storage unavailable: flags simply stay off */
  }
}

export function readFlags(): Flags {
  try {
    return {
      internal: window.localStorage.getItem(INTERNAL_KEY) === '1',
      debug: window.sessionStorage.getItem(DEBUG_KEY) === '1',
    };
  } catch {
    return { internal: false, debug: false };
  }
}
