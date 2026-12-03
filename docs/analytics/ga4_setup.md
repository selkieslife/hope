# GA4 property — configuration

None of this has been applied; there was no account access from the implementation session. Each step is for the owner, or someone with Editor access, to carry out.

## 1. Property

| Setting | Value |
|---|---|
| Reporting time zone | (GMT+05:30) India Time — Asia/Kolkata |
| Currency | Indian Rupee (INR). Only matters if real monetary values are ever sent; **none are today**. No revenue, `purchase` or `add_to_cart` events exist, and click values are never estimated. |
| Industry | Food & Drink |
| Data retention (event + user) | 14 months, the maximum on a standard property, subject to your own retention policy. It affects explorations only, not standard reports. |
| Google signals | **Off** (no advertising use) |
| Reporting identity | Device-based. There is no user id and no modelling, so reports show observed data only. |
| Google Ads link | **Don't link** for this phase. Never import all key events as primary Ads goals. |

## 2. Web data stream

| Setting | Value |
|---|---|
| Stream URL | `https://www.selkies.in` |
| Enhanced measurement | **Off** (master toggle). The website sends page views and interactions itself. Leaving it on would double page views on route changes and record outbound `wa.me?text=…` URLs. |
| Redact data | Email: **on**. Query parameters: `text,phone,mobile,name,email,number`. This is defence in depth; the site already sanitises. |
| Define internal traffic | **no IP rules** for the café Wi-Fi (guests share it). Add a rule only for a verified staff-only connection. The website sets `traffic_type=internal` itself. |
| Cross-domain | **none.** Swiggy, Zomato, WhatsApp and Google Maps are hand-offs, not measured domains. |
| Unwanted referrals | none until a real self-referral problem is observed |
| Session timeout | default (30 min) |

## 3. Custom dimensions (event scope)

Admin → Custom definitions → Create custom dimension. Scope **Event**. Use the dimension name below, and the event parameter of the same name as the key.

| Dimension name | Parameter | Values (controlled) |
|---|---|---|
| Page type | `page_type` | home, menu, product, country, visit, custom_cakes, gifting, event_supply, other |
| Audience context | `audience_context` | retail, commercial |
| Site mode | `site_mode` | outside, cafe |
| Source section | `source_section` | see `SOURCE_SECTIONS` in schema.ts |
| CTA id | `cta_id` | see `CTA_IDS` |
| Section id | `section_id` | country_explorer, cafe_visit, home_services, product_story, kitchen_story, visit_tease |
| Product id | `product_id` | product slugs (~44) |
| Product name | `product_name` | guest-facing names |
| Product country | `product_country` | country slugs, snake_case (dish origin, not visitor geography) |
| Product category | `category` | desserts, breads, savouries, coffee, gelato, other_drinks |
| List id | `list_id` | see `LIST_IDS` |
| List position | `list_position` | 1–200 |
| Interaction type | `interaction_type` | detail_page, expand |
| Selected country | `selected_country` | country slugs |
| Previous country | `previous_country` | country slugs |
| Filter type | `filter_type` | menu_view, taste_profile |
| Filter value | `filter_value` | country, craving, all, light, rich, fruity |
| Contact method | `contact_method` | whatsapp, phone |
| Inquiry type | `inquiry_type` | custom_cake, gifting, event_supply, general |
| Platform | `platform` | swiggy, zomato, instagram |
| Action type | `action_type` | order_delivery |

That's 21 of the property's 50 event-scoped slots. Everything is low cardinality: no URLs, timestamps, free text or unique ids. **Do not register** `page_location`, `page_referrer`, `schema_version`, `traffic_type` or `debug_mode`. GA4 already has page dimensions, and the rest are operational.

Dimensions only populate from the day they're registered. Register them **before** activation (README §11, step 7) so the first week isn't lost.

**No custom metrics** are needed. Counts come from event count and sessions.

## 4. Key events

Admin → Events → mark as key event (an event appears after its first occurrence; you can also create the key event by name in advance).

| Event | Key event | Label in reports | Counting method |
|---|---|---|---|
| `contact_click` | yes | INTENT — contact | Once per session (GA4 labels this "Legacy") |
| `directions_click` | yes | INTENT — directions | Once per session |
| `partner_click` | yes | INTENT — delivery partner | Once per session |
| `generate_lead` | **no — not emitted** (no form) | — | — |
| discovery events | **no** | — | — |

Once per session avoids one indecisive visitor tapping WhatsApp three times inflating "intent". Raw `Event count` keeps every click, for diagnostics. Note that the counting method only changes key-event counts going forward. After a week, confirm in Admin → Key events that the once-per-session icon shows.

GA4 reports may call these "conversions" or "key events". In every Selkie's report, label them **INTENT**: they are hand-offs, not outcomes.

## 5. Data filters

Admin → Data collection and modification → Data filters.

| Filter | Type | Parameter value | Initial state |
|---|---|---|---|
| Internal traffic | Internal traffic, Exclude | `internal` | **Testing** |
| Developer traffic | Developer traffic, Exclude | (debug_mode) | **Testing** |

Validate before activating:
1. Mark your phone with `?selkies_internal=on`.
2. Browse for a few minutes.
3. 24–36 h later, open Explore → Free form and add the dimension **Test data filter name**. Your sessions must show "Internal traffic", and café-Wi-Fi guest sessions must not.

Only then set the filter to **Active**. Active filters permanently exclude data; nothing can be recovered.

## 6. Channel group

Admin → Data display → Channel groups → Create. Name it **"Selkie's channels"**. Copy the default group, then add these two channels **above** all defaults:

| Channel | Condition |
|---|---|
| QR | Session medium **exactly matches** `qr` |
| Messaging | Session medium **exactly matches** `messaging` |

Everything else stays default. GBP (`google / organic`) lands in Organic Search, Instagram (`social`) in Organic Social, and `paid_social` in Paid Social.

The groups are a convenience. All reporting.md views also work with **Session source / medium** directly, which needs no configuration.

## 7. Search Console

1. Verify the `selkies.in` Domain property in Search Console (DNS TXT, at the domain registrar).
2. Submit `https://www.selkies.in/sitemap.xml`.
3. GA4 Admin → Product links → Search Console links → link the property to the web stream.

Linking adds the Search Console reports (queries, landing pages) to GA4 once you publish them in the Library. GSC clicks and GA4 sessions are different measurements and won't match: consent, redirects and definitions all differ.
