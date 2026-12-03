import { describe, expect, it } from 'vitest';
import {
  CTA_IDS,
  EVENTS,
  EVENT_NAMES,
  PARAMS,
  categoryValue,
  countryValue,
  validateEvent,
} from '@/lib/analytics/schema';
import { exposureKey, readParams, trackClick, trackExposure, trackProductCard } from '@/lib/analytics/attrs';
import { audienceFor, isHopRoute, pageTypeFor } from '@/lib/analytics/page';
import { readConfig, gtmScriptUrl } from '@/lib/analytics/config';

describe('event contract', () => {
  it('accepts a valid contact_click', () => {
    const r = validateEvent('contact_click', {
      contact_method: 'whatsapp',
      inquiry_type: 'custom_cake',
      cta_id: 'cakes_hero_whatsapp',
      source_section: 'cakes_hero',
    });
    expect(r.ok).toBe(true);
    expect(r.problems).toEqual([]);
  });

  it('rejects an event missing a required parameter', () => {
    const r = validateEvent('contact_click', {
      contact_method: 'whatsapp',
      cta_id: 'cakes_hero_whatsapp',
      source_section: 'cakes_hero',
    });
    expect(r.ok).toBe(false);
  });

  it('rejects values outside the controlled vocabulary', () => {
    const r = validateEvent('contact_click', {
      contact_method: 'email',
      inquiry_type: 'custom_cake',
      cta_id: 'cakes_hero_whatsapp',
      source_section: 'cakes_hero',
    });
    expect(r.ok).toBe(false);
    expect(r.problems.join()).toMatch(/contact_method/);
  });

  it('drops parameters an event does not allow, keeping the event', () => {
    const r = validateEvent('directions_click', {
      cta_id: 'visit_block_directions',
      source_section: 'visit_block',
      product_id: 'tiramisu',
      link_url: 'https://www.google.com/maps/place/x',
    });
    expect(r.ok).toBe(true);
    expect(r.params).toEqual({ cta_id: 'visit_block_directions', source_section: 'visit_block' });
  });

  it('allows optional context to be missing', () => {
    const r = validateEvent('product_open', {
      product_id: 'tiramisu',
      interaction_type: 'detail_page',
      source_section: 'menu_by_country',
    });
    expect(r.ok).toBe(true);
    expect(r.params.list_id).toBeUndefined();
  });

  it('validates ids, integers and text bounds', () => {
    expect(validateEvent('product_impression', {
      product_id: 'Tiramisu!', list_id: 'menu_by_country', list_position: 1, source_section: 'menu_by_country',
    }).ok).toBe(false);
    expect(validateEvent('product_impression', {
      product_id: 'tiramisu', list_id: 'menu_by_country', list_position: 0, source_section: 'menu_by_country',
    }).ok).toBe(false);
    const long = validateEvent('product_impression', {
      product_id: 'tiramisu', list_id: 'menu_by_country', list_position: '3', source_section: 'menu_by_country',
      product_name: 'x'.repeat(300),
    });
    expect(long.ok).toBe(true);
    expect(long.params.list_position).toBe(3);
    expect(String(long.params.product_name).length).toBe(80);
  });

  it('marks only intent events as proposed key events', () => {
    const keys = EVENT_NAMES.filter((e) => EVENTS[e].keyEvent).sort();
    expect(keys).toEqual(['contact_click', 'directions_click', 'partner_click']);
  });

  it('keeps controlled values lower_snake_case', () => {
    for (const rule of Object.values(PARAMS)) {
      if (rule.kind !== 'enum') continue;
      for (const v of rule.values) expect(v).toMatch(/^[a-z0-9]+(_[a-z0-9]+)*$/);
    }
    for (const id of CTA_IDS) expect(id).toMatch(/^[a-z0-9_]+$/);
    for (const e of EVENT_NAMES) expect(e).toMatch(/^[a-z_]+$/);
  });

  it('normalises country and category values', () => {
    expect(countryValue('south-korea')).toBe('south_korea');
    expect(countryValue(undefined)).toBeUndefined();
    expect(categoryValue('Desserts')).toBe('desserts');
    expect(categoryValue('Other drinks')).toBe('other_drinks');
    expect(categoryValue('Specials')).toBeUndefined();
  });
});

