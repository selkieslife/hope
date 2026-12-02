/**
 * Browser checks for the analytics layer, against the real static export.
 *
 *   npm run build:analytics-test   # GTM-TEST000, allowed host 127.0.0.1
 *   npm run test:e2e
 *
 * GTM itself is replaced by an empty stub (nothing leaves the machine), so
 * these tests prove what the SITE pushes to the dataLayer and when it asks
 * for GTM. They cannot prove what GA4 receives: that needs GTM Preview and
 * GA4 DebugView against the real container (docs/analytics/README.md §Test).
 *
 * "localhost" is deliberately NOT an allowed host in the test build, which
 * exercises the analytics-off path on the same files.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { chromium, devices } from 'playwright';

const OUT = path.resolve('out');
const PORT = 4173;
const ON = `http://127.0.0.1:${PORT}`;
const OFF = `http://localhost:${PORT}`;

/* ---------------- static server with Vercel-like trailing slashes ------- */
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.txt': 'text/plain', '.xml': 'application/xml' };
const server = http.createServer((req, res) => {
  const u = new URL(req.url, ON);
  let p = decodeURIComponent(u.pathname);
  let file = path.join(OUT, p);
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    if (!p.endsWith('/')) { res.writeHead(308, { Location: p + '/' + u.search }); return res.end(); }
    file = path.join(file, 'index.html');
  }
  if (!fs.existsSync(file)) { res.writeHead(404); return res.end(fs.readFileSync(path.join(OUT, '404.html'))); }
  res.writeHead(200, { 'Content-Type': types[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

const browser = await chromium.launch();
let failures = 0;
const results = [];

async function test(name, fn) {
  try {
    await fn();
    results.push(`  ok   ${name}`);
  } catch (e) {
    failures += 1;
    results.push(`  FAIL ${name}\n       ${String(e.message).split('\n').join('\n       ')}`);
  }
}

/**
 * A context whose dataLayer pushes are mirrored to Node (survives
 * navigations), with outbound requests recorded and stubbed.
 */
async function open({ consent = null, device = null, base = ON } = {}) {
  const ctx = await browser.newContext(device ? { ...devices[device] } : { viewport: { width: 1280, height: 900 } });
  const log = [];
  const requests = [];
  await ctx.exposeBinding('__dl', (_src, json) => log.push(JSON.parse(json)));
  await ctx.addInitScript((stored) => {
    if (stored) localStorage.setItem('selkies.consent.v1', JSON.stringify({ analytics: stored, ts: Date.now() }));
    const dl = [];
    const push = dl.push.bind(dl);
    dl.push = (...items) => {
      for (const it of items) {
        const isArgs = Object.prototype.toString.call(it) === '[object Arguments]';
        try {
          window.__dl(JSON.stringify(isArgs ? { gtag: Array.from(it) } : it, (_k, v) => (v === undefined ? null : v)));
        } catch { /* ignore */ }
      }
      return push(...items);
    };
    window.dataLayer = dl;
  }, consent);
  await ctx.route('**/*', (route) => {
    const url = route.request().url();
    if (url.startsWith(ON) || url.startsWith(OFF)) return route.continue();
    requests.push(url);
    if (url.includes('googletagmanager.com')) return route.fulfill({ status: 200, contentType: 'text/javascript', body: '/* stub */' });
    if (route.request().resourceType() === 'document') return route.fulfill({ status: 200, contentType: 'text/html', body: '<p>handoff</p>' });
    return route.abort();
  });
  const page = await ctx.newPage();
  const events = (name) => log.filter((e) => e.event === name);
  const siteEvents = () => log.filter((e) => e.event && !String(e.event).startsWith('gtm.'));
  const base_ = base;
  return { ctx, page, log, requests, events, siteEvents, base: base_ };
}

const settle = (page, ms = 1400) => page.waitForTimeout(ms);
const gtmRequested = (requests) => requests.some((u) => u.includes('googletagmanager.com/gtm.js?id=GTM-TEST000'));

/* ======================================================================= */

await test('analytics off on a non-allowed host: no bar, no GTM, no events', async () => {
  const t = await open({ base: OFF, consent: 'granted' });
  await t.page.goto(`${OFF}/`);
  await settle(t.page);
  await t.page.locator('a[data-track="contact_click"]').first().click({ modifiers: ['ControlOrMeta'] });
  assert.equal(await t.page.locator('.consent').count(), 0);
  assert.equal(gtmRequested(t.requests), false);
  assert.deepEqual(t.siteEvents(), []);
  await t.ctx.close();
});

await test('before a choice: bar shown, GTM not requested, events dropped not queued', async () => {
  const t = await open();
  await t.page.goto(`${ON}/?utm_source=instagram&utm_medium=social&utm_campaign=always_on&utm_content=bio`);
  await t.page.locator('.consent').waitFor();
  await t.page.locator('#__next, body').first().evaluate(() => window.scrollTo(0, 900));
  await settle(t.page);
  await t.page.locator('.places button[data-track]').first().click();
  assert.equal(gtmRequested(t.requests), false, 'GTM requested before consent');
  assert.deepEqual(t.siteEvents(), []);
  const consentDefault = t.log.find((e) => e.gtag?.[0] === 'consent' && e.gtag?.[1] === 'default');
  assert.equal(consentDefault.gtag[2].analytics_storage, 'denied');
  assert.equal(consentDefault.gtag[2].ad_storage, 'denied');

  // Accept: GTM loads, ONE page_view for the current page, nothing replayed.
  await t.page.getByRole('button', { name: 'Allow analytics' }).click();
  await settle(t.page, 300);
  assert.equal(gtmRequested(t.requests), true);
  const pv = t.events('page_view');
  assert.equal(pv.length, 1);
  assert.equal(pv[0].page_location, `${ON}/?utm_source=instagram&utm_medium=social&utm_campaign=always_on&utm_content=bio`);
  assert.equal(t.events('country_select').length, 0, 'pre-consent click replayed');
  assert.equal(t.events('product_impression').length, 0, 'pre-consent impression replayed');
  const update = t.log.find((e) => e.gtag?.[0] === 'consent' && e.gtag?.[1] === 'update');
  assert.deepEqual(update.gtag[2], { analytics_storage: 'granted' });
  await t.ctx.close();
});

await test('page views: one on load, one per route change, back/forward, none for hash or filters', async () => {
  const t = await open({ consent: 'granted' });
  await t.page.goto(`${ON}/`);
  await settle(t.page, 500);
  assert.equal(gtmRequested(t.requests), true, 'returning visitor: GTM loads from <head>');
  assert.equal(t.events('page_view').length, 1);

  await t.page.getByRole('link', { name: 'Open the World Menu' }).click();
  await t.page.waitForURL('**/menu/');
  await settle(t.page, 500);
  let pv = t.events('page_view');
  assert.equal(pv.length, 2);
  assert.equal(pv[1].page_location, `${ON}/menu/`);
  assert.equal(pv[1].page_referrer, `${ON}/`);
  assert.match(pv[1].page_title, /World Menu/, `stale title: ${pv[1].page_title}`);
  assert.equal(pv[1].page_type, 'menu');

  // filters and in-page anchors are not pages
  await t.page.getByRole('button', { name: 'By craving' }).click();
  await t.page.getByRole('button', { name: 'Rich' }).click();
  await t.page.getByRole('button', { name: 'By country' }).click();
  await t.page.locator('a[data-track="category_select"]').first().click();
  await settle(t.page, 300);
  assert.equal(t.events('page_view').length, 2);

  // The jump link added a #fragment history entry: going back over it is
  // not a page view either.
  await t.page.goBack();
  await t.page.waitForURL(/\/menu\/$/);
  await settle(t.page, 400);
  assert.equal(t.events('page_view').length, 2, 'hash history step counted as a page view');
  await t.page.goBack();
  await t.page.waitForURL(`${ON}/`);
  await settle(t.page, 500);
  await t.page.goForward();
  await t.page.waitForURL('**/menu/');
  await settle(t.page, 500);
  pv = t.events('page_view');
  assert.deepEqual(pv.map((p) => new URL(p.page_location).pathname), ['/', '/menu/', '/', '/menu/']);
  await t.ctx.close();
});

await test('menu filters: changes only, with controlled values', async () => {
  const t = await open({ consent: 'granted' });
  await t.page.goto(`${ON}/menu/`);
  await settle(t.page, 400);
  await t.page.getByRole('button', { name: 'By country' }).click(); // already selected
  await t.page.getByRole('button', { name: 'By craving' }).click();
  await t.page.getByRole('button', { name: 'Anything' }).click(); // already selected
  await t.page.getByRole('button', { name: 'Fruity' }).click();
  await t.page.locator('a[data-track="category_select"]').first().click().catch(() => {});
  const f = t.events('menu_filter_select').map((e) => `${e.filter_type}:${e.filter_value}`);
  assert.deepEqual(f, ['menu_view:craving', 'taste_profile:fruity']);
  await t.ctx.close();
});

await test('home explorer: default country is not a selection; impressions only for visible cards', async () => {
  const t = await open({ consent: 'granted' });
  await t.page.goto(`${ON}/`);
  const explorer = t.page.locator('[data-track-section-id="country_explorer"]');
  await explorer.scrollIntoViewIfNeeded();
  await settle(t.page, 1600);
  assert.equal(t.events('country_select').length, 0);
  const firstCountry = await t.page.locator('.places button[aria-pressed="true"]').innerText();
  const imp = t.events('product_impression').filter((e) => e.list_id === 'home_country_explorer');
  assert.ok(imp.length >= 1, 'no explorer impressions');
  const countries = new Set(imp.map((e) => e.product_country));
  assert.equal(countries.size, 1, `impressions from hidden countries: ${[...countries]}`);
  assert.equal(t.events('section_view').filter((e) => e.section_id === 'country_explorer').length, 1);

  // select another country, then click it again (no second event)
  const other = t.page.locator('.places button[data-track="country_select"]').nth(2);
  const sel = await other.getAttribute('data-track-selected-country');
  await other.click();
  await t.page.locator('.places button[aria-pressed="true"]').click();
  const cs = t.events('country_select');
  assert.equal(cs.length, 1);
  assert.equal(cs[0].selected_country, sel);
  assert.equal(cs[0].previous_country, firstCountry.trim().toLowerCase().replace(/ /g, '_'));

  // flipping a postcard is an expand-open, once per action
  await settle(t.page, 1600);
  await t.page.locator('.postal button.mail').first().click();
  const opens = t.events('product_open');
  assert.equal(opens.length, 1);
  assert.equal(opens[0].interaction_type, 'expand');
  assert.equal(opens[0].list_id, 'home_country_explorer');
  // impressions for the new country, each card once even after re-render
  const imp2 = t.events('product_impression').filter((e) => e.product_country === sel);
  const keys = imp2.map((e) => e.product_id);
  assert.ok(keys.length >= 1);
  assert.equal(new Set(keys).size, keys.length, 'duplicate impressions');
  await t.ctx.close();
});

await test('postcard deck: impression per card shown, expand + detail opens', async () => {
  const t = await open({ consent: 'granted' });
  await t.page.goto(`${ON}/`);
  await settle(t.page, 1500);
  let deck = t.events('product_impression').filter((e) => e.list_id === 'home_postcard_deck');
  assert.equal(deck.length, 1, 'only the visible postcard counts');
  assert.equal(deck[0].list_position, 1);
  await t.page.getByRole('button', { name: 'Next postcard' }).click();
  await settle(t.page, 400);
  await t.page.getByRole('button', { name: 'Previous postcard' }).click(); // back before 1s on card 2
  await settle(t.page, 1500);
  deck = t.events('product_impression').filter((e) => e.list_id === 'home_postcard_deck');
  assert.deepEqual(deck.map((e) => e.list_position), [1], 'short view counted or card 1 re-counted');
  await t.page.locator('.postcard__front').click();
  await t.page.locator('.postcard__links a').first().click();
  await t.page.waitForURL('**/menu/**');
  const opens = t.events('product_open').map((e) => e.interaction_type);
  assert.deepEqual(opens, ['expand', 'detail_page']);
  await settle(t.page, 400);
  assert.equal(t.events('page_view').length, 2, 'opening navigated: page_view, not a second product_open');
  await t.ctx.close();
});

await test('menu rows: impressions with list context; open once per click', async () => {
  const t = await open({ consent: 'granted' });
  await t.page.goto(`${ON}/menu/`);
  await settle(t.page, 1500);
  const imp = t.events('product_impression');
  assert.ok(imp.length >= 1);
  for (const e of imp) {
    assert.equal(e.list_id, 'menu_by_country');
    assert.ok(Number.isInteger(e.list_position));
    assert.ok(e.product_id && e.category && e.page_type === 'menu');
  }
  // toggling views does not re-count the same list, craving list counts separately
  await t.page.getByRole('button', { name: 'By craving' }).click();
  await settle(t.page, 1500);
  await t.page.getByRole('button', { name: 'By country' }).click();
  await settle(t.page, 1500);
  const byList = (id) => t.events('product_impression').filter((e) => e.list_id === id).map((e) => e.product_id);
  const country = byList('menu_by_country');
  assert.equal(new Set(country).size, country.length, 'duplicate impressions after view toggle');
  assert.ok(byList('menu_by_craving').length >= 1);

  const row = t.page.locator('a[data-track="product_open"]').first();
  const id = await row.getAttribute('data-track-product-id');
  await row.click();
  await t.page.waitForURL(`**/menu/${id}/`);
  const opens = t.events('product_open');
  assert.equal(opens.length, 1);
  assert.equal(opens[0].product_id, id);
  await t.ctx.close();
});

await test('intent: WhatsApp handoff intact, tagged message kept, nothing personal sent', async () => {
  const t = await open({ consent: 'granted' });
  await t.page.goto(`${ON}/cakes/`);
  await settle(t.page, 400);
  const cta = t.page.locator('a[data-track-cta-id="cakes_hero_whatsapp"]');
  const href = await cta.getAttribute('href');
  assert.match(href, /^https:\/\/wa\.me\/917208073680\?text=.*%5Bweb-cakes%5D$/);
  await cta.click();
  await t.page.waitForURL(/wa\.me/);
  assert.ok(t.requests.some((u) => u === href), 'browser did not follow the WhatsApp link');
  const c = t.events('contact_click');
  assert.equal(c.length, 1);
  assert.deepEqual(
    { m: c[0].contact_method, i: c[0].inquiry_type, id: c[0].cta_id, s: c[0].source_section, p: c[0].page_type },
    { m: 'whatsapp', i: 'custom_cake', id: 'cakes_hero_whatsapp', s: 'cakes_hero', p: 'custom_cakes' },
  );
  assert.equal(c[0].page_location, `${ON}/cakes/`, 'click event lacks the current page');
  const blob = JSON.stringify(t.log);
  assert.doesNotMatch(blob, /wa\.me|tel:|availability for a cake|7208073680/);
  await t.ctx.close();
});

await test('intent: keyboard, modified and middle clicks count once; tel/maps/partner hrefs unchanged', async () => {
  const t = await open({ consent: 'granted' });
  await t.page.goto(`${ON}/visit/`);
  await settle(t.page, 400);
  const dir = t.page.locator('a[data-track-cta-id="visit_hero_directions"]');
  assert.match(await dir.getAttribute('href'), /^https:\/\/www\.google\.com\/maps\/place\/Selkie/);
  const [popup] = await Promise.all([
    t.ctx.waitForEvent('page'),
    dir.click({ modifiers: ['ControlOrMeta'] }),
  ]);
  await popup.close();
  await t.page.locator('a[data-track-cta-id="visit_hero_phone"]').focus();
  const tel = await t.page.locator('a[data-track-cta-id="visit_hero_phone"]').getAttribute('href');
  assert.equal(tel, 'tel:+917208073680');
  await t.page.locator('a[data-track-cta-id="visit_delivery_swiggy"]').click({ button: 'middle' });
  await t.page.locator('a[data-track-cta-id="visit_block_whatsapp"]').focus();
  const [p2] = await Promise.all([t.ctx.waitForEvent('page').catch(() => null), t.page.keyboard.press('Control+Enter')]);
  if (p2) await p2.close();
  await settle(t.page, 300);
  assert.equal(t.events('directions_click').length, 1);
  const partner = t.events('partner_click');
  assert.equal(partner.length, 1);
  assert.deepEqual([partner[0].platform, partner[0].action_type], ['swiggy', 'order_delivery']);
  assert.equal(t.events('contact_click').length, 1);
  assert.equal(t.page.url(), `${ON}/visit/`, 'page navigated away unexpectedly');
  await t.ctx.close();
});

await test('sections: outside mode never counts the cafe-only layer', async () => {
  const t = await open({ consent: 'granted' });
  await t.page.goto(`${ON}/menu/japanese-cream-puff/`);
  for (const id of ['product_story', 'visit_tease']) {
    await t.page.locator(`[data-track-section-id="${id}"]`).scrollIntoViewIfNeeded();
    await settle(t.page, 1300);
  }
  await t.page.locator('[data-track-section-id="kitchen_story"]').evaluate((el) => el.scrollIntoView());
  await settle(t.page, 1300);
  const ids = t.events('section_view').map((e) => e.section_id);
  assert.ok(ids.includes('product_story') && ids.includes('visit_tease'), ids.join());
  assert.ok(!ids.includes('kitchen_story'), 'hidden cafe-only section counted');
  assert.equal(new Set(ids).size, ids.length, 'duplicate section_view');
  await t.ctx.close();
});

await test('QR hop: no page_view for the hop; destination carries cafe attribution and cafe mode', async () => {
  const t = await open({ consent: 'granted' });
  await t.page.goto(`${ON}/t/03/`);
  await t.page.waitForURL('**/world/hungary/');
  await settle(t.page, 600);
  const pv = t.events('page_view');
  assert.equal(pv.length, 1, pv.map((p) => p.page_location).join());
  assert.equal(pv[0].page_location,
    `${ON}/world/hungary/?utm_source=cafe&utm_medium=qr&utm_campaign=in_store_menu&utm_content=table_tent&utm_term=table_03`);
  assert.equal(pv[0].site_mode, 'cafe');
  assert.equal(pv[0].page_type, 'country');
  assert.ok(!t.page.url().includes('utm_'), 'UTMs leaked into the shareable address bar');
  // the next page in the session does not re-apply the scan
  await t.page.locator('a[href^="/menu/"]').first().click();
  await settle(t.page, 600);
  assert.doesNotMatch(t.events('page_view')[1].page_location, /utm_/);
  await t.ctx.close();
});

await test('QR hop for a not-yet-consented guest: attribution waits for the first consented page view', async () => {
  const t = await open();
  await t.page.goto(`${ON}/m/`);
  await t.page.waitForURL('**/menu/?view=craving');
  await t.page.locator('.consent').waitFor();
  await t.page.getByRole('button', { name: 'Allow analytics' }).click();
  await settle(t.page, 300);
  const pv = t.events('page_view');
  assert.equal(pv.length, 1);
  assert.equal(pv[0].page_location,
    `${ON}/menu/?utm_source=cafe&utm_medium=qr&utm_campaign=in_store_menu&utm_content=menu_card&view=craving`);
  await t.ctx.close();
});

await test('reject: nothing loads, choice remembered on return', async () => {
  const t = await open();
  await t.page.goto(`${ON}/`);
  await t.page.getByRole('button', { name: 'No thanks' }).click();
  await t.page.locator('a[data-track="contact_click"]').first().click({ modifiers: ['ControlOrMeta'] });
  await t.page.reload();
  await settle(t.page);
  assert.equal(await t.page.locator('.consent').count(), 0);
  assert.equal(gtmRequested(t.requests), false);
  assert.deepEqual(t.siteEvents(), []);
  await t.ctx.close();
});

await test('withdraw: footer link → off; events stop; analytics cookies removed', async () => {
  const t = await open({ consent: 'granted' });
  await t.page.goto(`${ON}/`);
  await t.page.evaluate(() => {
    document.cookie = '_ga=GA1.1.123.456; path=/';
    document.cookie = '_ga_TEST=GS1.1.1; path=/';
    document.cookie = '_clck=abc; path=/';
    document.cookie = 'unrelated=keep; path=/';
  });
  await t.page.getByRole('button', { name: 'Analytics choices' }).click();
  await t.page.getByText('Analytics is currently').waitFor();
  await t.page.getByRole('button', { name: 'No thanks' }).click();
  const before = t.siteEvents().length;
  await t.page.locator('a[data-track="contact_click"]').first().click({ modifiers: ['ControlOrMeta'] });
  await settle(t.page, 300);
  assert.equal(t.siteEvents().length, before, 'event sent after withdrawal');
  const upd = t.log.filter((e) => e.gtag?.[1] === 'update').at(-1);
  assert.deepEqual(upd.gtag[2], { analytics_storage: 'denied' });
  const cookies = await t.page.evaluate(() => document.cookie);
  assert.doesNotMatch(cookies, /_ga|_clck/);
  assert.match(cookies, /unrelated=keep/);
  await t.ctx.close();
});

await test('staff flag: traffic_type=internal, flag stripped from page_location', async () => {
  const t = await open({ consent: 'granted' });
  await t.page.goto(`${ON}/?selkies_internal=on`);
  await settle(t.page, 400);
  const pv = t.events('page_view')[0];
  assert.equal(pv.traffic_type, 'internal');
  assert.equal(pv.page_location, `${ON}/`);
  await t.page.goto(`${ON}/visit/?selkies_internal=off`);
  await settle(t.page, 400);
  assert.equal(t.events('page_view').at(-1).traffic_type, null);
  await t.ctx.close();
});

for (const device of ['Pixel 7', 'iPhone 14']) {
  await test(`mobile emulation (${device}, Chromium engine): bar clears the sticky bar; impressions fire`, async () => {
    const t = await open({ device });
    await t.page.goto(`${ON}/`);
    const bar = await t.page.locator('.consent').boundingBox();
    const sticky = await t.page.locator('nav.sticky.only-outside').boundingBox();
    assert.ok(bar.y + bar.height <= sticky.y, 'consent bar overlaps the sticky bar');
    await t.page.getByRole('button', { name: 'Allow analytics' }).tap();
    await settle(t.page, 1500);
    // Whether the hero postcard is on screen at load depends on the device;
    // assert against its actual geometry rather than assuming.
    const deck = t.page.locator('[data-impression][data-track-list-id="home_postcard_deck"]');
    const visibleShare = await deck.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) / r.height;
    });
    const before = t.events('product_impression').length;
    assert.equal(before >= 1, visibleShare >= 0.5, `deck ${Math.round(visibleShare * 100)}% visible, ${before} impressions`);
    await deck.scrollIntoViewIfNeeded();
    await settle(t.page, 1300);
    assert.ok(t.events('product_impression').some((e) => e.list_id === 'home_postcard_deck'));
    await t.page.locator('a[data-track-cta-id="sticky_whatsapp"]').tap();
    await t.page.waitForURL(/wa\.me/);
    assert.equal(t.events('contact_click')[0].cta_id, 'sticky_whatsapp');
    await t.ctx.close();
  });
}

/* ======================================================================= */
await browser.close();
server.close();
console.log(results.join('\n'));
console.log(`\n${results.length - failures} passed, ${failures} failed`);
process.exit(failures ? 1 : 0);
