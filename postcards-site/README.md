# Selkie's: Postcards to Thane (static site)

Built 2 Dec 2026. Design from the Selkie's developer kit (layout, CSS, artwork, interactions); every product fact comes from the Supabase warehouse (selkies-atelier-data), not the kit's menu data. No prices anywhere.

## Run
    node build.mjs        # writes dist/ (8 prerendered pages, no dependencies)
    cd dist && python3 -m http.server 8000

Deploy `dist/` as a static site (vercel.json is included: trailing slashes, noindex header).

## Where things live
- src/catalogue.json   102 active products exported from Supabase (no prices). Re-export when products change.
- src/placements.json  hero deck order, featured cards per country, coffee feature. Build fails on unknown slugs.
- src/app.js           renderer shared by the build (prerender) and the browser (interactions)
- src/style.css        design CSS (from the kit)
- build.mjs            validates data (unknown slugs, diets, price-like text), writes dist/

## Routes
/ , /postcards/ , /menu/ , /my-picks/ , /our-story/ , /visit/ , /custom-cakes/ , /gifting-catering/
Legacy links still work: #menu/c/Italy, #menu/k/Coffee, #menu/q/term, #card/0..4, #world, #visit, #cakes, #gifting, #saved.
Menu filters live in the URL (?cat=&place=&diet=&q=).

## Before launch
- Remove the noindex meta in src/template.html and the header in vercel.json.
- Confirm WhatsApp number, Maps pin, Zomato and Instagram links (src/build.mjs, `site`).
- Hero deck has 5 cards: Strawberry Fraisier is not in the catalogue. Add it to Supabase and placements.json to restore the sixth.
- Descriptions are shown verbatim from PetPooja data; fix typos at source (PetPooja), then re-export.
