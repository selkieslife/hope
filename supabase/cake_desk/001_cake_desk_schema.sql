-- Selkie's Cake Desk: catalogue, media and release state for /cakes/.
--
-- One authoritative store for the public cake page and the private Cake Desk
-- artifact (and later Claude chats). Lives in the selkies-atelier-data
-- warehouse. The cake_desk schema is NOT exposed through the REST API: editors
-- reach it only through cake_desk.api(), called over the owner's authenticated
-- Supabase connection. The public page reads public.cake_catalogue(), which
-- returns published content only. The media worker (Edge Function
-- cake-desk-worker) reaches it through public.cake_desk_worker(), executable by
-- service_role only and gated per job by a one-time token.

create extension if not exists pg_net;
create extension if not exists pgcrypto;

create schema if not exists cake_desk;
revoke all on schema cake_desk from public, anon, authenticated;

-- ------------------------------------------------------------------
-- Settings
-- ------------------------------------------------------------------
create table if not exists cake_desk.settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

insert into cake_desk.settings (key, value) values
  ('worker_url', to_jsonb('https://suxjcdqlkxiswsgqwzwg.supabase.co/functions/v1/cake-desk-worker'::text)),
  ('public_base', to_jsonb('https://suxjcdqlkxiswsgqwzwg.supabase.co/storage/v1/object/public/cakes/'::text)),
  ('site_url', to_jsonb('https://www.selkies.in/cakes/'::text)),
  ('preview_token', to_jsonb(encode(gen_random_bytes(18), 'hex'))),
  ('auto_publish', 'false'::jsonb),
  ('catalogue_rev', '{"production": 0, "staging": 0}'::jsonb),
  ('vocab', '{
     "occasions": ["birthday","childrens","anniversary","wedding_engagement","office","celebration"],
     "formats": ["single_tier","tiered","volcano_reveal"],
     "roles": ["whole","slice","closeup","event_table","first_cut_video"]
   }'::jsonb)
on conflict (key) do nothing;

