/**
 * Browser checks for /cakes/ against the real static export.
 *
 *   npm run build:analytics-test   # consent bar on 127.0.0.1, as a first visit sees it
 *   npm run test:e2e:cakes
 *
 * The live catalogue request is intercepted and answered with preview-only
 * fixtures (tests/e2e/fixtures/cakes, labelled TEST FIXTURE). Nothing is
 * published and no WhatsApp message is sent: wa.me navigations are stubbed.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const OUT = path.resolve('out');
const FX = path.resolve('tests/e2e/fixtures/cakes');
const PORT = 4174;
const ON = `http://127.0.0.1:${PORT}`;
const MEDIA = 'https://suxjcdqlkxiswsgqwzwg.supabase.co/storage/v1/object/public/cakes/';
const RPC = 'https://suxjcdqlkxiswsgqwzwg.supabase.co/rest/v1/rpc/cake_catalogue';

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.txt': 'text/plain', '.xml': 'application/xml' };
const server = http.createServer((req, res) => {
  const u = new URL(req.url, ON);
  const p = decodeURIComponent(u.pathname);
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

/* ------------------------------------------------------------ fixtures */
const img = (name, w, h, role, extra = {}) => ({
  id: `fx-${name}-${role}`, kind: 'image', role, width: w, height: h,
  alt: `Test fixture: ${role} photo`, focal: { x: 0.5, y: 0.4 },
  src: { w480: `${MEDIA}fx/${name}.webp?w480`, w960: `${MEDIA}fx/${name}.webp?w960`, w1600: `${MEDIA}fx/${name}.webp?w1600`, og: `${MEDIA}fx/${name}.jpg` },
  ...extra,
});
const flavours = [
  { slug: 'chocolate', name: 'Chocolate', egg: 'eggless', layers: 'TEST FIXTURE layer text.' },
  { slug: 'tiramisu', name: 'Tiramisu', egg: 'eggless', celebration: true, cafe_product: 'tiramisu' },
];
const commissions = [
  { anchor: 'fx-rose-birthday-a1b2c', title: 'Rose petal birthday', occasions: ['birthday'], formats: ['single_tier'],
    flavour_line: 'TEST FIXTURE flavour line', detail: 'TEST FIXTURE detail', brief: 'TEST FIXTURE brief.',
    media: [img('whole', 1200, 1500, 'whole'), img('slice', 1200, 900, 'slice')] },
  { anchor: 'fx-volcano-d3e4f', title: 'Chocolate volcano', occasions: ['birthday'], formats: ['volcano_reveal'],
    media: [img('poster', 640, 800, 'whole'), { id: 'fx-cut', kind: 'video', role: 'first_cut_video', width: 640, height: 800,
      alt: 'Test fixture clip', src: { video: `${MEDIA}fx/cut.mp4`, poster: `${MEDIA}fx/poster.webp`, w960: `${MEDIA}fx/poster.webp` } }] },
  { anchor: 'fx-tiered-g5h6i', title: 'A three-tier anniversary cake with a name long enough to wrap twice on a phone', occasions: ['anniversary'], formats: ['tiered'],
    media: [img('tiered', 900, 1350, 'whole'), img('closeup', 1000, 1000, 'closeup')] },
  { anchor: 'fx-one-photo-j7k8l', title: 'One photo only', occasions: ['childrens'], formats: [], media: [img('closeup', 1000, 1000, 'whole')] },
];
const full = { env: 'production', revision: 999, hero: { anchor: 'fx-rose-birthday-a1b2c', title: 'Rose petal birthday',
  flavour_line: 'TEST FIXTURE flavour line', front: img('whole', 1200, 1500, 'whole'), reverse: img('slice', 1200, 900, 'slice') },
  commissions, flavours };

