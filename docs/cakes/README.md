# Custom cakes: /cakes/ and Selkie’s Cake Desk

## Where things live

| What | Where |
|---|---|
| Public page | `app/cakes/page.tsx`, `components/cakes/*`, styles at the end of `app/globals.css` |
| Catalogue (authoritative) | Supabase project **selkies-atelier-data** (`suxjcdqlkxiswsgqwzwg`), private schema `cake_desk`: `commissions`, `media`, `flavours`, `placements`, `revisions`, `batches`, `jobs` |
| Media | Private bucket `cake-media` (masters + derivatives), public bucket `cakes` (published copies, immutable paths, 1-year cache) |
| Public read | `public.cake_catalogue(p_env, p_preview)` — published content only; anon/publishable key; staging needs the preview token |
| Editor API | `select cake_desk.api('<op>', '<json>'::jsonb)` — only through the owner’s authenticated Supabase connection (schema not exposed over REST) |
| Media worker | Edge Function `cake-desk-worker` (`supabase/functions/`), called by the database with one-time job tokens; executes `public.cake_desk_worker`, granted to service_role only |
| Desk (private artifact) | https://claude.ai/artifact/XnyQ3N3KfbwNko4EnxPL9o — source `tools/cake-desk/index.html` |
| Schema | `supabase/cake_desk/001_cake_desk_schema.sql`, `002_cake_desk_functions.sql` (exact deployed functions) |
| Build snapshot | `content/cakes/catalogue.snapshot.json` — used only if the warehouse can’t be reached during a build |

## How a cake reaches the page

1. The desk decodes each photo in the browser, re-encodes it (location/camera metadata removed) into `master` (private, 2400 px), `w1600`, `w960`, `w480` (WebP, JPEG where WebP can’t be encoded) and `og` (JPEG), and uploads in ≤600 KB chunks through `cake_desk.api('chunk')`.
2. The database checks size, checksum and file header of each derivative, then the worker stores it. Exact re-uploads are matched by the original file’s SHA-256 and reuse the existing record.
3. Saving creates or updates a commission (revision-checked). Nothing public changes.
4. Publishing snapshots the commission into `pending_live`, copies its media to the public bucket, promotes the snapshot to `live`, bumps the catalogue revision and queues a public check.
5. The check calls the public catalogue as an anonymous visitor, fetches every public file through the CDN and loads https://www.selkies.in/cakes/ (looking for the `data-cake-catalogue` loader). Pass → **Published**. Fail → the previous `live` snapshot is restored → **Failed**.
6. Visitors’ browsers read the catalogue on each visit, so a publish needs no redeploy. Each site build also bakes the catalogue into the HTML for search engines and no-JS visitors.

States shown in the desk: Uploaded → Draft saved → Release pending → Published (or Failed).

## Undo

- Desk → Cakes → **Undo last change** on a cake restores its previous record, photo associations and public snapshot together. Other cakes are untouched.
- From SQL: `select cake_desk.api('rollback', '{"id":"<commission uuid>","action":"replace_media"}')` (omit `action` to undo the latest change).
- Hero: `select cake_desk.api('undo_hero', '{"env":"production"}')`.
- Hide a cake: `select cake_desk.api('unpublish', '{"id":"…","expected_revision":N}')`.

## Tests

- `npm test` — includes `tests/unit/cakes.test.ts` (catalogue sanitising, hero reverse rule, srcset, drafts).
- `npm run build:analytics-test && npm run test:e2e:cakes` — page at 360/390/768/1440, consent bar, keyboard flip, deep links, back/close, empty gallery, failed live read, no flavours, hostile data, slow media, reduced motion, SEO. Uses preview-only fixtures; sends nothing.
- `npm run test:e2e:desk` — the desk’s browser half (resize, metadata removal, chunk limits, grouping, save) against an in-memory stand-in for the connector.
- Desk → Settings → **Run self-test in staging** — the real path through Claude, the connector, the database, the worker and the public check, with generated TEST FIXTURE images; cleans up after itself.

## Owner-only one-time settings

None are required for publishing. Optional: a Vercel Deploy Hook would let a publish also rebuild the static HTML immediately (otherwise the baked copy refreshes on the next deploy; visitors already see the live catalogue).
