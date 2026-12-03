import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  __resetPageState,
  __setDispatchDeps,
  sendPageView,
  track,
  type Payload,
} from '@/lib/analytics/dispatch';
import { readConfig } from '@/lib/analytics/config';
import { captureHop, captureLanding, peekArrival, qrDefaults } from '@/lib/analytics/attribution';
import { INTERNAL_KEY, applyFlagParams } from '@/lib/analytics/flags';

let pushed: Payload[];
let consent: string;
const enabled = readConfig({ NEXT_PUBLIC_GTM_ID: 'GTM-TEST000' });

/** GTM's data model merges pushes recursively; emulate it for leakage tests. */
function gtmModel(pushes: Payload[]): Record<string, unknown>[] {
  const model: Record<string, unknown> = {};
  return pushes.map((p) => {
    Object.assign(model, p);
    return { ...model };
  });
}

function go(path: string) {
  window.history.pushState({}, '', path);
}

beforeEach(() => {
  pushed = [];
  consent = 'granted';
  __resetPageState();
  window.sessionStorage.clear();
  window.localStorage.clear();
  document.documentElement.setAttribute('data-mode', 'outside');
  document.title = 'Test';
  __setDispatchDeps({ config: enabled, consent: () => consent, push: (p) => pushed.push(p), warn: () => {} });
  go('/');
});

afterEach(() => __setDispatchDeps(null));

const contact = {
  contact_method: 'whatsapp',
  inquiry_type: 'custom_cake',
  cta_id: 'cakes_hero_whatsapp',
  source_section: 'cakes_hero',
};

describe('gating', () => {
  it('sends nothing without consent, and does not queue', () => {
    consent = 'unset';
    expect(track('contact_click', contact)).toBe(false);
    consent = 'denied';
    expect(track('contact_click', contact)).toBe(false);
    consent = 'granted';
    expect(pushed).toEqual([]);
  });

  it('sends nothing when analytics is not configured', () => {
    __setDispatchDeps({ config: readConfig({}), consent: () => 'granted', push: (p) => pushed.push(p) });
    expect(track('contact_click', contact)).toBe(false);
    expect(sendPageView()).toBe(false);
    expect(pushed).toEqual([]);
  });

  it('sends nothing from a host that is not allowed', () => {
    __setDispatchDeps({
      config: readConfig({ NEXT_PUBLIC_GTM_ID: 'GTM-TEST000', NEXT_PUBLIC_ANALYTICS_HOSTS: 'hope-74if.vercel.app' }),
      consent: () => 'granted',
      push: (p) => pushed.push(p),
    });
    expect(track('contact_click', contact)).toBe(false);
  });

  it('drops invalid events entirely', () => {
    expect(track('contact_click', { ...contact, inquiry_type: 'birthday' })).toBe(false);
    expect(pushed).toEqual([]);
  });
});

describe('payload', () => {
  it('adds page context and schema version', () => {
    go('/gifting/corporate/');
    document.documentElement.setAttribute('data-mode', 'cafe');
    track('contact_click', { ...contact, inquiry_type: 'gifting', cta_id: 'gifting_corporate_hero_whatsapp', source_section: 'gifting_corporate_hero' });
    expect(pushed[0]).toMatchObject({
      event: 'contact_click',
      page_type: 'gifting',
      audience_context: 'commercial',
      site_mode: 'cafe',
      schema_version: '1',
    });
  });

  it('does not leak a previous event\'s parameters through the GTM data model', () => {
    go('/menu/');
    track('product_open', {
      product_id: 'tiramisu', interaction_type: 'detail_page', source_section: 'menu_by_country',
      list_id: 'menu_by_country', list_position: 4, category: 'desserts',
    });
    track('directions_click', { cta_id: 'visit_block_directions', source_section: 'visit_block' });
    const [, second] = gtmModel(pushed);
    expect(second.event).toBe('directions_click');
    expect(second.product_id).toBeUndefined();
    expect(second.list_position).toBeUndefined();
    expect(second.category).toBeUndefined();
  });

  it('puts the sanitised current URL on every event', () => {
    go('/menu/?view=craving&phone=9876543210#coffee');
    track('category_select', { category: 'coffee', source_section: 'menu_jump_links' });
    expect(pushed[0].page_location).toBe('https://www.selkies.in/menu/?view=craving');
  });

  it('marks staff browsers as internal traffic', () => {
    applyFlagParams('?selkies_internal=on');
    expect(window.localStorage.getItem(INTERNAL_KEY)).toBe('1');
    track('contact_click', contact);
    expect(pushed[0].traffic_type).toBe('internal');
    applyFlagParams('?selkies_internal=off');
    track('contact_click', contact);
    expect(pushed[1].traffic_type).toBeUndefined();
  });

  it('never contains personal data or raw contact URLs', () => {
    go('/cakes/?utm_source=instagram&phone=9876543210&name=Asha&text=Hi%20my%20cake');
    sendPageView();
    track('contact_click', contact);
    const blob = JSON.stringify(pushed);
    expect(blob).not.toMatch(/9876543210|Asha|wa\.me|tel:|my%20cake|my cake/);
  });
});