async function open({ catalogue = full, width = 1440, height = 900, reducedMotion = 'no-preference', consent = 'denied',
  slowMedia = 0, failCatalogue = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion, isMobile: width < 700, hasTouch: width < 700 });
  if (consent) await ctx.addInitScript((c) => localStorage.setItem('selkies.consent.v1', JSON.stringify({ analytics: c, ts: Date.now() })), consent);
  const outbound = [];
  await ctx.route('**/*', async (route) => {
    const url = route.request().url();
    if (url.startsWith(ON)) return route.continue();
    outbound.push(url);
    if (url.startsWith(RPC)) {
      if (failCatalogue) return route.fulfill({ status: 503, body: 'down' });
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(catalogue) });
    }
    if (url.startsWith(MEDIA)) {
      if (slowMedia) await new Promise((r) => setTimeout(r, slowMedia));
      const name = url.slice(MEDIA.length).replace(/^fx\//, '').replace(/\?.*$/, '');
      const file = path.join(FX, name);
      if (!fs.existsSync(file)) return route.fulfill({ status: 404 });
      return route.fulfill({ status: 200, contentType: name.endsWith('.mp4') ? 'video/mp4' : name.endsWith('.jpg') ? 'image/jpeg' : 'image/webp', body: fs.readFileSync(file) });
    }
    if (url.includes('googletagmanager.com')) return route.fulfill({ status: 200, contentType: 'text/javascript', body: '' });
    if (route.request().resourceType() === 'document') return route.fulfill({ status: 200, contentType: 'text/html', body: '<p>handoff</p>' });
    return route.abort();
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  return { ctx, page, errors, outbound };
}

const browser = await chromium.launch();
let failures = 0;
const results = [];
async function test(name, fn) {
  try { await fn(); results.push(`  ok   ${name}`); }
  catch (e) { failures += 1; results.push(`  FAIL ${name}\n       ${String(e.message).split('\n').join('\n       ')}`); }
}
const shotDir = path.resolve('tests/e2e/screens');
fs.mkdirSync(shotDir, { recursive: true });
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const ready = (page) => page.waitForSelector('[data-cake-revision="999"]', { timeout: 8000 });
const wa = (href) => decodeURIComponent(new URL(href).searchParams.get('text'));

/* ============================================================ tests */

for (const width of [360, 390, 768, 1440]) {
  await test(`layout at ${width}px with photos: no overflow, one h1, hero then gallery, single bottom bar`, async () => {
    const t = await open({ width, height: width < 700 ? 780 : 900 });
    await t.page.goto(`${ON}/cakes/`);
    await ready(t.page);
    assert.equal(await t.page.locator('h1').count(), 1);
    assert.equal(await t.page.locator('h1').innerText(), 'Custom cakes in Thane');
    assert.ok(await noOverflow(t.page), 'horizontal overflow');
    assert.equal(await t.page.locator('nav.sticky:visible').count(), 1, 'more than one bottom bar');
    const bar = await t.page.locator('nav.sticky:visible a').allInnerTexts();
    assert.deepEqual(bar, ['See cakes', 'Explore flavours', 'WhatsApp about a cake']);
    assert.equal(await t.page.locator('#cakes-made .cake-card').count(), 4);
    // Mobile order: heading, body, actions, then the picture.
    const order = await t.page.evaluate(() => ['h1', '.cake-hero .lede', '.cake-hero .actions', '.cake-hero__card']
      .map((s) => document.querySelector(s).getBoundingClientRect().top));
    if (width < 832) assert.ok(order[0] < order[1] && order[1] < order[2] && order[2] < order[3], `order ${order}`);
    // Images carry explicit dimensions; only the hero is eager.
    const imgs = await t.page.$$eval('img[srcset]', (els) => els.map((e) => [e.getAttribute('width'), e.getAttribute('height'), e.loading]));
    assert.ok(imgs.every(([w, h]) => w && h), 'image without dimensions');
    assert.equal(imgs.filter(([, , l]) => l === 'eager').length, 2, 'expected hero + first card eager');
    await t.page.screenshot({ path: path.join(shotDir, `cakes-${width}.png`), fullPage: true });
    assert.deepEqual(t.errors, []);
    await t.ctx.close();
  });
}

