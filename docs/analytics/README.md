# Selkie's measurement system — selkies.in

Internal documentation. `docs/` is not part of the static export, so nothing here is published.

| Document | What it covers |
|---|---|
| this file | architecture, inventory, event catalogue, consent, privacy review, limitations, tests, deployment, rollback |
| [gtm_setup.md](gtm_setup.md) | exact GTM variables, triggers, tags and consent settings |
| [ga4_setup.md](ga4_setup.md) | property settings, custom dimensions, key events, filters, channel group |
| [utm.md](utm.md) + [campaign_links.csv](campaign_links.csv) | UTM convention and the ready-made links; `tools/campaign-link.mjs` builds and checks new ones |
| [reporting.md](reporting.md) | dashboard and exploration definitions, with metric formulas |
| [enquiry_register.md](enquiry_register.md) + [enquiry_register_template.csv](enquiry_register_template.csv) | the confirmed-outcome register and how to keep it |

---

## 1. What the system can and cannot say

| Layer | Meaning | Events | What it does **not** mean |
|---|---|---|---|
| Exposure | The visitor actually had it on screen | `product_impression`, `section_view` | Not that they read, understood or wanted it |
| Engagement | The visitor deliberately explored | `country_select`, `menu_filter_select`, `category_select`, `product_open` | Not demand for the product |
| Intent | The visitor started a hand-off to contact, visit or order | `contact_click`, `directions_click`, `partner_click` | Not a received message, a connected call, a café visit or an order |
| Confirmed outcome | An enquiry was received, qualified, quoted, won | **Enquiry register only** — not GA4 | — |

There is no website form or enquiry backend, so `generate_lead` is **not** emitted. Every enquiry is a WhatsApp or phone conversation, and it counts as an outcome only once it's in the register.

## 2. Inventory (main @ d9614fe, 3 Dec 2026)

**Platform.** Next.js 15.5 App Router, `output: 'export'` (static), `trailingSlash: true`, hosted on Vercel (`hope-74if`). The canonical host is `https://www.selkies.in` (`lib/site.ts`). Redirects in `vercel.json` cover `/subscribe` and `/product` only.

**Before this change.**
- No GTM, GA4, gtag, Clarity, Meta pixel or Metricool code. The old Metricool pixel had already been removed.
- No consent mechanism and no forms; the old inert form had been removed.
- No server routes, and no test suite.

