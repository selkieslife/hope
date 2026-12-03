# UTM convention

## Rules

- **Lowercase only**, letters, numbers, `_`, `-` and `.`. The site's sanitiser lower-cases values and **drops** anything else, including anything with `@` or 7+ digits in a row. A badly formed tag is lost, not guessed.
- **Required:** `utm_source`, `utm_medium` and `utm_campaign`. Use `utm_content` for the variant or placement.
- **No personal data in any UTM** (no names, numbers or order ids).
- **No UTMs on internal links.** Links inside selkies.in never carry them, because that would restart attribution mid-visit.
- **Point at the page that matches the message,** not always the home page: cakes → `/cakes/`, a dish post → `/menu/<slug>/`, gifting → `/gifting/corporate/`.
- **UTMs don't survive every hand-off.** An in-app browser opening the system browser, or a screenshot of a link, can strip them. Untagged sessions still include existing customers.

Build and check links with:

```sh
node tools/campaign-link.mjs --preset instagram_bio
node tools/campaign-link.mjs --path /cakes/ --source whatsapp --medium messaging --campaign dec_cakes --content msg_a
node tools/campaign-link.mjs --check "https://www.selkies.in/?utm_source=Instagram&utm_medium=social"
node tools/campaign-link.mjs --list
```

## Conventions

| Placement | source | medium | campaign | content | Landing page |
|---|---|---|---|---|---|
| Instagram bio | instagram | social | always_on | bio | `/` |
| Google Business Profile website button | google | organic | gbp_profile | website_button | `/` |
| WhatsApp broadcast | whatsapp | messaging | `<specific_campaign>` | `<message_variant>` | matches the message |
| Table QR | cafe | qr | in_store_menu | table_tent | `/t/<table>` (UTMs applied automatically; see below) |
| Name-tag QR | cafe | qr | in_store_menu | name_tag | `/q/<slug>` (automatic) |
| Menu-card QR | cafe | qr | in_store_menu | menu_card | `/m` (automatic) |
| Packaging QR | packaging | qr | repeat_visit | `<packaging_format>` e.g. cake_box, gift_box, bread_bag | `/` or `/menu/` — **never** `/t`, `/q`, `/m` |
| Ground-floor standee QR (The Walk) | the_walk | qr | store_discovery | ground_floor_standee | `/visit/` |
| Instagram paid | instagram | paid_social | `<campaign>` | `<creative_id>` | matches the ad |

**In-store codes.** `/t`, `/q` and `/m` apply the in-store UTMs themselves when the printed URL has none, so codes already in print need no reprint. They also switch the site into café mode, which is why packaging and standee codes must use ordinary pages.

**GBP button.** GA4 classifies `google / organic` as Organic Search, which is where GBP traffic belongs. `campaign = gbp_profile` separates it from other organic search. This means GA4's organic numbers include GBP clicks while Search Console's don't.

## How to read the three QR sources

They are **not** equivalent evidence of new footfall:

| Source | What a session means |
|---|---|
| `cafe / qr` | Already inside, already a guest. Engagement with the World Menu, not acquisition. |
| `packaging / qr` | Already bought something. Repeat-visit potential. |
| `the_walk / qr` | Was on the ground floor and scanned. The only QR that can indicate new footfall, and even then only intent to come up, not a visit. |

## Not changed by this work

The live Instagram bio, GBP website button, WhatsApp broadcasts, ads and printed materials were not touched. Update them from [campaign_links.csv](campaign_links.csv) when you choose to.
