import { describe, expect, it } from 'vitest';
import { cleanCatalogue, imageSet, SNAPSHOT, CAKE_API, drafts } from '@/lib/cakes';
import { whatsappLink } from '@/components/Enquiry';

const M = CAKE_API.mediaBase;
const media = (role: string, extra: Record<string, unknown> = {}) => ({
  id: role, kind: 'image', role, width: 1200, height: 1500, alt: 'a', src: { w480: `${M}a`, w960: `${M}b`, w1600: `${M}c` }, ...extra,
});

describe('cake catalogue', () => {
  it('ships a valid committed snapshot', () => {
    expect(SNAPSHOT.env).toBe('production');
    expect(SNAPSHOT.flavours.length).toBeGreaterThan(0);
  });

  it('drops error responses and malformed rows', () => {
    expect(cleanCatalogue({ error: 'preview_token_required' })).toBeNull();
    const c = cleanCatalogue({
      env: 'production', revision: 3, hero: null, flavours: [{ slug: 'Bad Slug', name: 'x' }],
      commissions: [
        { anchor: 'ok-1', title: 'Fine', media: [media('whole')] },
        { anchor: 'no-photo', title: 'No photo', media: [] },
        { anchor: 'off-host', title: 'Off host', media: [media('whole', { src: { w960: 'https://evil.example/x' } })] },
      ],
    })!;
    expect(c.commissions.map((x) => x.anchor)).toEqual(['ok-1']);
    expect(c.flavours).toEqual([]);
  });

  it('only lets this cake’s slice or close-up sit on the hero reverse', () => {
    const c = cleanCatalogue({
      env: 'production', revision: 1, commissions: [], flavours: [],
      hero: { anchor: 'h-1', title: 'Hero', front: media('whole'), reverse: media('whole') },
    })!;
    expect(c.hero?.reverse).toBeUndefined();
  });

  it('builds a srcset with true derivative widths', () => {
    const s = imageSet(cleanCatalogue({ env: 'production', revision: 1, flavours: [], hero: null,
      commissions: [{ anchor: 'a-1', title: 'T', media: [media('whole')] }] })!.commissions[0].media[0]);
    expect(s.srcSet).toBe(`${M}a 384w, ${M}b 768w, ${M}c 1200w`);
  });

  it('encodes drafts and keeps the staff source tag', () => {
    const href = whatsappLink(drafts.commission('Rosé & “gold” #1'), 'web-cake-design');
    const text = new URL(href).searchParams.get('text');
    expect(href.startsWith('https://wa.me/917208073680?text=')).toBe(true);
    expect(text).toBe('Hi Selkie’s! I loved the Rosé & “gold” #1 on your site. Could we plan something like it? [web-cake-design]');
  });
});
