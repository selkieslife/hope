# Selkie's website

Next.js 15 (App Router), static export. Built against `claude/website/site_spec_v1_2026-11-30.md`
in the Selkie's Cafe Digital Marketing Agent(s) project. The home page is deliberately
not built yet — `app/page.tsx` is a review index and should be replaced.

## Running it

    npm install
    npm run dev      # http://localhost:3000
    npm run build    # static export into ./out

`output: 'export'` means the whole site is static files: it can sit on any CDN,
costs nothing to run, and cannot fall over on a busy Saturday. In-cafe mode is
client-side precisely so this stays true.

## Where things live

    content/products.ts        the catalogue — mirrors the Supabase products table
    content/links.ts           product↔country links, pairings, the 12 tables, the QR registry
    content/featured.ts        country order, home postcard sequence, curated country previews
    content/image-manifest.json  photo sizes + responsive variants (written by tools/images)
    tools/images/process.py    turns an owner photo into the web files; see its header
    content/stories/*.md       one story per signature item
    content/countries/*.md     one page per country
    lib/types.ts               the whole content model, commented
    lib/content.ts             the only place the app reads content from
    lib/site.ts                NAP, nav, and the verify-before-launch list
    lib/mode.ts                in-cafe mode (localStorage, 3 hours, no login)
    app/                       the pages

## Swapping in Supabase

`content/products.ts` is the website's read-model of the Supabase `products`
table, which is synced one-way from the PetPooja export via Sheets. To go live
against Supabase, change `allProducts()` in `lib/content.ts` and nothing else —
no page imports the data file directly.

Fields marked POS-OWNED in `lib/types.ts` belong to PetPooja. Fix those there
and re-export; never edit them here.

## Writing a story

Add `content/stories/<product-slug>.md`:

    ---
    product: product-slug
    hook: One sentence that makes someone want it.
    taste: One line on how it tastes.
    howToEat: Optional.
    freshness: Optional — ONLY where literally true.
    sources:
      - https://...
    approvedBy:
    approvedOn:
    ---

    ## From our kitchen
    The one specific thing only a guest learns. Held back from outside mode.

    ## The story
    Where it comes from. Public — this is the SEO asset.

A story with no `approvedBy` and `approvedOn` still renders, but shows a visible
draft notice. That is the fact-check gate: fill both in once the history has been
checked, and the notice disappears.

## The two modes

Scanning any QR in the shop (`/t/[table]`, `/q/[item]`, `/m`) puts the browser
into cafe mode for three hours. No login, nothing stored about the person.

Mode changes the framing, never the content: which sticky bar shows, which menu
view opens first, and whether the "from our kitchen" layer and the pairings are
visible. An inline script in `<head>` sets it before first paint, so nothing flashes.

## Before launch

`lib/site.ts` exports `verifyBeforeLaunch` — every fact nobody has confirmed.
Each one currently renders as an owner-fill blank or is left out entirely, so an
unchecked number cannot ship quietly. Work through that list, then delete the
entries.

Real photography is the critical path: every image is a placeholder plate today.

## Analytics

Consent-gated GTM → GA4 (+ optional Clarity), off unless `NEXT_PUBLIC_GTM_ID`
is set on an allowed host. The event contract is `lib/analytics/schema.ts`;
components only add `data-track` / `data-impression` attributes. Everything
else — event catalogue, GTM and GA4 setup, UTMs, enquiry register, reporting,
tests, rollback — is in `docs/analytics/README.md`.

    npm test                       # unit tests
    npm run build:analytics-test   # build with a test container id
    npm run test:e2e               # browser checks against ./out
