import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ExposureTracker, qualifies, type ExposureEntry } from '@/lib/analytics/exposure';

function entry(target: Element, ratio: number, visibleHeight = 0, vh = 800): ExposureEntry {
  return {
    target,
    isIntersecting: ratio > 0 || visibleHeight > 0,
    intersectionRatio: ratio,
    intersectionRect: { height: visibleHeight },
    rootBounds: { height: vh },
  };
}

function card(id: string, list = 'menu_by_country'): Element {
  const el = document.createElement('li');
  el.setAttribute('data-impression', 'product_impression');
  el.setAttribute('data-track-product-id', id);
  el.setAttribute('data-track-list-id', list);
  return el;
}

describe('qualification rule', () => {
  it('needs half the element, or half the viewport for large sections', () => {
    const el = document.createElement('div');
    expect(qualifies(entry(el, 0.49), 800)).toBe(false);
    expect(qualifies(entry(el, 0.5), 800)).toBe(true);
    // a 3000px section showing 450px of an 800px screen: 15% of itself, 56% of the screen
    expect(qualifies(entry(el, 0.15, 450), 800)).toBe(true);
    expect(qualifies(entry(el, 0.1, 300), 800)).toBe(false);
    expect(qualifies({ ...entry(el, 0), isIntersecting: false }, 800)).toBe(false);
  });
});

describe('ExposureTracker', () => {
  let visible: boolean;
  let emitted: string[];
  let t: ExposureTracker;

  beforeEach(() => {
    vi.useFakeTimers();
    visible = true;
    emitted = [];
    t = new ExposureTracker({
      setTimeout: (fn, ms) => setTimeout(fn, ms),
      clearTimeout: (id) => clearTimeout(id as ReturnType<typeof setTimeout>),
      isDocumentVisible: () => visible,
      viewportHeight: () => 800,
      keyOf: (el) => {
        const id = el.getAttribute('data-track-product-id');
        return id ? `product_impression|${id}|${el.getAttribute('data-track-list-id')}` : null;
      },
      emit: (el) => emitted.push(el.getAttribute('data-track-product-id')!),
    });
    t.newPageView();
  });

  it('does not count short visibility', () => {
    const el = card('tiramisu');
    t.add(el);
    t.onEntries([entry(el, 1)]);
    vi.advanceTimersByTime(900);
    t.onEntries([entry(el, 0.2)]);
    vi.advanceTimersByTime(2000);
    expect(emitted).toEqual([]);
  });

  it('counts once after 1s continuous, then never again in the same page view', () => {
    const el = card('tiramisu');
    t.add(el);
    t.onEntries([entry(el, 0.6)]);
    vi.advanceTimersByTime(1000);
    expect(emitted).toEqual(['tiramisu']);
    t.onEntries([entry(el, 0)]);
    t.onEntries([entry(el, 1)]);
    vi.advanceTimersByTime(5000);
    expect(emitted).toEqual(['tiramisu']);
  });

  it('does not duplicate when a re-render replaces the element', () => {
    const a = card('tiramisu');
    t.add(a);
    t.onEntries([entry(a, 1)]);
    vi.advanceTimersByTime(1000);
    t.remove(a);
    const b = card('tiramisu');
    t.add(b);
    t.onEntries([entry(b, 1)]);
    vi.advanceTimersByTime(1000);
    expect(emitted).toEqual(['tiramisu']);
  });

  it('counts the same product separately in a different list', () => {
    const a = card('tiramisu', 'menu_by_country');
    const b = card('tiramisu', 'menu_by_craving');
    t.add(a);
    t.add(b);
    t.onEntries([entry(a, 1), entry(b, 1)]);
    vi.advanceTimersByTime(1000);
    expect(emitted).toEqual(['tiramisu', 'tiramisu']);
  });

  it('does not accrue dwell while the tab is hidden', () => {
    const el = card('tiramisu');
    t.add(el);
    t.onEntries([entry(el, 1)]);
    vi.advanceTimersByTime(600);
    visible = false;
    t.onVisibilityChange();
    vi.advanceTimersByTime(5000);
    expect(emitted).toEqual([]);
    visible = true;
    t.onVisibilityChange();
    vi.advanceTimersByTime(999);
    expect(emitted).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(emitted).toEqual(['tiramisu']);
  });

  it('never counts elements that never intersect (hidden panels)', () => {
    const el = card('tiramisu');
    t.add(el);
    t.onEntries([{ ...entry(el, 0), isIntersecting: false }]);
    vi.advanceTimersByTime(5000);
    expect(emitted).toEqual([]);
  });

  it('a new page view allows a new impression', () => {
    const el = card('tiramisu');
    t.add(el);
    t.onEntries([entry(el, 1)]);
    vi.advanceTimersByTime(1000);
    t.newPageView();
    vi.advanceTimersByTime(1000);
    expect(emitted).toEqual(['tiramisu', 'tiramisu']);
  });

  it('re-keys a reused node instead of crediting the old product', () => {
    const el = card('tiramisu');
    t.add(el);
    t.onEntries([entry(el, 1)]);
    vi.advanceTimersByTime(500);
    el.setAttribute('data-track-product-id', 'rigo-jancsi');
    t.refresh(el);
    vi.advanceTimersByTime(999);
    expect(emitted).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(emitted).toEqual(['rigo-jancsi']);
  });

  it('cleans up timers on removal and dispose', () => {
    const el = card('tiramisu');
    t.add(el);
    t.onEntries([entry(el, 1)]);
    t.remove(el);
    vi.advanceTimersByTime(5000);
    const el2 = card('espresso');
    t.add(el2);
    t.onEntries([entry(el2, 1)]);
    t.dispose();
    vi.advanceTimersByTime(5000);
    expect(emitted).toEqual([]);
    expect(t.tracked()).toEqual([]);
  });
});
