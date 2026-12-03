# GTM container — exact configuration

This is a configuration table, not an import file. No GTM export JSON is provided, because one couldn't be validated against GTM's import format from here. Build the container from this table in a new workspace; it takes about 30 minutes.

**Container:** Web, one for `www.selkies.in`. Its id goes into `NEXT_PUBLIC_GTM_ID`.

**Built-in variables:** enable `Event` only. Leave Click and Form variables off, because nothing uses them.

## 1. Variables

### Data Layer Variables

Type: Data Layer Variable, Version 2, **no default value**.

Name each variable `DLV - <key>`, where the data layer key is the same `<key>`. Create one per row:

```
page_location     page_referrer     page_title        page_type
audience_context  site_mode         schema_version    source_section
cta_id            section_id        product_id        product_name
product_country   category          list_id           list_position
interaction_type  selected_country  previous_country  filter_type
filter_value      contact_method    inquiry_type      platform
action_type       traffic_type      debug_mode
```

The website pushes every key on every event, with absent ones set to `undefined`. A variable therefore never shows a value left over from an earlier event, and GA4 omits parameters whose value is undefined. Confirm both in Preview (§5).

### Other variables

| Name | Type | Value |
|---|---|---|
| `CONST - GA4 measurement id` | Constant | `G-XXXXXXXXXX` (from the GA4 web stream) |
| `CJS - Sanitised location` | Custom JavaScript | body of `docs/analytics/gtm_sanitised_location.js` |
| `CONST - Clarity project id` | Constant | Clarity project id (only if using Clarity) |

## 2. Triggers

| Name | Type | Condition |
|---|---|---|
| `CE - Selkie's events` | Custom Event | Event name, **use regex matching**: `^(page_view\|country_select\|category_select\|menu_filter_select\|product_impression\|product_open\|section_view\|contact_click\|directions_click\|partner_click\|social_click)$` |
| `Initialization - All Pages` | built-in | — |

Do **not** create any of these:
- Click, Just Links, Form Submission, Scroll Depth or History Change triggers
- any trigger on `gtm.js` / page view for GA4 events

The website owns those events. Adding GTM-side versions would double-count them, or leak link URLs (for example a `wa.me?text=` message).

## 3. Tags

### 3.1 `GA4 - Google tag`

| Field | Value |
|---|---|
| Type | Google tag |
| Tag ID | `{{CONST - GA4 measurement id}}` |
| Configuration parameters | `send_page_view` = `false` · `page_location` = `{{CJS - Sanitised location}}` |
| Trigger | `Initialization - All Pages` |
| Consent | built-in checks (analytics_storage). GTM only loads after consent anyway. |

### 3.2 `GA4 - Selkie's events`

| Field | Value |
|---|---|
| Type | Google Analytics: GA4 Event |
| Measurement ID | `{{CONST - GA4 measurement id}}` |
| Event name | `{{Event}}` |
| Event parameters | one row per DLV in §1: parameter name = key, value = `{{DLV - key}}`. Include `page_location`, `page_referrer`, `page_title`, `traffic_type` and `debug_mode`. |
| Trigger | `CE - Selkie's events` |
| Consent | built-in checks |

A single tag covers every event. Adding a new event means extending the regex and the contract (`lib/analytics/schema.ts`), never a new tag per product.

### 3.3 `Clarity` (optional)

| Field | Value |
|---|---|
| Type | Microsoft Clarity's official template from the Community Template Gallery if available, otherwise Custom HTML (below) |
| Trigger | `Initialization - All Pages` |
| Consent | Advanced consent settings → **Require additional consent for tag to fire: `analytics_storage`** |

Custom HTML version (replace nothing inline; the project id comes from the variable):

```html
<script>
(function(c,l,a,r,i,t,y){
  c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
  t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
  y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
})(window, document, "clarity", "script", "{{CONST - Clarity project id}}");
window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
</script>
```

The website itself calls `clarity('consentv2', {analytics_Storage:'denied', ...})` when a visitor withdraws (`lib/analytics/consent.ts`). `consentv2` is Microsoft's current consent API; the older `consent` call is deprecated.

**Clarity project settings:**
- **Masking: Balanced.** The site renders no personal data. Use **Strict** if any form or personalised content is ever added.
- **Consent mode / cookies:** consent required.
- **No Google Ads or Microsoft Ads integration.**

## 4. Container settings

- **No other tags.** Specifically: no Google Ads conversion tags, no Conversion Linker, no Meta pixel.
- **Workspace and environments:** create an environment named "Staging" for preview deployments. Its `gtm_auth` and `gtm_preview` go into `NEXT_PUBLIC_GTM_ENV_AUTH` and `NEXT_PUBLIC_GTM_ENV_PREVIEW` on Vercel **Preview** only (README §11).
- **Publishing:** note each version ("v1 — initial Selkie's events").

## 5. Verification in Preview (Tag Assistant)

1. Open the site with `?selkies_internal=on&selkies_debug=on`, **accept analytics**, and connect Tag Assistant.
2. **Page load:**
   - exactly one `page_view` message, and `GA4 - Selkie's events` fired once
   - in the Variables tab, `DLV - page_location` shows no unexpected query parameters
3. **Product, then intent:**
   - tap a product row: `product_open` with `product_id`, `list_id` and `list_position`
   - then tap WhatsApp: the `contact_click` message shows `DLV - product_id` = undefined, not the earlier value
4. **Network check** (DevTools → Network → `collect?v=2`): `en=contact_click`, `ep.inquiry_type=…`, `dl=` sanitised. There must be no `wa.me` anywhere.
5. **GA4 → Admin → DebugView:** the same events and parameters appear.
6. **Reject check:** in a fresh profile, choose "No thanks" and confirm no request to `googletagmanager.com` or `google-analytics.com` in the Network tab.