await test('first visit: consent prompt, sticky bar and safe area do not hide the hero CTA (390px)', async () => {
  const t = await open({ width: 390, height: 700, consent: null });
  await t.page.goto(`${ON}/cakes/`);
  await ready(t.page);
  const consent = t.page.locator('.consent');
  const hasConsent = await consent.count();
  const cta = await t.page.locator('a[data-track-cta-id="cakes_hero_whatsapp"]').boundingBox();
  const bar = await t.page.locator('nav.sticky--cakes').boundingBox();
  assert.ok(cta.y + cta.height <= bar.y, 'hero CTA hidden under the bar on first view');
  if (hasConsent) {
    const cb = await consent.boundingBox();
    assert.ok(cb.y + cb.height <= bar.y + 1, 'consent sits over the bar');
  }
  await t.page.screenshot({ path: path.join(shotDir, 'cakes-390-first-visit.png') });
  await t.ctx.close();
});

await test('hero flips to this cake’s own slice; keyboard only; focus follows; CTA outside the flipper', async () => {
  const t = await open();
  await t.page.goto(`${ON}/cakes/`);
  await ready(t.page);
  const flip = t.page.getByRole('button', { name: 'See inside ↶' }).first();
  await flip.focus();
  await t.page.keyboard.press('Enter');
  await t.page.waitForTimeout(800);
  assert.equal(await t.page.evaluate(() => document.activeElement.textContent), 'Inside the Rose petal birthday');
  assert.equal(await t.page.locator('.cake-hero__card a').count(), 0, 'link inside the flipper');
  await t.page.getByRole('button', { name: 'Turn back ↷' }).press('Enter');
  await t.page.waitForTimeout(800);
  assert.equal(await t.page.evaluate(() => document.activeElement.textContent), 'See inside ↶');
  await t.ctx.close();
});

await test('a slice from another cake is never shown as the hero reverse', async () => {
  const bad = structuredClone(full);
  bad.hero.reverse = img('tiered', 900, 1350, 'whole');
  const t = await open({ catalogue: bad });
  await t.page.goto(`${ON}/cakes/`);
  await ready(t.page);
  assert.equal(await t.page.locator('.cake-hero__card button').count(), 0);
  await t.ctx.close();
});

await test('cards: enquiry always visible; reveal is separate; close-up labelled; first cut dialog with back/close', async () => {
  const t = await open({ width: 390, height: 780 });
  await t.page.goto(`${ON}/cakes/`);
  await ready(t.page);
  const cards = t.page.locator('.cake-card');
  for (let i = 0; i < 4; i++) {
    const ask = cards.nth(i).locator('a', { hasText: 'Ask about this cake ↗' });
    assert.equal(await ask.count(), 1, `card ${i} lacks its enquiry link`);
    assert.equal(await cards.nth(i).locator('a button, button a').count(), 0, 'nested interactive elements');
  }
  assert.equal(await cards.nth(2).getByRole('button', { name: 'A closer look ↶' }).count(), 1);
  assert.equal(await cards.nth(3).locator('button').count(), 0, 'one-photo cake should be a still card');
  // Reveal swaps to the slice and shows the brief.
  await cards.nth(0).getByRole('button', { name: 'See inside ↶' }).click();
  assert.match(await cards.nth(0).locator('img').getAttribute('src'), /slice/);
  assert.match(await cards.nth(0).innerText(), /TEST FIXTURE brief/);
  // First cut: dialog opens, manual playback only, Back closes it.
  await cards.nth(1).getByRole('button', { name: 'See the first cut ↗' }).click();
  const dlg = t.page.locator('dialog.cake-clip');
  await dlg.waitFor({ state: 'visible' });
  assert.equal(await dlg.locator('video').evaluate((v) => v.paused && !v.autoplay), true);
  assert.equal(await dlg.getByRole('button', { name: 'Pause' }).count(), 1);
  await t.page.goBack();
  await t.page.waitForTimeout(300);
  assert.equal(await dlg.isVisible(), false, 'Back did not close the clip');
  assert.match(t.page.url(), /\/cakes\/$/);
  await cards.nth(1).getByRole('button', { name: 'See the first cut ↗' }).click();
  await t.page.keyboard.press('Escape');
  await t.page.waitForTimeout(300);
  assert.equal(await dlg.isVisible(), false, 'Escape did not close the clip');
  await t.ctx.close();
});

