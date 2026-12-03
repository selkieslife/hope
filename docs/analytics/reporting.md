# Reporting specification

Two cadences:
- **Weekly fault check**, last 7 days vs the previous 7. Is tracking working, and did anything break?
- **Rolling 28-day decision view.** What to change.

Always show **counts beside rates**. At Selkie's current volumes, a rate built on fewer than about 30 sessions is noise; label it as such rather than hiding it.

All numbers are from **consenting visitors only** (README §9).

## Definitions

| Term | Definition |
|---|---|
| Session | GA4 session (30-min timeout) |
| **Eligible session** | A session with ≥1 `page_view` where `page_type` ≠ `other`, excluding `traffic_type = internal`. For CTA-specific rates, the denominator is sessions that viewed a page **containing** that CTA. For example, cake-CTA rate = sessions with `contact_click` (inquiry_type = custom_cake) ÷ sessions with page_type = custom_cakes. |
| Intent session | An eligible session with ≥1 of `contact_click`, `directions_click`, `partner_click` |
| Any-intent rate | intent sessions ÷ eligible sessions. **Never** the sum of the three action rates: one session can do several. |

## A. Acquisition (standard reports; Explore for QR)

| View | Dimensions | Metrics | Where |
|---|---|---|---|
| Traffic | **Session** source / medium, Session campaign, Landing page | Sessions, Engaged sessions, Key events (INTENT) | Reports → Acquisition → Traffic acquisition (session-scoped, not "User acquisition") |
| Device | Device category | Sessions, intent sessions | Tech → overview |
| In-store vs outside | Session source / medium filtered to `qr`; Session manual ad content (table_tent / name_tag / menu_card); Session manual term (table id / item) | Sessions | Explore → Free form |
| Cafe mode beyond scans | `site_mode` | Sessions, events | Explore |

First-user source (how someone first found the site) and session source (this visit) answer different questions. Don't mix them in one table.

## B. Intent

Explore → Free form, segment "Eligible sessions" (§Definitions).

| Row | Metric |
|---|---|
| contact_click sessions / eligible sessions | Sessions with event = contact_click ÷ sessions |
| directions_click sessions / eligible | same pattern |
| partner_click sessions / eligible | same pattern |
| any-intent sessions / eligible | session segment: any of the three |
| breakdowns | `inquiry_type`, `contact_method`, `cta_id`, `platform`, `page_type`, `site_mode` |

## C. Discovery

**Product open rate,** within one list. Use Explore → Free form:
- Rows: `list_id`, `product_id`
- Values: sessions with `product_impression` and sessions with `product_open`
- Filter both to the same `list_id`.

Rate = sessions that opened product X from list L ÷ sessions with an impression of X in L.

Compare only **within** a list. A deck card and a menu row are different placements, and position effects (`list_position`) dominate across lists.

**Direct dish-page landings** (Google, shared links) are reported separately: Landing page = `/menu/<slug>/`, with sessions and intent. They have no impression or open, and must not be mixed into open rates.

**Country exploration:** `country_select` by `selected_country`; impressions and opens by `product_country`.

**Section reach:** `section_view` sessions by `section_id` ÷ sessions on pages that contain the section. There is no `story_open`; stories are always visible.

## D. Discovery-assisted intent (associations, not uplift)

Explore → **Funnel exploration**, Open funnel **off**, "Make funnel steps consecutive" off, **within the same session**:
1. Step 1: `country_select` (or `section_view` with section_id = product_story, or `product_open`)
2. Step 2: any intent event (contact_click / directions_click / partner_click)

This enforces step 1 **before** step 2, in the same session.

Compare against a second funnel, "page_view (same landing pages) → intent", broken down by session source / medium.

Label every result: *"Sessions that explored countries were followed by intent X% of the time vs Y% for comparable sessions. Association only; visitors who explore may already be more interested."*

Two things to avoid:
- dividing total intent events by total country_select events (independent totals)
- calling the difference "lift"

## E. Confirmed enquiries (enquiry register, not GA4)

Weekly and 28-day, by `inquiry_type`:
- received, qualified, quoted, won
- known `confirmed_order_value_inr`
- lost reasons
- `known_source` vs `customer_reported_source` (separate columns)

Shown **beside** B's contact_click counts, never joined row-to-row (enquiry_register.md).

## F. SEO (Search Console)

| View | Notes |
|---|---|
| Impressions, clicks, CTR, average position | Search Console → Performance → Search results, 28 days |
| Branded vs non-branded | Query filter, regex `selkie` → branded; everything else non-branded |
| Landing pages | Pages tab, especially `/cakes/` ("custom cake Thane") and `/menu/<slug>/` |
| GA4 side | Organic Search sessions (includes GBP-tagged clicks; see utm.md) |

GSC clicks ≠ GA4 sessions, and no query is attributable to a sale.

## G. Usability and performance

- **Clarity:** start each session-recording review with a specific question, e.g. "Do mobile visitors on /menu find the By craving toggle?" Filter recordings to that page and device and watch 5–10. Cursor movement is not attention, and heatmaps on a phone show taps only.
- **Core Web Vitals:** Search Console → Core Web Vitals (field data, once enough traffic), and PageSpeed Insights for `/`, `/menu/` and one dish page.
- **No arbitrary benchmarks** for bounce, engagement or mobile share. Watch week-on-week change and specific issues.

## Weekly fault check (5 minutes)

| Check | Healthy | If not |
|---|---|---|
| page_view per day | Steady relative to the previous week (consenting traffic) | Was the GTM container changed? Is the id still set in Vercel? |
| Any `page_type = qr_hop` page_view | 0 | Bug: hop page views should be excluded |
| `(not set)` in inquiry_type for contact_click | 0 | A CTA was added without the contract; check schema.ts |
| product_impression ÷ page_view on /menu | Stable ratio | Big jump → duplicate impressions; drop → observer broken |
| Internal traffic | Only your devices | Re-mark devices with `?selkies_internal=on` |
| Register rows updated this week | All open rows touched | Update before the Monday scorecard |

## Tooling

GA4 standard reports and Explore cover A–D with no extra tools, and a Looker Studio report on the GA4 connector can show A, B and C counts. These all need tools beyond phase one:
- funnel-ordered metrics (D) in a dashboard, since Looker Studio can't reproduce funnel explorations
- row-level joins of any kind
- custom session-level formulas

Consider the BigQuery export only if D becomes a weekly decision metric. It is not needed now.
