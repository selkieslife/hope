#!/usr/bin/env node
/**
 * Build or check a Selkie's campaign link against docs/analytics/utm.md.
 *
 *   node tools/campaign-link.mjs --list
 *   node tools/campaign-link.mjs --preset instagram_bio
 *   node tools/campaign-link.mjs --path /cakes/ --source whatsapp --medium messaging \
 *        --campaign dec_cakes --content msg_a
 *   node tools/campaign-link.mjs --check "https://www.selkies.in/?utm_source=..."
 *   node tools/campaign-link.mjs --self-test
 *
 * Values follow the same rule the website's sanitiser enforces
 * (lib/analytics/url.ts): lowercase token, no '@', no 7+ digit runs.
 * Not part of the site build.
 */

const BASE = 'https://www.selkies.in';
const VALUE = /^[a-z0-9][a-z0-9_.\-]{0,99}$/;
const MEDIUMS = ['social', 'organic', 'messaging', 'qr', 'paid_social', 'email', 'referral'];
const HOP = /^\/(t\/[^/]+|q\/[^/]+|m)\/?$/;

const PRESETS = {
  instagram_bio: { path: '/', source: 'instagram', medium: 'social', campaign: 'always_on', content: 'bio' },
  gbp_website_button: { path: '/', source: 'google', medium: 'organic', campaign: 'gbp_profile', content: 'website_button' },
  standee_ground_floor: { path: '/visit/', source: 'the_walk', medium: 'qr', campaign: 'store_discovery', content: 'ground_floor_standee' },
  packaging_cake_box: { path: '/', source: 'packaging', medium: 'qr', campaign: 'repeat_visit', content: 'cake_box' },
  packaging_gift_box: { path: '/', source: 'packaging', medium: 'qr', campaign: 'repeat_visit', content: 'gift_box' },
  packaging_bread_bag: { path: '/menu/', source: 'packaging', medium: 'qr', campaign: 'repeat_visit', content: 'bread_bag' },
};

export function problems({ path = '/', source, medium, campaign, content, term }) {
  const out = [];
  const check = (k, v, required) => {
    if (v === undefined || v === '') {
      if (required) out.push(`${k} is required`);
      return;
    }
    if (v !== v.toLowerCase()) out.push(`${k} must be lowercase: "${v}"`);
    else if (!VALUE.test(v)) out.push(`${k} has characters the site will drop: "${v}"`);
    if (/@/.test(v) || /\d{7,}/.test(v)) out.push(`${k} looks like personal data: "${v}"`);
  };
  check('source', source, true);
  check('medium', medium, true);
  check('campaign', campaign, true);
  check('content', content, false);
  check('term', term, false);
  if (medium && !MEDIUMS.includes(medium)) out.push(`medium "${medium}" is not in the convention (${MEDIUMS.join(', ')})`);
  if (!path.startsWith('/')) out.push('path must start with /');
  if (HOP.test(path) && source !== 'cafe') {
    out.push(`${path} is an in-store QR hop (switches the site to cafe mode); use a normal page for ${source}`);
  }
  return out;
}

export function build(o) {
  const url = new URL(o.path || '/', BASE);
  for (const [k, v] of [['utm_source', o.source], ['utm_medium', o.medium], ['utm_campaign', o.campaign],
    ['utm_content', o.content], ['utm_term', o.term]]) {
    if (v) url.searchParams.set(k, v);
  }
  return url.toString();
}

function parseArgs(argv) {
  const o = {};
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) o[a.slice(2)] = true;
      else { o[a.slice(2)] = next; i += 1; }
    }
  }
  return o;
}

function selfTest() {
  const assert = (c, m) => { if (!c) { console.error(`self-test failed: ${m}`); process.exit(1); } };
  for (const [name, p] of Object.entries(PRESETS)) assert(problems(p).length === 0, name);
  assert(problems({ source: 'Instagram', medium: 'social', campaign: 'x' }).length > 0, 'uppercase');
  assert(problems({ source: 'a', medium: 'qr', campaign: 'call 9876543210' }).length > 0, 'phone');
  assert(problems({ path: '/m/', source: 'packaging', medium: 'qr', campaign: 'repeat_visit' }).length > 0, 'hop');
  assert(build(PRESETS.instagram_bio) === `${BASE}/?utm_source=instagram&utm_medium=social&utm_campaign=always_on&utm_content=bio`, 'build');
  console.log('campaign-link self-test passed');
}

const isMain = import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('campaign-link.mjs');
if (isMain) {
  const args = parseArgs(process.argv.slice(2));
  if (args['self-test']) selfTest();
  else if (args.list) {
    for (const [name, p] of Object.entries(PRESETS)) console.log(`${name.padEnd(22)} ${build(p)}`);
  } else if (args.check) {
    const u = new URL(args.check);
    const o = {
      path: u.pathname,
      source: u.searchParams.get('utm_source') ?? undefined,
      medium: u.searchParams.get('utm_medium') ?? undefined,
      campaign: u.searchParams.get('utm_campaign') ?? undefined,
      content: u.searchParams.get('utm_content') ?? undefined,
      term: u.searchParams.get('utm_term') ?? undefined,
    };
    const p = problems(o);
    console.log(p.length ? p.map((x) => `✗ ${x}`).join('\n') : '✓ follows the convention');
    process.exit(p.length ? 1 : 0);
  } else {
    const o = args.preset ? PRESETS[args.preset] : args;
    if (!o) { console.error(`unknown preset; try --list`); process.exit(1); }
    const p = problems(o);
    if (p.length) { console.error(p.map((x) => `✗ ${x}`).join('\n')); process.exit(1); }
    console.log(build(o));
  }
}