await test('WhatsApp drafts: correct number, encoded names, source tags, editable text', async () => {
  const t = await open();
  await t.page.goto(`${ON}/cakes/`);
  await ready(t.page);
  const hero = await t.page.locator('a[data-track-cta-id="cakes_hero_whatsapp"]').getAttribute('href');
  assert.match(hero, /^https:\/\/wa\.me\/917208073680\?text=/);
  assert.equal(wa(hero), 'Hi Selkie’s! I’d like to check a date for a custom cake. [web-cakes]');
  const design = await t.page.locator('a[data-track-cake-id="fx-tiered-g5h6i"]').getAttribute('href');
  assert.equal(wa(design), 'Hi Selkie’s! I loved the A three-tier anniversary cake with a name long enough to wrap twice on a phone on your site. Could we plan something like it? [web-cake-design]');
  const flav = await t.page.locator('a[data-track-flavour-id="tiramisu"]').getAttribute('href');
  assert.equal(wa(flav), 'Hi Selkie’s! I’d love to plan a cake around Tiramisu. [web-cake-flavour]');
  const close = await t.page.locator('a[data-track-cta-id="cakes_footer_whatsapp"]').getAttribute('href');
  assert.equal(wa(close), 'Hi Selkie’s! I’d like to check a date for a custom cake. [web-cakes-foot]');
  const ev = await t.page.locator('a[data-track-cta-id="cakes_events_whatsapp"]').getAttribute('href');
  assert.match(wa(ev), /office or an event.*\[web-cakes-events\]$/);
  // No message text or phone number in any analytics attribute.
  const attrs = await t.page.$$eval('[data-track]', (els) => els.flatMap((e) => [...e.attributes].filter((a) => a.name.startsWith('data-track')).map((a) => a.value)));
  assert.ok(attrs.every((v) => !/Hi Selkie|7208073680/.test(v)), 'message or number in analytics attributes');
  await t.ctx.close();
});

await test('deep links: #cake-<anchor> and #flavour-<slug> land on the item after the live catalogue loads', async () => {
  const t = await open({ width: 390, height: 780 });
  await t.page.goto(`${ON}/cakes/#cake-fx-volcano-d3e4f`);
  await ready(t.page);
  await t.page.waitForTimeout(400);
  const top = await t.page.locator('#cake-fx-volcano-d3e4f').evaluate((e) => e.getBoundingClientRect().top);
  assert.ok(top >= -2 && top < 120, `card not in view (top ${top})`);
  await t.page.goto(`${ON}/cakes/#flavour-tiramisu`);
  await t.page.waitForTimeout(400);
  const ftop = await t.page.locator('#flavour-tiramisu').evaluate((e) => e.getBoundingClientRect().top);
  assert.ok(ftop >= -2 && ftop < 120, `flavour not in view (top ${ftop})`);
  await t.ctx.close();
});

await test('empty gallery and failed live read: text-first hero, no dead links, flavours from the build, WhatsApp works', async () => {
  const t = await open({ failCatalogue: true, width: 360, height: 740 });
  await t.page.goto(`${ON}/cakes/`);
  await t.page.waitForTimeout(1200);
  assert.equal(await t.page.locator('#cakes-made').count(), 0);
  assert.equal(await t.page.getByText('See cakes we’ve made ↓').count(), 0);
  assert.equal(await t.page.locator('.cake-note').count(), 1);
  const bar = await t.page.locator('nav.sticky:visible a').allInnerTexts();
  assert.deepEqual(bar, ['Explore flavours', 'WhatsApp about a cake']);
  assert.ok(await t.page.locator('#flavour-chocolate').count());
  assert.ok(await noOverflow(t.page));
  await t.page.screenshot({ path: path.join(shotDir, 'cakes-360-empty.png'), fullPage: true });
  await t.ctx.close();
});