| Feature / CTA | Component / file | Tracking before | Change | Status |
|---|---|---|---|---|
| Page routing (all pages) | `app/**` via Next Link | none | `page_view` owner in `components/analytics/AnalyticsRoot.tsx` | implemented |
| QR hops `/t/[table]`, `/q/[item]`, `/m` | `components/QrLanding.tsx` | none (comment claimed scans were countable; nothing recorded them) | not a page view; scan attribution carried to destination | implemented |
| Postcard deck (home hero) | `components/PostcardDeck.tsx` | none | impression per card shown; flip = `product_open` expand; "See it on the menu" = `product_open` detail_page | implemented |
| Country explorer (home) | `components/CountryExplorer.tsx` | none | `country_select`; tile impressions; tile flip = `product_open` expand; `section_view country_explorer` | implemented |
| Menu view toggle, taste filter | `components/MenuViews.tsx` | none | `menu_filter_select` (changes only) | implemented |
| Menu "Jump to" category anchors | `components/MenuViews.tsx` | none | `category_select` | implemented |
| Menu / country / pairing rows | `components/Bits.tsx` `MenuRow` | none | impression + `product_open` detail_page | implemented |
| Product story layers | `app/menu/[item]/page.tsx` | none | `section_view` product_story, kitchen_story (cafe only), visit_tease (outside only) | implemented; stories are always visible, so no `story_open` |
| Country page tease | `app/world/[country]/page.tsx` | none | `section_view visit_tease` | implemented |
| WhatsApp/phone enquiry blocks (cakes, corporate, events) | `components/Enquiry.tsx` | prefilled message tag `[web-…]` | `contact_click` with inquiry_type; tag kept as-is | implemented |
| Generic WhatsApp / phone (sticky bar, footer, visit block, visit hero) | `components/Chrome.tsx`, `VisitBlock.tsx`, `app/visit/page.tsx` | none | `contact_click` inquiry_type=general | implemented; no prefill added (none existed) |
| Directions (Google Maps place link) | `VisitBlock.tsx`, `app/visit/page.tsx` | none | `directions_click` | implemented; map iframe is not instrumented (can't be measured) |
| Swiggy / Zomato | `Chrome.tsx` footer, `app/visit/page.tsx` | none | `partner_click` order_delivery | implemented |
| Instagram | footer | none | `social_click` | implemented |
| Gifting / event product cards | `app/gifting/*/page.tsx` | none | impressions (commercial audience, shared product ids) | implemented |
| District, table booking partner | — | — | — | **absent**: no such journey |
| Private booking / commercial enquiry pages | — | — | — | **absent**; gifting and events are the commercial pages |
| Enquiry form + backend | — | — | — | **absent**; `generate_lead` not emitted |
| Menu PDF download | — | — | — | **absent**; not created |
| Apex `selkies.in` → `www` redirect | Vercel domain settings (not in repo) | — | — | **uncertain**: verify that the query string survives (§10) |

## 3. Architecture and ownership

```
components (data-track / data-impression attributes, no tracking code)
      │
      ▼
AnalyticsRoot (one click listener, one IntersectionObserver, page-view owner, consent UI)
      │   lib/analytics/schema.ts  — contract; anything else is dropped
      │   lib/analytics/url.ts     — URL allowlist
      │   lib/analytics/consent.ts — the only consent boundary
      ▼
window.dataLayer ──► GTM (loaded only after consent) ──► GA4 event tag (one tag, {{Event}})
                                                    └─► Microsoft Clarity (Custom HTML)
Enquiry register (CSV/Sheet, outside the site) ── confirmed outcomes
```

- **Website** decides *what happened*. It emits semantic events with product and placement context, and it enforces visibility, dedupe, consent and sanitisation.
- **GTM** maps the approved events to GA4 and loads Clarity. It has **no** click, form, scroll or history triggers of its own.
- **GA4** stores the events and does acquisition reporting. Enhanced measurement is off, so there's exactly one source per event.
- **The enquiry register** holds business outcomes.

GA4 is never sent data directly by `gtag.js`, so there's no double counting.

**Hooks.** A component declares what an element means, for example:

```tsx
<a {...trackClick('contact_click', { contact_method: 'whatsapp', inquiry_type: 'custom_cake',
     cta_id: 'cakes_hero_whatsapp', source_section: 'cakes_hero' })}>
```

The helpers are typed against the contract, so an unknown event, parameter or value fails `tsc`. Server components stay server components.

**Configuration.** Every value lives in the environment and is public by nature. `.env.example` lists them all, as placeholders.

| Variable | Purpose | Default |
|---|---|---|
| `NEXT_PUBLIC_GTM_ID` | GTM container id (`GTM-XXXX`) | unset → analytics **off** |
| `NEXT_PUBLIC_ANALYTICS_HOSTS` | hostnames allowed to send | `www.selkies.in,selkies.in` |
| `NEXT_PUBLIC_GTM_ENV_AUTH`, `NEXT_PUBLIC_GTM_ENV_PREVIEW` | GTM environment (staging) | unset |
| `NEXT_PUBLIC_ANALYTICS_ALLOW_NON_PRODUCTION` | let a Vercel preview send | unset → previews never send |

Analytics is active only when the id is well-formed, the Vercel environment is production (or explicitly allowed), **and** the page's host is on the list. In every other case:
- no consent bar
- no GTM
- no events

## 4. Event catalogue

Every event also carries these context parameters, added by the dispatcher:
- `page_location` (sanitised)
- `page_type`
- `audience_context` (`retail` / `commercial`; omitted on QR hops and 404s)
- `site_mode` (`outside` / `cafe`)
- `schema_version`
- `traffic_type=internal` and `debug_mode`, only when set (§8)

Every push also resets every other known key to `undefined`, so GTM's merged data model cannot carry, say, `product_id` from one event into the next. A unit test checks this against a merged model.

| Event | Trigger (exact) | Required | Optional | Dedupe |
|---|---|---|---|---|
| `page_view` | Initial load and each real route change (pathname or query). **Not:** QR hops, `#hash` changes, menu filters, re-renders. Sent once when consent is given on an open page. | page_location | page_referrer, page_title | once per URL change; strict-mode re-runs ignored |
| `country_select` | Click on a country pill that is **not** already selected (home explorer). The default country is not an event. | selected_country, source_section | previous_country | per click |
| `menu_filter_select` | Click on a menu view (`By country`/`By craving`) or taste profile option that is not already selected. | filter_type, filter_value, source_section | — | per click |
| `category_select` | Click on a `/menu` "Jump to" category anchor (Coffee, Other drinks, Gelato…). | category, source_section | — | per click |
| `product_impression` | Card qualifies continuously for 1000 ms while the tab is visible (§4.1). | product_id, list_id, list_position, source_section | product_name, product_country, category | once per product_id + list_id per page view |
| `product_open` | Deliberate open: card flip (`expand`) or link to the dish page (`detail_page`). The resulting page view is a `page_view`, not a second open. Direct landings on a dish page are **not** opens. | product_id, interaction_type, source_section | product context, list_id, list_position | per activation |
| `section_view` | Section qualifies continuously for 1000 ms (§4.1). Allowlist: `country_explorer`, `cafe_visit`, `home_services`, `product_story`, `kitchen_story`, `visit_tease`. | section_id | product_id, product_country (page context) | once per section_id per page view |
| `contact_click` | Activation of a WhatsApp (`wa.me`) or `tel:` link. | contact_method, inquiry_type, cta_id, source_section | product_id, cake_id, flavour_id | per activation |
| `directions_click` | Activation of the Google Maps place link ("Get directions"). | cta_id, source_section | — | per activation |
| `partner_click` | Activation of a Swiggy or Zomato link. | platform, action_type, cta_id, source_section | product_id | per activation |
| `social_click` | Activation of the Instagram link (diagnostic). | platform, cta_id, source_section | — | per activation |

**"Activation"** means:
- a primary-button `click`, which includes keyboard Enter/Space and Ctrl/⌘/Shift-modified clicks
- a middle-button `auxclick`

It is captured once, at the innermost element carrying `data-track`, by one capture-phase listener. "Open in new tab" from a long-press or context menu cannot be observed.

**Not emitted:** `generate_lead`, `story_open`, `form_error`, `menu_download_click`. Their journeys don't exist (§2). `inquiry_type` value `commercial` isn't used, for the same reason; `event_supply` is the weddings and events supply page.

`private_booking` **is** now emitted, from `/parties/` only (7 Dec 2026). The owner confirmed on the same day that Selkie's will host private gatherings, so the journey exists.

Full enums and validation rules live in `lib/analytics/schema.ts`, which is the source of truth. Update this table in the same commit as any change there.

### 4.1 Exposure rule (our thresholds, not an industry standard)

An element **qualifies** while:
- `intersectionRatio ≥ 0.5`, **or**
- its visible height is ≥ 50% of the viewport height.

It **counts** after it has qualified continuously for **1000 ms** with `document.visibilityState === 'visible'`. Leaving view, a hidden tab, removal or an identity change all reset the clock.

For a card, this is "half the card on screen for a second". For a long section that can never be half-visible on a phone, it is "the section fills half the screen for a second".

The rule handles the awkward cases like this:
- **Hidden elements.** Anything `display:none` never intersects: the cafe-only layer outside the café, the other mode's sticky bar, unselected countries (not rendered at all) and the craving view while the country view is shown.
- **Cards that swap.** The postcard deck is keyed per product, so a swap is a new element. If a node is reused with a different product, it is re-keyed (unit-tested).
- **Dedupe resets** on each `page_view` instance. Remounts, re-renders, view toggles and re-scrolls within one page view never add events.

Implementation: `lib/analytics/exposure.ts` (pure, unit-tested), wired up in `AnalyticsRoot.tsx`.

### 4.2 Page-view lifecycle

- **One owner.** `PageViews` in `AnalyticsRoot.tsx` keys on `pathname + search` from Next's router, and module state stops duplicates from strict-mode re-runs. One page view per route was checked under `next dev` and in the production build.
- **QR hops.** `/t/*`, `/q/*` and `/m` are excluded; they redirect client-side.
- **Back/forward** each produce one page view; hash-only steps produce none (browser-tested).
- **`page_referrer`** is the previous sanitised page within the tab. On the first page it is the external referrer, reduced to its origin.
- **Query strings:** see §6.
- **`page_title`:** read after the route commits, and browser-tested to be the new page's title.

## 5. Consent

There was no consent mechanism, so `lib/analytics/consent.ts` is the only one; no CMP was added beside it. The defaults below are **conservative technical choices, not legal advice**. Whether India's DPDP rules, or the rules of any visitor's jurisdiction, require this or allow less is a policy decision for the owner (§12).

| Situation | Behaviour |
|---|---|
| Initial state | `<head>` sets Google consent mode default **denied** for `analytics_storage`, `ad_storage`, `ad_user_data`, `ad_personalization`, plus `ads_data_redaction`. |
| Before a choice | GTM is **not loaded**: no request to Google or Microsoft, no analytics cookie. Website events are **dropped, not queued**. A small bar above the sticky bar asks the question. |
| Accept | Stored for 365 days. `analytics_storage` → granted; ad signals stay denied, because the site runs no ads. GTM loads, and **one** `page_view` is sent for the current page. Earlier clicks and impressions are not replayed. The arrival's campaign parameters are applied to that page view (§6). |
| Reject | Stored. Nothing loads. The bar doesn't return. |
| Withdraw | Footer → "Analytics choices" → "No thanks". Consent update → denied; Clarity `consentv2` → denied; events stop immediately. `_ga`, `_ga_*`, `_gid`, `_gat*`, `_clck` and `_clsk` are deleted, and other cookies are untouched (browser-tested). GTM stays in memory until the next page load, but every tag requires `analytics_storage`. |
| Subsequent visits | The stored choice is applied in `<head>` before paint. Granted → GTM loads immediately. Denied → nothing. Expired (365 days) → asked again. |
| Storage blocked (private mode) | The choice holds for the current page only. |

The bar's wording names Google Analytics and Microsoft Clarity. If Clarity isn't deployed, edit that sentence in `AnalyticsRoot.tsx`.

**No privacy notice exists on the site.** Linking the bar to one is recommended (§12).

## 6. Data minimisation and leak-path review

| Path | Risk | Control |
|---|---|---|
| `page_location` | stray query values (names, numbers, `?text=`), debug tokens, `fbclid` | **Allowlist**: `utm_*`, `gclid`/`gbraid`/`wbraid`, `view` only. UTM values must be lowercase tokens; anything with `@` or 7+ digits is dropped. The hash is dropped. Applied to every event, not just page views. |
| Automatic GA4 hits (`user_engagement`) | use the Google tag's own location | Google tag `page_location` = `CJS - Sanitised location` (same allowlist, ES5; `gtm_sanitised_location.js`). |
| `page_referrer` | external referrer paths and queries | external → origin only; internal → sanitised |
| `page_title` | could hold personal data | titles are static product and page names; no user content |
| `link_url` / outbound clicks | `wa.me/...?text=` message, `tel:` number | the site never sends link URLs. Enhanced measurement outbound clicks **off**; GTM has no Just-Links trigger |
| Automatic form measurement | form contents | there are no forms; enhanced measurement form interactions **off** |
| Site search | search terms | none on the site; enhanced measurement site search **off** |
| Error messages | could echo input | no error events are sent |
| Clarity DOM recordings | rendered personal data | the site renders none (no forms, no confirmations, no accounts). Clarity's default masking is on; see gtm_setup.md for masking mode. `wa.me` hrefs hold a static template only. **Re-review if a form is ever added.** |
| GA4 data redaction | defence in depth | web stream "Redact data": email **on**; query parameters `text,phone,mobile,name,email,number` (ga4_setup.md) |
| Identifiers | — | no fingerprinting, no user id, no persistent id joining WhatsApp to analytics. The only storage: the consent choice (local), the staff flag (local, staff devices), the arrival record (session, tab-only) |

**Arrival record** (`lib/analytics/attribution.ts`). This is the only thing kept before consent. It holds the arrival's allowlisted campaign parameters and the external referrer origin, in `sessionStorage` (this tab, deleted when the tab closes, 30-minute TTL). It is applied **once**, to the first `page_view` actually sent, and only if that page has no campaign parameters of its own. Two things depend on it:
1. QR hops: the scan is credited on the destination page.
2. Late consent: someone lands from the Instagram bio, browses, then accepts, and stays attributed to Instagram instead of "direct".

It holds nothing behavioural. If the owner's policy forbids even this, delete the `captureLanding` call in `AnalyticsRoot.tsx`; QR attribution then needs printed UTMs.

## 7. QR codes and in-store traffic

Printed codes go to `/t/<table>`, `/q/<slug>` or `/m`. The hop:
- puts the browser into café mode
- isn't a page view
- gives the destination page view a campaign, **only if the printed URL carries no UTMs of its own**:

| Code | utm_source | utm_medium | utm_campaign | utm_content | utm_term |
|---|---|---|---|---|---|
| Table (`/t/07`) | cafe | qr | in_store_menu | table_tent | table_07 |
| Name tag (`/q/<slug>`) | cafe | qr | in_store_menu | name_tag | `<product slug>` |
| Menu card (`/m`) | cafe | qr | in_store_menu | menu_card | — |

The UTMs are never written into the address bar, so a guest who shares the page doesn't pass "cafe/qr" on to a friend (browser-tested).

**Packaging and ground-floor QR codes must not use `/t`, `/q` or `/m`.** Those routes switch the site into café mode. Point them at a normal page with full UTMs (utm.md). In-store traffic is also visible without UTMs: `site_mode = cafe` lasts three hours after any in-store scan, across sessions.

## 8. Staff and test traffic

The café Wi-Fi is shared with guests, so **do not** add its public IP as internal traffic.

| Action | How |
|---|---|
| Mark a staff/test browser | open `https://www.selkies.in/?selkies_internal=on` once in that browser. Every event then carries `traffic_type=internal`. Undo with `?selkies_internal=off`. |
| DebugView for one tab | `?selkies_debug=on` adds `debug_mode` |
| Development / previews | analytics is off unless explicitly configured (§3) |
| GTM Preview | Tag Assistant; GA4 marks this traffic as developer traffic |
| IP filtering | only for a verified staff-only connection (e.g. an owner's home line), never the café Wi-Fi |

The GA4 internal-traffic data filter starts in **Testing** (ga4_setup.md §5) and is only activated after validation. Activating it permanently removes matching data.

Neither flag identifies anyone, and both are stripped from `page_location`.

## 9. Known limitations

- **Intent ≠ outcome.** A WhatsApp click doesn't mean a message was sent; a phone tap doesn't mean a call connected; a directions tap doesn't mean a visit; a Swiggy or Zomato tap doesn't mean an order. The partner apps report nothing back, and no cross-domain measurement is possible or configured with them.
- **Consent-gated by design.** Visitors who decline, or never choose, are not measured at all. No modelling is used, because there are no pre-consent pings. All GA4 numbers are a consenting subset; rates are more reliable than absolute counts.
- **Blockers and terminated pages.** An ad blocker, a browser that blocks GTM, or a page killed mid-hand-off (some in-app browsers on a `wa.me` tap) can lose an event. No event is guaranteed.
- **In-app browsers.** Instagram and WhatsApp in-app browsers keep separate storage from the phone's main browser. A visitor who accepted in one is asked again in the other, and UTMs don't survive every app-to-browser jump.
- **Story comprehension** is not measured. `section_view` is exposure only.
- **Direct dish-page landings** (Google, shared links) have no `product_open` and no card exposure. Report them separately (reporting.md §C).
- **Untagged in-store sessions.** An in-store guest who types the URL, or reopens a tab later, has no UTMs. `site_mode = cafe` helps for three hours after a scan.
- **The WhatsApp reference tag** (`[web-cakes]` etc.) proves that a message started on a website page only if the guest sends it unedited. It says nothing about the campaign that brought them.
- **Real-device behaviour** is not yet verified (§10).

## 10. Tests

Run:

```sh
npm test                       # unit (vitest + jsdom)
npm run build:analytics-test   # build with GTM-TEST000, allowed host 127.0.0.1
npm run test:e2e               # Chromium against ./out, GTM stubbed, no network
npm run build                  # normal build: analytics inert (no id)
```

Results on 3 Dec 2026, branch `analytics/measurement-v1`:

| Area | Check | Where | Result |
|---|---|---|---|
| Contract | valid payloads; enums; required/optional; unknown params dropped; text/int bounds; snake_case; key-event set | unit | pass |
| Contract | no stale context through a GTM-style merged data model; page_location on every event | unit | pass |
| Privacy | URL allowlist; PII-looking UTMs rejected; hash dropped; referrer → origin; no phone/name/`wa.me`/`tel:`/message in any payload | unit + browser | pass |
| Exposure | short visibility; 1 s dwell; hidden tab accrues nothing; re-render/remount no duplicate; different list counts separately; route change resets; reused node re-keyed; cleanup | unit | pass |
| Exposure | default hidden countries never counted; deck counts only the card on screen, not a sub-second card; menu view toggle no duplicates; cafe-only section never counted outside; each section counted once | browser | pass |
| Interactions | default country not a selection; re-selecting is not an event; filters only on change; flip = one expand; detail open once, then page_view not a second open | browser | pass |
| Hand-offs | WhatsApp URL and `[web-cakes]` tag unchanged and followed; `tel:` and Maps hrefs unchanged; Ctrl-click opens a new tab; middle-click; keyboard Enter; exactly one event each; page doesn't navigate unexpectedly | browser | pass |
| Routing | one page_view on load; one per route; back/forward; hash and filter steps none; title fresh; referrer chain; one per route under `next dev` (strict mode) | browser | pass |
| Consent | before choice (no GTM request, no events, default denied); accept (GTM, one page_view, no replay); reject + return visit; withdraw (update denied, events stop, analytics cookies deleted, others kept); returning granted visitor (GTM from head) | browser | pass |
| Attribution | QR hop → destination only, defaults vs printed UTMs, not in address bar, not re-applied; late consent carries landing UTMs once | unit + browser | pass |
| Config | missing/malformed id → off; previews off; half GTM env → off; non-allowed host → no bar, no GTM, no events | unit + browser | pass |
| Staff | `traffic_type=internal` set and cleared; flag stripped from URL | unit + browser | pass |
| Mobile | consent bar sits above the sticky bar; impressions follow real geometry; tap hand-off (Pixel 7 and iPhone 14 **viewport emulation in Chromium**) | browser | pass |
| Build | `next build` with type check, normal and test config | build | pass |

The browser tests also found a bug, now fixed. Sections on a dish page shared one exposure key, so only the first section ever counted. Regression tests now cover it.

**Not verified. Manual checks are still outstanding:**
- **Real devices:** Mobile Safari (WebKit isn't available in this environment), Android Chrome, the Instagram and WhatsApp in-app browsers, and desktop Safari/Firefox. On each: consent bar layout, the WhatsApp/`tel:`/Maps app hand-off, the postcard flip, and events in GTM Preview.
- **What GA4 receives:**
  - GTM Preview + Tag Assistant: tags fire on the right events with the right parameters, and no stale values appear.
  - GA4 DebugView: parameters arrive.
  - The network tab: the `collect` request's `dl` and `ep.*` match.
  - Custom dimensions populate in reports after 24–48 h.

  None of this can be done without the real container.
- **Hosting redirects:** the apex `selkies.in` → `www` and `/menu` → `/menu/` redirects on Vercel keep the query string. Vercel documents that query strings pass through to the destination; check it once live with `curl -I "https://selkies.in/menu?utm_source=test"`.

## 11. Deployment and activation sequence

Merging the PR changes nothing for guests: there's no id, so no bar and no GTM. Activation is a separate, deliberate step.

1. **Merge** the PR to `main` (Vercel deploys). Check that the live site shows no consent bar and loads no `googletagmanager.com`.
2. **Create the accounts** (owner): a GA4 property and web stream (ga4_setup.md §1–4), a GTM web container (gtm_setup.md), and optionally a Clarity project.
3. **Build the container** in a GTM workspace per gtm_setup.md. Don't publish yet.
4. **Staging check.** Create a GTM environment "Staging". Set `NEXT_PUBLIC_GTM_ID`, `NEXT_PUBLIC_GTM_ENV_AUTH`, `NEXT_PUBLIC_GTM_ENV_PREVIEW`, `NEXT_PUBLIC_ANALYTICS_ALLOW_NON_PRODUCTION=true` and `NEXT_PUBLIC_ANALYTICS_HOSTS=<preview host>` on **Preview** only. Deploy a preview and run the §10 manual checks with GTM Preview and DebugView.
5. **Publish** the GTM container version.
6. **Production.** Set `NEXT_PUBLIC_GTM_ID` on **Production** only and redeploy. Accept on your own phone with `?selkies_internal=on&selkies_debug=on` and watch DebugView.
7. **GA4 admin.** Register custom dimensions, set key events and counting, the internal-traffic filter in **Testing**, and the channel group (ga4_setup.md).
8. **Links** (owner, separately): update the Instagram bio, the GBP website button, broadcasts and new print runs from campaign_links.csv. This code changes none of them.
9. **After about a week**, validate the internal-traffic filter and switch it to Active.

## 12. Decisions for the owner

| Decision | Current default | Where |
|---|---|---|
| Opt-in consent before any analytics | yes (conservative) | `lib/analytics/consent.ts` |
| Consent lifetime | 365 days | `CONSENT_TTL_DAYS` |
| Keep the pre-consent arrival record (tab-only campaign params) | yes | §6; remove `captureLanding` to disable |
| Clarity at all, and its masking mode | recommended Balanced, consent-gated | gtm_setup.md |
| Add a short privacy notice page and link it from the bar and footer | recommended, not written (needs owner/legal wording) | — |
| GA4 data retention | 14 months, subject to your retention policy | ga4_setup.md |

## 13. Rollback

| Scope | Action | Effect |
|---|---|---|
| Stop all tracking now | Vercel → unset `NEXT_PUBLIC_GTM_ID` (Production) → redeploy | No bar, no GTM, no events. Data attributes stay, harmlessly. |
| Stop one tag | GTM → pause the tag → publish | Immediate, no deploy |
| Revert to an earlier container | GTM → Versions → publish the previous version | Immediate |
| Remove the code | `git revert` the PR merge commit → deploy | Site back to the pre-analytics state |

Visitors who accepted keep a `selkies.consent.v1` entry in localStorage. It does nothing without an id.

## 14. First checks once live data arrives

1. **Day 0, Realtime/DebugView.**
   - Exactly one `page_view` per page.
   - `page_location` has no unexpected parameters.
   - A `contact_click` from your phone shows `inquiry_type`, `cta_id` and `page_location`.
   - `traffic_type=internal` appears on your marked device.
2. **Day 1–2, Explore → Free form.** Rows: event name × page_type. Compare page_view and product_impression counts against expectations, and look for `(not set)` in registered dimensions.
3. **Data quality:**
   - no `page_view` with `page_type = qr_hop`
   - `product_impression` / `page_view` on /menu is plausible (single digits to tens, not hundreds)
   - no events missing `site_mode`
4. **Attribution.** Scan a table QR on your phone (marked internal). The session shows `cafe / qr / in_store_menu` in Realtime, and `site_mode = cafe`.
5. **Week 1.**
   - Internal-traffic filter in Testing: the "Test data filter name" comparison shows your devices.
   - Key-event counts vs raw event counts.
   - Register rows vs `contact_click` volume: expect fewer enquiries than clicks.
6. **Week 2.**
   - Search Console: property verified, sitemap submitted, and GSC clicks vs GA4 organic sessions (they won't match: different definitions and consent).
   - Clarity: watch five mobile recordings of `/menu` for a specific question, not general browsing.

## 15. Completion

| Item | Implemented | Verified | Needs configuration | N/A |
|---|---|---|---|---|
| Event contract, typed hooks, dispatcher | ✓ | unit + browser | | |
| Instrumented CTAs, lists, sections | ✓ | browser (Chromium) | | |
| Exposure + dedupe | ✓ | unit + browser | | |
| Page-view owner | ✓ | browser + dev mode | | |
| Consent boundary + UI | ✓ | browser | owner policy decision (§12) | |
| URL sanitisation | ✓ | unit + browser | GTM `CJS - Sanitised location` | |
| QR / late-consent attribution | ✓ | unit + browser | | |
| Staff flag | ✓ | unit + browser | GA4 filter (Testing → Active) | |
| Env/config with placeholders | ✓ (`.env.example`) | unit | Vercel env vars | |
| GTM container | table (gtm_setup.md) | ✗ | ✓ build in GTM | |
| GA4 property / dimensions / key events / channel group | spec (ga4_setup.md) | ✗ | ✓ | |
| Clarity | spec | ✗ | ✓ (optional) | |
| Search Console | steps (reporting.md §F) | ✗ | ✓ | |
| UTM convention + link builder | ✓ | tool self-check | ✓ apply to bio/GBP/print | |
| Enquiry register | ✓ template | | ✓ start using | |
| Dashboards | spec (reporting.md) | ✗ | ✓ build after data | |
| Real-device / in-app browser checks | | ✗ | ✓ manual | |
| `generate_lead`, `story_open`, District, menu download, private booking | | | | ✓ (no such journey) |

## /cakes/ (added 5 Dec 2026)

One `contact_click` per activation; the cta_id says which kind of cake enquiry, never the wording.

| cta_id | Where | Extra parameter | WhatsApp tag |
|---|---|---|---|
| `cakes_hero_whatsapp` | Hero, “Check my date on WhatsApp” | — | `web-cakes` |
| `cakes_design_whatsapp` | A portfolio card, “Ask about this cake ↗” | `cake_id` (the cake’s permanent anchor) | `web-cake-design` |
| `cakes_flavour_whatsapp` | A flavour row, “Plan a cake with this flavour ↗” | `flavour_id` (flavour slug) | `web-cake-flavour` |
| `cakes_events_whatsapp` | Good to know, offices and events | — | `web-cakes-events` |
| `cakes_details_phone` | Good to know, “Call now” | — | — |
| `cakes_footer_whatsapp` | Closing, “Tell us who it’s for.” | — | `web-cakes-foot` |
| `sticky_cakes_whatsapp` | The cake route’s bottom bar | — | `web-cakes-bar` |

`cake_id` and `flavour_id` are stable slugs (a title change does not change them). No message text, name or number is ever sent. A click records intent only: not a sent message, not a booking.

## SEO build-out (added 7 Dec 2026)

Three pages joined the site with the SEO fix PR, and the contract grew with
them. Nothing about existing events changed, so reports built before this date
stay valid — the new values simply appear alongside the old ones.

| New route | `page_type` | `audience_context` | Enquiry CTAs |
|---|---|---|---|
| `/parties/` | `parties` | `retail` | `parties_hero_*`, `parties_footer_*` (`inquiry_type=private_booking`) |
| `/gifting/office-snack-boxes/` | `office_snack_boxes` | `commercial` | `snack_boxes_hero_*`, `snack_boxes_footer_*` (`inquiry_type=gifting`) |
| `/pet-friendly/` | `pet_friendly` | `retail` | `pet_friendly_hero_directions`, `pet_friendly_hero_phone` |

Two `section_id` values were added for `section_view`: `dish_good_to_know`
(the factual block now on every dish page) and `corporate_proof` (the
anonymised client-proof block on the snack-box page). Both are worth watching
for a different reason than the rest — they are the sections a visitor reaches
only by scrolling past the pitch, so their exposure rate is a readout on
whether the page is being read or skimmed.

`source_section` gained `parties_hero`, `parties_footer`, `snack_boxes_hero`,
`snack_boxes_footer` and `pet_friendly_hero`.

GA4 custom dimensions need no change: every new value lands in a parameter
that is already registered.