describe('page views', () => {
  it('sanitises location and uses the previous page as SPA referrer', () => {
    go('/?utm_source=instagram&utm_medium=social&utm_campaign=always_on&utm_content=bio&secret=1');
    sendPageView();
    go('/menu/');
    sendPageView();
    expect(pushed[0].page_location).toBe(
      'https://www.selkies.in/?utm_source=instagram&utm_medium=social&utm_campaign=always_on&utm_content=bio',
    );
    expect(pushed[1].page_location).toBe('https://www.selkies.in/menu/');
    expect(pushed[1].page_referrer).toBe(pushed[0].page_location);
  });

  it('carries landing attribution to the first page view sent after a late consent, once', () => {
    go('/?utm_source=google&utm_medium=organic&utm_campaign=gbp_profile&utm_content=website_button');
    captureLanding(window.location.search, null);
    consent = 'unset';
    expect(sendPageView()).toBe(false);
    go('/menu/');
    consent = 'granted';
    sendPageView();
    go('/visit/');
    sendPageView();
    expect(pushed[0].page_location).toBe(
      'https://www.selkies.in/menu/?utm_source=google&utm_medium=organic&utm_campaign=gbp_profile&utm_content=website_button',
    );
    expect(pushed[1].page_location).toBe('https://www.selkies.in/visit/');
  });

  it('attributes a QR hop to the destination page view', () => {
    go('/t/03/');
    captureHop(window.location.search, 'table', '03');
    go('/world/hungary/');
    sendPageView();
    expect(pushed[0].page_location).toBe(
      'https://www.selkies.in/world/hungary/?utm_source=cafe&utm_medium=qr&utm_campaign=in_store_menu&utm_content=table_tent&utm_term=table_03',
    );
    expect(peekArrival()).toBeNull();
  });

  it('prefers a printed code\'s own UTMs over the defaults', () => {
    go('/m/?utm_source=packaging&utm_medium=qr&utm_campaign=repeat_visit&utm_content=cake_box');
    captureHop(window.location.search, 'menu');
    go('/menu/?view=craving');
    sendPageView();
    expect(pushed[0].page_location).toBe(
      'https://www.selkies.in/menu/?utm_source=packaging&utm_medium=qr&utm_campaign=repeat_visit&utm_content=cake_box&view=craving',
    );
  });

  it('a hop does not override a page that has its own campaign', () => {
    captureHop('', 'tag', 'tiramisu');
    go('/menu/tiramisu/?utm_source=whatsapp&utm_medium=messaging&utm_campaign=dec_drop');
    sendPageView();
    expect(String(pushed[0].page_location)).toContain('utm_source=whatsapp');
    expect(String(pushed[0].page_location)).not.toContain('cafe');
  });

  it('builds the documented QR defaults', () => {
    expect(qrDefaults('tag', 'japanese-cream-puff')).toContainEqual(['utm_content', 'name_tag']);
    expect(qrDefaults('menu')).not.toContainEqual(expect.arrayContaining(['utm_term']));
  });
});
