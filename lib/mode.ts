/**
 * In-cafe mode (DEC W-12).
 *
 * Scanning any QR in the shop — table, name tag, menu card — puts the site
 * into cafe mode for three hours. No login, no account, nothing stored about
 * the person; just a timestamp in their own browser.
 *
 * It is done client-side on purpose. It keeps the whole site statically
 * hostable (fast, cheap, no server to fall over on a Saturday night), and the
 * inline script below runs before first paint, so a guest never sees the
 * outside-mode layout flash before the cafe layout replaces it.
 *
 * What changes between modes is the framing — the sticky bar, which menu view
 * opens first, how much of a story is shown. The content itself does not.
 */

export const MODE_KEY = 'selkies.cafe.until';
export const TABLE_KEY = 'selkies.cafe.table';

/** Three hours is about one long sitting. */
export const CAFE_MODE_MS = 3 * 60 * 60 * 1000;

/**
 * Runs in <head> before paint. Kept deliberately small and dependency-free:
 * it reads one timestamp and sets one attribute.
 */
export const modeBootstrapScript = `
(function () {
  try {
    var until = parseInt(localStorage.getItem('${MODE_KEY}') || '0', 10);
    var el = document.documentElement;
    if (until && Date.now() < until) {
      el.setAttribute('data-mode', 'cafe');
      var t = localStorage.getItem('${TABLE_KEY}');
      if (t) el.setAttribute('data-table', t);
    } else {
      el.setAttribute('data-mode', 'outside');
    }
  } catch (e) {
    document.documentElement.setAttribute('data-mode', 'outside');
  }
})();
`.trim();

/** Called by the QR landing pages. */
export function enterCafeMode(table?: string): void {
  try {
    localStorage.setItem(MODE_KEY, String(Date.now() + CAFE_MODE_MS));
    if (table) localStorage.setItem(TABLE_KEY, table);
    document.documentElement.setAttribute('data-mode', 'cafe');
    if (table) document.documentElement.setAttribute('data-table', table);
  } catch {
    /* private browsing: the site still works, it just stays in outside mode */
  }
}

export function leaveCafeMode(): void {
  try {
    localStorage.removeItem(MODE_KEY);
    localStorage.removeItem(TABLE_KEY);
    document.documentElement.setAttribute('data-mode', 'outside');
    document.documentElement.removeAttribute('data-table');
  } catch {
    /* ignore */
  }
}

export function currentTable(): string | null {
  try {
    const until = parseInt(localStorage.getItem(MODE_KEY) ?? '0', 10);
    if (!until || Date.now() >= until) return null;
    return localStorage.getItem(TABLE_KEY);
  } catch {
    return null;
  }
}