await test('no approved flavours: section and bar link omitted', async () => {
  const t = await open({ catalogue: { ...full, flavours: [] } });
  await t.page.goto(`${ON}/cakes/`);
  await ready(t.page);
  assert.equal(await t.page.locator('#flavours').count(), 0);
  assert.deepEqual(await t.page.locator('nav.sticky:visible a').allInnerTexts(), ['See cakes', 'WhatsApp about a cake']);
  await t.ctx.close();
});

await test('malformed or hostile catalogue data is dropped, not rendered', async () => {
  const evil = structuredClone(full);
  evil.commissions.push({ anchor: 'Bad Anchor', title: 'x', media: [img('whole', 10, 10, 'whole')] });
  evil.commissions.push({ anchor: 'ok-anchor', title: '<img src=x onerror=alert(1)>', occasions: [], formats: [],
    media: [{ ...img('whole', 10, 10, 'whole'), src: { w960: 'https://evil.example/x.webp' } }] });
  const t = await open({ catalogue: evil });
  await t.page.goto(`${ON}/cakes/`);
  await ready(t.page);
  assert.equal(await t.page.locator('.cake-card').count(), 4);
  assert.ok(!t.outbound.some((u) => u.includes('evil.example')));
  await t.ctx.close();
});

await test('slow media: layout reserved, no shift when photos arrive', async () => {
  const t = await open({ slowMedia: 2500, width: 390, height: 780 });
  await t.page.goto(`${ON}/cakes/`);
  await ready(t.page);
  const before = await t.page.locator('#flavours').evaluate((e) => e.getBoundingClientRect().top + scrollY);
  await t.page.waitForTimeout(3200);
  const after = await t.page.locator('#flavours').evaluate((e) => e.getBoundingClientRect().top + scrollY);
  assert.ok(Math.abs(after - before) < 2, `layout shifted ${after - before}px`);
  await t.ctx.close();
});

await test('reduced motion: the card still turns, without the animation', async () => {
  const t = await open({ reducedMotion: 'reduce' });
  await t.page.goto(`${ON}/cakes/`);
  await ready(t.page);
  const dur = await t.page.locator('.cake-postcard').evaluate((e) => getComputedStyle(e).transitionDuration);
  assert.equal(dur, '0s');
  await t.page.getByRole('button', { name: 'See inside ↶' }).first().click();
  assert.match(await t.page.locator('.cake-postcard').getAttribute('class'), /postcard--flipped/);
  await t.ctx.close();
});

await test('SEO: title, canonical, one h1, crawlable copy and flavours in the HTML without JavaScript', async () => {
  const html = fs.readFileSync(path.join(OUT, 'cakes/index.html'), 'utf8');
  assert.match(html, /<title>Custom Birthday &amp; Celebration Cakes in Thane \| Selkie’s<\/title>/);
  assert.match(html, /<link rel="canonical" href="https:\/\/www.selkies.in\/cakes\/"/);
  assert.equal((html.match(/<h1/g) ?? []).length, 1);
  assert.match(html, /Custom cakes in Thane/);
  assert.match(html, /What would you like inside\?/);
  assert.match(html, /data-cake-catalogue="production"/);
  assert.ok(!/cake_preview|preview_token/.test(html.replace(/cake_preview=/g, '')));
});

await test('route-aware bar: other pages keep the site bar; home caption points to cakes', async () => {
  const t = await open();
  await t.page.goto(`${ON}/`);
  assert.equal(await t.page.locator('nav.sticky--cakes').count(), 0);
  assert.ok(await t.page.locator('nav.sticky.only-outside').count());
  assert.ok(await t.page.getByText('See cakes we’ve made, or plan one of your own.').count());
  await t.page.goto(`${ON}/menu/tiramisu/`);
  assert.equal(await t.page.locator('a[href="/cakes/#flavour-tiramisu"]').count(), 1, 'missing reciprocal link');
  await t.ctx.close();
});

await browser.close();
server.close();
console.log(results.join('\n'));
console.log(failures ? `\n${failures} failed` : '\nall passed');
process.exit(failures ? 1 : 0);
