/**
 * Exposure measurement for product_impression and section_view.
 *
 * Qualification rule (our own thresholds, not an industry standard):
 *   an element qualifies while  intersectionRatio >= 0.5
 *                           OR  its visible height >= 50% of the viewport height
 *   and it counts once it has qualified CONTINUOUSLY for 1000 ms while the
 *   document is visible.
 *
 * For a product card (smaller than half a screen) that reduces to "half the
 * card on screen". For a long section that can never be 50% visible on a
 * phone, it means "the section fills at least half the screen".
 *
 * Elements that are display:none (the other country, the cafe-only layer when
 * outside, the hidden sticky bar) never intersect, so they never count.
 *
 * Dedupe: once per (event, identity, list) per page-view instance. The
 * identity is product_id or section_id. A remount, re-render, view toggle or
 * re-scroll inside the same page view does not create another event; a new
 * page_view (real route change) starts a new instance.
 *
 * The class takes its browser dependencies as arguments so tests can drive it
 * with a fake clock and fake IntersectionObserver.
 */

export const DWELL_MS = 1000;
export const RATIO = 0.5;
export const VIEWPORT_SHARE = 0.5;

export interface ExposureEntry {
  target: Element;
  isIntersecting: boolean;
  intersectionRatio: number;
  intersectionRect: { height: number };
  rootBounds: { height: number } | null;
}

export interface ExposureDeps {
  setTimeout: (fn: () => void, ms: number) => unknown;
  clearTimeout: (id: unknown) => void;
  isDocumentVisible: () => boolean;
  viewportHeight: () => number;
  /** Identity of the element (event|id|list) or null if it has none. */
  keyOf: (el: Element) => string | null;
  /** Called once per qualified exposure. */
  emit: (el: Element) => void;
}

interface State {
  key: string;
  qualified: boolean;
  timer: unknown;
}

export function qualifies(e: ExposureEntry, viewportHeight: number): boolean {
  if (!e.isIntersecting) return false;
  if (e.intersectionRatio >= RATIO) return true;
  const vh = e.rootBounds?.height || viewportHeight;
  return vh > 0 && e.intersectionRect.height / vh >= VIEWPORT_SHARE;
}

export class ExposureTracker {
  private states = new Map<Element, State>();
  private sent = new Set<string>();
  private instance = 0;

  constructor(private deps: ExposureDeps) {}

  /** A new page view instance: everything may count again. */
  newPageView(): void {
    this.instance += 1;
    this.sent.clear();
    for (const [el, s] of this.states) {
      this.stop(s);
      if (s.qualified) this.start(el, s);
    }
  }

  get pageViewInstance(): number {
    return this.instance;
  }

  /** Begin tracking an element (idempotent). */
  add(el: Element): void {
    const key = this.deps.keyOf(el);
    if (!key) return;
    const existing = this.states.get(el);
    if (existing && existing.key === key) return;
    if (existing) this.stop(existing);
    this.states.set(el, { key, qualified: false, timer: null });
  }

  /** Stop tracking an element (unmounted or no longer marked). */
  remove(el: Element): void {
    const s = this.states.get(el);
    if (!s) return;
    this.stop(s);
    this.states.delete(el);
  }

  /** The element's identity changed (same node, different product). */
  refresh(el: Element): void {
    const s = this.states.get(el);
    const key = this.deps.keyOf(el);
    if (!s) {
      if (key) this.add(el);
      return;
    }
    if (!key) {
      this.remove(el);
      return;
    }
    if (s.key !== key) {
      this.stop(s);
      s.key = key;
      if (s.qualified) this.start(el, s);
    }
  }

  tracked(): Element[] {
    return [...this.states.keys()];
  }

  onEntries(entries: ExposureEntry[]): void {
    for (const entry of entries) {
      const s = this.states.get(entry.target);
      if (!s) continue;
      const q = qualifies(entry, this.deps.viewportHeight());
      if (q === s.qualified) continue;
      s.qualified = q;
      if (q) this.start(entry.target, s);
      else this.stop(s);
    }
  }

  onVisibilityChange(): void {
    const visible = this.deps.isDocumentVisible();
    for (const [el, s] of this.states) {
      if (!visible) this.stop(s);
      else if (s.qualified) this.start(el, s);
    }
  }

  dispose(): void {
    for (const s of this.states.values()) this.stop(s);
    this.states.clear();
  }

  private dedupeKey(s: State): string {
    return `${this.instance}|${s.key}`;
  }

  private start(el: Element, s: State): void {
    if (s.timer !== null) return;
    if (!this.deps.isDocumentVisible()) return;
    if (this.sent.has(this.dedupeKey(s))) return;
    const startedFor = s.key;
    s.timer = this.deps.setTimeout(() => {
      s.timer = null;
      // Same element, same identity, still qualified, still visible.
      if (!this.states.has(el) || s.key !== startedFor || !s.qualified) return;
      if (!this.deps.isDocumentVisible()) return;
      const dk = this.dedupeKey(s);
      if (this.sent.has(dk)) return;
      this.sent.add(dk);
      this.deps.emit(el);
    }, DWELL_MS);
  }

  private stop(s: State): void {
    if (s.timer !== null) {
      this.deps.clearTimeout(s.timer);
      s.timer = null;
    }
  }
}