describe('data attributes', () => {
  it('round-trips parameters and omits undefined ones', () => {
    const attrs = trackClick('contact_click', {
      contact_method: 'phone',
      inquiry_type: 'general',
      cta_id: 'footer_phone',
      source_section: 'footer',
      product_id: undefined,
    });
    expect(attrs).toEqual({
      'data-track': 'contact_click',
      'data-track-contact-method': 'phone',
      'data-track-inquiry-type': 'general',
      'data-track-cta-id': 'footer_phone',
      'data-track-source-section': 'footer',
    });
    const el = document.createElement('a');
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    el.setAttribute('data-track-unknown', 'x');
    expect(readParams(el)).toEqual({
      contact_method: 'phone',
      inquiry_type: 'general',
      cta_id: 'footer_phone',
      source_section: 'footer',
    });
  });

  it('product cards carry both events with shared context', () => {
    const a = trackProductCard({
      product_id: 'tiramisu', list_id: 'menu_by_country', list_position: 2,
      source_section: 'menu_by_country', interaction_type: 'detail_page',
    });
    expect(a['data-impression']).toBe('product_impression');
    expect(a['data-track']).toBe('product_open');
    expect(trackExposure('section_view', { section_id: 'cafe_visit' })).toEqual({
      'data-impression': 'section_view',
      'data-track-section-id': 'cafe_visit',
    });
  });
});

describe('exposure identity', () => {
  const el = (attrs: Record<string, string>) => {
    const e = document.createElement('section');
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    return e;
  };
  it('keys sections by section_id even when they carry product context', () => {
    const story = el(trackExposure('section_view', { section_id: 'product_story', product_id: 'tiramisu' }));
    const tease = el(trackExposure('section_view', { section_id: 'visit_tease', product_id: 'tiramisu' }));
    expect(exposureKey(story)).not.toBe(exposureKey(tease));
  });
  it('keys products by product and list', () => {
    const a = el(trackExposure('product_impression', {
      product_id: 'tiramisu', list_id: 'menu_by_country', list_position: 1, source_section: 'menu_by_country',
    }));
    expect(exposureKey(a)).toBe('product_impression|tiramisu|menu_by_country');
    expect(exposureKey(el({ 'data-impression': 'section_view' }))).toBeNull();
  });
});

describe('page context', () => {
  it.each([
    ['/', 'home'], ['/menu/', 'menu'], ['/menu', 'menu'], ['/menu/tiramisu/', 'product'],
    ['/world/japan/', 'country'], ['/visit/', 'visit'], ['/cakes/', 'custom_cakes'],
    ['/gifting/corporate/', 'gifting'], ['/gifting/events/', 'event_supply'],
    ['/t/03/', 'qr_hop'], ['/q/tiramisu/', 'qr_hop'], ['/m/', 'qr_hop'], ['/nope/', 'other'],
  ])('%s -> %s', (path, type) => {
    expect(pageTypeFor(path)).toBe(type);
  });

  it('identifies QR hops and audiences', () => {
    expect(isHopRoute('/m')).toBe(true);
    expect(isHopRoute('/menu/')).toBe(false);
    expect(audienceFor('gifting')).toBe('commercial');
    expect(audienceFor('custom_cakes')).toBe('retail');
    expect(audienceFor('qr_hop')).toBeUndefined();
  });
});

describe('configuration', () => {
  it('is off without a container id', () => {
    const c = readConfig({});
    expect(c.enabled).toBe(false);
    expect(gtmScriptUrl(c)).toBeNull();
  });
  it('is off for a malformed id', () => {
    expect(readConfig({ NEXT_PUBLIC_GTM_ID: 'G-ABC123' }).enabled).toBe(false);
  });
  it('is off on Vercel previews unless opted in', () => {
    expect(readConfig({ NEXT_PUBLIC_GTM_ID: 'GTM-ABC123', NEXT_PUBLIC_VERCEL_ENV: 'preview' }).enabled).toBe(false);
    expect(readConfig({
      NEXT_PUBLIC_GTM_ID: 'GTM-ABC123', NEXT_PUBLIC_VERCEL_ENV: 'preview',
      NEXT_PUBLIC_ANALYTICS_ALLOW_NON_PRODUCTION: 'true',
    }).enabled).toBe(true);
  });
  it('defaults to the production hosts and builds environment URLs', () => {
    const c = readConfig({
      NEXT_PUBLIC_GTM_ID: 'GTM-ABC123', NEXT_PUBLIC_VERCEL_ENV: 'production',
      NEXT_PUBLIC_GTM_ENV_AUTH: 'abcDEF_12', NEXT_PUBLIC_GTM_ENV_PREVIEW: 'env-3',
    });
    expect(c.enabled).toBe(true);
    expect(c.hosts).toEqual(['www.selkies.in', 'selkies.in']);
    expect(gtmScriptUrl(c)).toContain('gtm_auth=abcDEF_12&gtm_preview=env-3');
  });
  it('refuses a half-configured GTM environment', () => {
    expect(readConfig({ NEXT_PUBLIC_GTM_ID: 'GTM-ABC123', NEXT_PUBLIC_GTM_ENV_AUTH: 'x' }).enabled).toBe(false);
  });
});
