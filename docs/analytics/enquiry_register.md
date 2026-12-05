# Enquiry register — confirmed outcomes

GA4 can only tell you that someone **tapped** WhatsApp or Call. This register records what actually happened: an enquiry arrived, was qualified, quoted, won or lost.

**Template:** [enquiry_register_template.csv](enquiry_register_template.csv). Keep it as a Google Sheet (one tab), or in the Supabase `enquiries` table, which already has `journey · source · campaign_ref · quote_inr · status · value_inr · lost_reason`. The two example rows are illustrations; delete them.

**No customer contact details here.** No names, phone numbers, addresses or cake inscriptions. They already live in WhatsApp and PetPooja; copying them here only adds risk. If you need to find the chat again, search WhatsApp by date and type.

## Columns

| Column | Fill with | Allowed values |
|---|---|---|
| `enquiry_id` | your own running number | `ENQ-YYYY-NNNN` |
| `date_received` | date the enquiry arrived | `YYYY-MM-DD` |
| `inquiry_type` | what they want | `custom_cake`, `gifting`, `event_supply`, `general` (same words as the website analytics) |
| `received_via` | how it arrived | `whatsapp`, `phone`, `instagram_dm`, `walk_in`, `email`, `other` |
| `known_source` | **only what you can prove** | `website` (reference tag present), `qr`, `instagram`, `google`, `referral`, `repeat_customer`, `unknown` |
| `source_evidence` | how you know `known_source` | `website_reference_tag`, `reel_code`, `ad_code`, `staff_observed`, `none` |
| `customer_reported_source` | what the customer **said** ("saw you on Insta"), kept separate from proof | same list as `known_source`, or blank |
| `website_reference` | the tag at the end of the WhatsApp message, copied exactly | `web-cakes`, `web-cakes-foot`, `web-cakes-bar`, `web-cake-design`, `web-cake-flavour`, `web-cakes-events`, `web-gifting-corporate`, `web-gifting-corporate-foot`, `web-gifting-events`, `web-gifting-events-foot`, or blank |
| `qualified_status` | is this a real, doable order? | `pending`, `qualified`, `not_qualified` |
| `quote_amount_inr` | the quote you sent | number, or blank |
| `status` | where it stands now | `new`, `qualified`, `quoted`, `won`, `lost`, `pending` |
| `confirmed_order_value_inr` | **only once paid or confirmed** | number, or blank |
| `lost_reason` | if lost | `price`, `date_unavailable`, `capacity`, `no_reply`, `design_not_possible`, `went_elsewhere`, `other` |
| `last_updated` | date you last changed the row | `YYYY-MM-DD` |

## Rules

1. **Unknown is a real answer.** If you can't prove where an enquiry came from, write `unknown`. Never guess from timing.
2. **Proof and claims stay separate.** A `[web-cakes]` tag in the message is proof (`known_source = website`, `source_evidence = website_reference_tag`). "I found you on Google" is a claim, so it goes in `customer_reported_source`.
3. **What the tag does and doesn't prove.** It proves the message started from that page of the website. It doesn't say what brought the person to the website; that stays unknown unless the customer says so. If the customer deletes the tag, the enquiry is `unknown`, not `website`.
4. **One row per enquiry**, updated as it moves. Don't add a new row per message.
5. **Values only when confirmed.** `confirmed_order_value_inr` is the paid or confirmed amount, not the quote.
6. **Once a week** (Monday scorecard), sort by `status` and update anything stale.

## The website reference tag

Existing WhatsApp buttons already prefill a short tag at the end of the message, for example:

> Hi Selkie's, I'd like a quote for corporate gifting. **[web-gifting-corporate]**

These were in place before analytics and were kept unchanged. Generic WhatsApp links (sticky bar, footer, visit block) open a blank chat, so they carry no tag; nothing was added to them. The tag is never sent to analytics.

## Joining with analytics — what's allowed

- **Compare, don't join.** Put the week's `contact_click` count (GA4) beside the week's received / qualified / won enquiries (register), by `inquiry_type`. The gap is the click-to-enquiry drop-off, an aggregate and nothing more.
- **Never match rows by date and time and call it attribution.** No shared identifier exists between a GA4 session and a WhatsApp chat, by design.
- No WhatsApp API, CRM subscription or offline-conversion upload has been set up; each would need separate approval.