-- ------------------------------------------------------------------
-- Flavours: approved recipe text, diet, celebration eligibility
-- ------------------------------------------------------------------
create table if not exists cake_desk.flavours (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  -- Actual layers in eating order. Empty until the kitchen confirms them.
  layers text,
  egg text not null default 'unknown' check (egg in ('eggless','contains_egg','unknown')),
  wholewheat text not null default 'unknown' check (wholewheat in ('available','not_available','unknown')),
  -- The café dessert this celebration cake adapts, if any (products.slug).
  cafe_product_slug text,
  celebration_eligible boolean not null default false,
  approved boolean not null default false,
  source text,
  sort int not null default 100,
  slice_media_id uuid,
  private_notes text,
  revision int not null default 1,
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------------
-- Batches: one drop of files plus the owner's note
-- ------------------------------------------------------------------
create table if not exists cake_desk.batches (
  id uuid primary key default gen_random_uuid(),
  env text not null default 'production' check (env in ('production','staging')),
  note text,
  via text not null default 'desk' check (via in ('desk','chat')),
  publish_requested boolean not null default false,
  status text not null default 'open' check (status in ('open','done','abandoned')),
  plan jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------------
-- Commissions: one finished cake
-- ------------------------------------------------------------------
create table if not exists cake_desk.commissions (
  id uuid primary key default gen_random_uuid(),
  env text not null default 'production' check (env in ('production','staging')),
  -- Stable, shareable anchor on /cakes/ (#cake-<anchor>). Never changes.
  anchor text not null unique check (anchor ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  occasions text[] not null default '{}',
  formats text[] not null default '{}',
  flavour_id uuid references cake_desk.flavours(id),
  -- 'owner' (stated by the owner) or 'verified' (from the flavour record).
  flavour_source text check (flavour_source in ('owner','verified')),
  flavour_line text,
  detail text,
  brief text,
  private_notes text,
  review_flags jsonb not null default '[]'::jsonb,
  display_priority int not null default 100,
  pinned boolean not null default false,
  status text not null default 'draft' check (status in ('draft','archived')),
  -- Public snapshot. Null = not on the public page.
  live jsonb,
  live_revision int,
  release_state text not null default 'draft'
    check (release_state in ('draft','release_pending','published','failed','archived')),
  release_detail text,
  verify jsonb,
  batch_id uuid references cake_desk.batches(id),
  revision int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);
create index if not exists commissions_env_idx on cake_desk.commissions (env, status);

-- ------------------------------------------------------------------
-- Media: one photo or clip, with stored derivatives
-- ------------------------------------------------------------------
create table if not exists cake_desk.media (
  id uuid primary key default gen_random_uuid(),
  client_id text unique,
  env text not null default 'production' check (env in ('production','staging')),
  batch_id uuid references cake_desk.batches(id),
  commission_id uuid references cake_desk.commissions(id),
  kind text not null check (kind in ('image','video')),
  role text check (role in ('whole','slice','closeup','event_table','first_cut_video')),
  sort int not null default 100,
  is_cover boolean not null default false,
  -- sha256 of the decoded master pixels' encoding (exact-file dedupe key)
  sha256 text not null,
  source_name text,
  width int,
  height int,
  duration_s numeric,
  focal_x numeric not null default 0.5 check (focal_x between 0 and 1),
  focal_y numeric not null default 0.5 check (focal_y between 0 and 1),
  alt text,
  caption text,
  visible_features text[] not null default '{}',
  suggestion jsonb,
  private_notes text,
  expected_variants text[] not null,
  variants jsonb not null default '{}'::jsonb,
  public jsonb not null default '{}'::jsonb,
  thumb_b64 text,
  status text not null default 'uploading'
    check (status in ('uploading','stored','failed','archived')),
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists media_sha_env_live
  on cake_desk.media (env, sha256) where status <> 'archived';
create index if not exists media_commission_idx on cake_desk.media (commission_id);
create index if not exists media_batch_idx on cake_desk.media (batch_id);

-- Incoming bytes, chunked (each chunk <= 1,000,000 bytes).
create table if not exists cake_desk.uploads (
  media_id uuid not null references cake_desk.media(id) on delete cascade,
  variant text not null,
  mime text not null,
  parts int not null check (parts between 1 and 40),
  bytes int not null,
  sha256 text not null,
  width int,
  height int,
  status text not null default 'receiving' check (status in ('receiving','queued','stored','failed')),
  created_at timestamptz not null default now(),
  primary key (media_id, variant)
);

create table if not exists cake_desk.upload_chunks (
  media_id uuid not null,
  variant text not null,
  part int not null,
  data bytea not null,
  primary key (media_id, variant, part),
  foreign key (media_id, variant) references cake_desk.uploads(media_id, variant) on delete cascade
);

-- Placements: hero (front/reverse) per environment.
create table if not exists cake_desk.placements (
  env text not null check (env in ('production','staging')),
  slot text not null check (slot in ('hero')),
  commission_id uuid references cake_desk.commissions(id),
  front_media_id uuid references cake_desk.media(id),
  reverse_media_id uuid references cake_desk.media(id),
  pinned boolean not null default true,
  revision int not null default 1,
  updated_at timestamptz not null default now(),
  primary key (env, slot)
);

-- History for rollback. snapshot = state BEFORE the action.
create table if not exists cake_desk.revisions (
  id bigserial primary key,
  entity text not null check (entity in ('commission','placement','flavour')),
  entity_key text not null,
  action text not null,
  snapshot jsonb not null,
  revision int,
  undone boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists revisions_entity_idx on cake_desk.revisions (entity, entity_key, id desc);

-- Jobs for the media worker.
create table if not exists cake_desk.jobs (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('store_variant','publish_media','unpublish_media','verify','import_url')),
  payload jsonb not null,
  token text not null default encode(gen_random_bytes(24), 'hex'),
  status text not null default 'queued' check (status in ('queued','dispatched','running','done','failed')),
  attempts int not null default 0,
  result jsonb,
  error text,
  created_at timestamptz not null default now(),
  dispatched_at timestamptz,
  finished_at timestamptz
);
create index if not exists jobs_status_idx on cake_desk.jobs (status, created_at);

-- Imported (HTTPS) images waiting for the desk to make derivatives.
create table if not exists cake_desk.imports (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid references cake_desk.batches(id),
  url text not null,
  status text not null default 'queued' check (status in ('queued','ready','failed','used')),
  mime text,
  bytes int,
  error text,
  created_at timestamptz not null default now()
);
create table if not exists cake_desk.import_chunks (
  import_id uuid not null references cake_desk.imports(id) on delete cascade,
  part int not null,
  data bytea not null,
  primary key (import_id, part)
);

-- Default-deny, belt and braces (schema is not exposed anyway).
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'cake_desk' loop
    execute format('alter table cake_desk.%I enable row level security', t);
    execute format('revoke all on cake_desk.%I from public, anon, authenticated', t);
  end loop;
end $$;

-- ------------------------------------------------------------------
-- Storage: private originals/derivatives, public published copies
-- ------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('cake-media', 'cake-media', false, 26214400,
   array['image/webp','image/jpeg','image/png','video/mp4','video/webm']),
  ('cakes', 'cakes', true, 26214400,
   array['image/webp','image/jpeg','video/mp4','video/webm'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
