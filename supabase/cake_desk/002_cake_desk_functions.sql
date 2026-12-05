-- Cake Desk functions, exported from selkies-atelier-data after migrations
-- cake_desk_002_functions, cake_desk_003_api and cake_desk_004_jpeg_variants
-- were applied (5 Dec 2026): the exact deployed definition of every function.
-- 001 holds the tables, buckets and settings.
--
-- Editors:      select cake_desk.api('<op>', '<json>'::jsonb);
-- Public page:  public.cake_catalogue(p_env, p_preview)   (anon, read-only)
-- Media worker: public.cake_desk_worker(...)              (service_role only)

alter table cake_desk.commissions add column if not exists pending_live jsonb;
alter table cake_desk.placements add column if not exists verify jsonb;
alter table cake_desk.placements add column if not exists live jsonb;

CREATE OR REPLACE FUNCTION cake_desk._anchor(t text)
 RETURNS text
 LANGUAGE plpgsql
AS $function$
declare base text := coalesce(cake_desk._slug(t), 'cake'); a text;
begin
  base := trim(both '-' from left(base, 32));
  loop
    a := base || '-' || substr(encode(gen_random_bytes(4), 'hex'), 1, 5);
    exit when not exists (select 1 from cake_desk.commissions where anchor = a);
  end loop;
  return a;
end $function$
;

CREATE OR REPLACE FUNCTION cake_desk._build_live(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
AS $function$
declare c cake_desk.commissions; f cake_desk.flavours; items jsonb; cover uuid;
begin
  select * into c from cake_desk.commissions where id = p_id;
  select * into f from cake_desk.flavours where id = c.flavour_id;
  select coalesce(jsonb_agg(jsonb_build_object('id', m.id) order by m.sort, m.created_at), '[]'::jsonb)
    into items
    from cake_desk.media m
   where m.commission_id = p_id and m.status = 'stored';
  select m.id into cover from cake_desk.media m
   where m.commission_id = p_id and m.status = 'stored' and m.kind = 'image'
   order by m.is_cover desc, (m.role = 'whole') desc, m.sort, m.created_at limit 1;
  return jsonb_strip_nulls(jsonb_build_object(
    'anchor', c.anchor, 'title', c.title,
    'occasions', to_jsonb(c.occasions), 'formats', to_jsonb(c.formats),
    'flavour', case when f.id is not null and f.approved
                    then jsonb_build_object('slug', f.slug, 'name', f.name) end,
    'flavour_line', c.flavour_line, 'detail', c.detail, 'brief', c.brief,
    'priority', c.display_priority, 'pinned', c.pinned,
    'cover', cover, 'media', items,
    'revision', c.revision));
end $function$
;

CREATE OR REPLACE FUNCTION cake_desk._bump(p_env text)
 RETURNS integer
 LANGUAGE plpgsql
AS $function$
declare v int;
begin
  update cake_desk.settings
     set value = jsonb_set(value, array[p_env], to_jsonb(coalesce((value->>p_env)::int, 0) + 1)),
         updated_at = now()
   where key = 'catalogue_rev'
  returning (value->>p_env)::int into v;
  return v;
end $function$
;

CREATE OR REPLACE FUNCTION cake_desk._catalogue(p_env text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
AS $function$
declare
  out_c jsonb := '[]'::jsonb; c record; pm jsonb; items jsonb; m cake_desk.media;
  hero jsonb; p cake_desk.placements; flav jsonb; x jsonb;
begin
  for c in
    select * from cake_desk.commissions
     where env = p_env and live is not null and status <> 'archived'
     order by pinned desc, coalesce((live->>'priority')::int, 100), published_at desc nulls last
  loop
    items := '[]'::jsonb;
    for x in select * from jsonb_array_elements(c.live->'media') loop
      select * into m from cake_desk.media where id = (x->>'id')::uuid;
      pm := cake_desk._public_media(m, p_env);
      if pm is not null then items := items || jsonb_build_array(pm); end if;
    end loop;
    continue when jsonb_array_length(items) = 0;
    out_c := out_c || jsonb_build_array((c.live - 'media' - 'revision') || jsonb_build_object(
      'media', items, 'published_at', c.published_at));
  end loop;

  select * into p from cake_desk.placements where env = p_env and slot = 'hero';
  if p.commission_id is not null then
    select jsonb_build_object(
        'anchor', cc.anchor,
        'title', cc.live->>'title',
        'flavour_line', cc.live->>'flavour_line',
        'brief', cc.live->>'brief',
        'front', cake_desk._public_media(fm, p_env),
        'reverse', case when rm.id is not null then cake_desk._public_media(rm, p_env) end)
      into hero
      from cake_desk.commissions cc
      join cake_desk.media fm on fm.id = p.front_media_id
      left join cake_desk.media rm on rm.id = p.reverse_media_id
     where cc.id = p.commission_id and cc.live is not null;
    if hero is not null and hero->'front' = 'null'::jsonb then hero := null; end if;
  end if;

  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
      'slug', f.slug, 'name', f.name, 'layers', f.layers, 'egg', f.egg,
      'wholewheat', f.wholewheat, 'cafe_product', f.cafe_product_slug,
      'celebration', f.celebration_eligible,
      'slice', (select cake_desk._public_media(sm, p_env) from cake_desk.media sm where sm.id = f.slice_media_id)
    )) order by f.sort, f.name), '[]'::jsonb)
    into flav
    from cake_desk.flavours f where f.approved;

  return jsonb_build_object(
    'env', p_env,
    'revision', (cake_desk._setting('catalogue_rev') ->> p_env)::int,
    'generated_at', now(),
    'hero', hero,
    'commissions', out_c,
    'flavours', flav,
    'vocab', cake_desk._setting('vocab'));
end $function$
;

CREATE OR REPLACE FUNCTION cake_desk._check_vocab(kind text, vals text[])
 RETURNS void
 LANGUAGE plpgsql
AS $function$
declare bad text;
begin
  select v into bad from unnest(coalesce(vals, '{}')) v
   where not (cake_desk._setting('vocab')->kind ? v) limit 1;
  if bad is not null then
    perform cake_desk._fail('invalid_tag', format('"%s" is not an allowed %s value', bad, kind),
      jsonb_build_object('allowed', cake_desk._setting('vocab')->kind));
  end if;
end $function$
;

CREATE OR REPLACE FUNCTION cake_desk._commission_json(c cake_desk.commissions)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
AS $function$
  select to_jsonb(c) - 'live' - 'pending_live'
    || jsonb_build_object(
      'is_live', c.live is not null,
      'live_revision', c.live_revision,
      'pending_release', c.pending_live is not null,
      'flavour', (select jsonb_build_object('slug', f.slug, 'name', f.name, 'approved', f.approved)
                    from cake_desk.flavours f where f.id = c.flavour_id),
      'public_url', case when c.live is not null then (cake_desk._setting('site_url') #>> '{}') || '#cake-' || c.anchor end,
      'media', coalesce((select jsonb_agg(cake_desk._media_json(m) order by m.sort, m.created_at)
                  from cake_desk.media m where m.commission_id = c.id and m.status <> 'archived'), '[]'::jsonb))
$function$
;

CREATE OR REPLACE FUNCTION cake_desk._dispatch(p_job uuid)
 RETURNS void
 LANGUAGE plpgsql
AS $function$
declare j cake_desk.jobs;
begin
  update cake_desk.jobs set status = case when status = 'running' then status else 'dispatched' end,
         dispatched_at = now()
   where id = p_job returning * into j;
  perform net.http_post(
    url := cake_desk._setting('worker_url') #>> '{}',
    body := jsonb_build_object('job_id', j.id, 'token', j.token),
    headers := '{"Content-Type":"application/json"}'::jsonb,
    timeout_milliseconds := 120000
  );
end $function$
;

CREATE OR REPLACE FUNCTION cake_desk._enqueue(p_kind text, p_payload jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
AS $function$
declare v uuid;
begin
  insert into cake_desk.jobs (kind, payload) values (p_kind, p_payload) returning id into v;
  perform cake_desk._dispatch(v);
  return v;
end $function$
;

CREATE OR REPLACE FUNCTION cake_desk._env(a jsonb)
 RETURNS text
 LANGUAGE plpgsql
 IMMUTABLE
AS $function$
declare e text := coalesce(a->>'env', 'production');
begin
  if e not in ('production','staging') then
    raise exception '%', jsonb_build_object('code','invalid_env','message','env must be production or staging');
  end if;
  return e;
end $function$
;

CREATE OR REPLACE FUNCTION cake_desk._fail(code text, message text, extra jsonb DEFAULT '{}'::jsonb)
 RETURNS void
 LANGUAGE plpgsql
AS $function$
begin
  raise exception '%', jsonb_build_object('code', code, 'message', message) || coalesce(extra, '{}'::jsonb);
end $function$
;

CREATE OR REPLACE FUNCTION cake_desk._get_commission(p_id uuid, p_expected integer DEFAULT NULL::integer)
 RETURNS cake_desk.commissions
 LANGUAGE plpgsql
AS $function$
declare c cake_desk.commissions;
begin
  select * into c from cake_desk.commissions where id = p_id for update;
  if not found then perform cake_desk._fail('not_found', 'No commission with that id'); end if;
  if p_expected is not null and p_expected <> c.revision then
    perform cake_desk._fail('conflict',
      format('This cake was changed elsewhere (now revision %s, you had %s). Reload it and apply your edit again.', c.revision, p_expected),
      jsonb_build_object('current', cake_desk._commission_json(c)));
  end if;
  return c;
end $function$
;

CREATE OR REPLACE FUNCTION cake_desk._media_json(m cake_desk.media, with_thumb boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
AS $function$
  select jsonb_strip_nulls(jsonb_build_object(
    'id', m.id, 'env', m.env, 'batch_id', m.batch_id, 'commission_id', m.commission_id,
    'kind', m.kind, 'role', m.role, 'sort', m.sort, 'is_cover', m.is_cover,
    'source_name', m.source_name, 'width', m.width, 'height', m.height, 'duration_s', m.duration_s,
    'focal', jsonb_build_object('x', m.focal_x, 'y', m.focal_y),
    'alt', m.alt, 'caption', m.caption, 'visible_features', to_jsonb(m.visible_features),
    'suggestion', m.suggestion, 'private_notes', m.private_notes,
    'status', m.status, 'error', m.error,
    'variants_stored', (select jsonb_agg(k) from jsonb_object_keys(m.variants) k),
    'expected_variants', to_jsonb(m.expected_variants),
    'public_envs', (select jsonb_agg(k) from jsonb_object_keys(m.public) k),
    'thumb_b64', case when with_thumb then m.thumb_b64 end,
    'created_at', m.created_at
  ))
$function$
;

CREATE OR REPLACE FUNCTION cake_desk._public_media(m cake_desk.media, p_env text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
AS $function$
declare base text := cake_desk._setting('public_base') #>> '{}'; p jsonb := m.public -> p_env; src jsonb := '{}'::jsonb; k text;
begin
  if p is null or m.status <> 'stored' then return null; end if;
  for k in select jsonb_object_keys(p) loop
    src := src || jsonb_build_object(k, base || (p ->> k));
  end loop;
  return jsonb_strip_nulls(jsonb_build_object(
    'id', m.id, 'kind', m.kind, 'role', m.role,
    'width', m.width, 'height', m.height,
    'alt', m.alt, 'caption', m.caption,
    'focal', jsonb_build_object('x', m.focal_x, 'y', m.focal_y),
    'src', src));
end $function$
;

CREATE OR REPLACE FUNCTION cake_desk._record(p_entity text, p_key text, p_action text, p_snapshot jsonb, p_rev integer)
 RETURNS bigint
 LANGUAGE sql
AS $function$
  insert into cake_desk.revisions (entity, entity_key, action, snapshot, revision)
  values (p_entity, p_key, p_action, p_snapshot, p_rev) returning id
$function$
;

CREATE OR REPLACE FUNCTION cake_desk._restore(p_snap jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
AS $function$
declare
  c jsonb := p_snap->'commission'; cid uuid := (p_snap->'commission'->>'id')::uuid;
  x jsonb; cur cake_desk.commissions;
begin
  select * into cur from cake_desk.commissions where id = cid for update;
  update cake_desk.media set commission_id = null, is_cover = false, updated_at = now()
   where commission_id = cid
     and id not in (select (y->>'id')::uuid from jsonb_array_elements(p_snap->'media') y);
  for x in select * from jsonb_array_elements(p_snap->'media') loop
    update cake_desk.media set
      commission_id = (x->>'commission_id')::uuid, role = x->>'role', sort = (x->>'sort')::int,
      is_cover = (x->>'is_cover')::boolean, alt = x->>'alt', caption = x->>'caption',
      focal_x = (x->>'focal_x')::numeric, focal_y = (x->>'focal_y')::numeric,
      visible_features = coalesce((select array_agg(v) from jsonb_array_elements_text(x->'visible_features') v), '{}'),
      private_notes = x->>'private_notes', updated_at = now()
     where id = (x->>'id')::uuid;
  end loop;
  update cake_desk.commissions set
    title = c->>'title',
    occasions = coalesce((select array_agg(v) from jsonb_array_elements_text(c->'occasions') v), '{}'),
    formats = coalesce((select array_agg(v) from jsonb_array_elements_text(c->'formats') v), '{}'),
    flavour_id = (c->>'flavour_id')::uuid, flavour_source = c->>'flavour_source',
    flavour_line = c->>'flavour_line', detail = c->>'detail', brief = c->>'brief',
    private_notes = c->>'private_notes', review_flags = coalesce(c->'review_flags', '[]'),
    display_priority = (c->>'display_priority')::int, pinned = (c->>'pinned')::boolean,
    status = c->>'status',
    live = case when jsonb_typeof(c->'live') = 'object' then c->'live' end,
    live_revision = (c->>'live_revision')::int, pending_live = null,
    release_state = case when jsonb_typeof(c->'live') = 'object' then 'release_pending'
                         when c->>'status' = 'archived' then 'archived' else 'draft' end,
    release_detail = 'Restored from history',
    revision = cur.revision + 1, updated_at = now()
   where id = cid;
  return cid;
end $function$
;

CREATE OR REPLACE FUNCTION cake_desk._setting(k text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
AS $function$ select value from cake_desk.settings where key = k $function$
;

CREATE OR REPLACE FUNCTION cake_desk._slug(t text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select nullif(trim(both '-' from left(regexp_replace(lower(coalesce(t, '')), '[^a-z0-9]+', '-', 'g'), 40)), '')
$function$
;

CREATE OR REPLACE FUNCTION cake_desk._snapshot(p_id uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
AS $function$
  select jsonb_build_object(
    'commission', to_jsonb(c),
    'media', coalesce((select jsonb_agg(jsonb_build_object(
        'id', m.id, 'commission_id', m.commission_id, 'role', m.role, 'sort', m.sort,
        'is_cover', m.is_cover, 'alt', m.alt, 'caption', m.caption,
        'focal_x', m.focal_x, 'focal_y', m.focal_y, 'status', m.status,
        'visible_features', m.visible_features, 'private_notes', m.private_notes))
      from cake_desk.media m
     where m.commission_id = p_id
        or m.id in (select (x->>'id')::uuid from jsonb_array_elements(coalesce(c.live->'media','[]')) x)), '[]'::jsonb))
  from cake_desk.commissions c where c.id = p_id
$function$
;

CREATE OR REPLACE FUNCTION cake_desk._sniff(b bytea)
 RETURNS jsonb
 LANGUAGE plpgsql
 IMMUTABLE
AS $function$
declare
  n int := length(b);
  w int; h int; i int; seg int; marker int;
begin
  if n < 32 then return jsonb_build_object('mime', null); end if;
  if substring(b from 1 for 4) = '\x52494646'::bytea and substring(b from 9 for 4) = '\x57454250'::bytea then
    if substring(b from 13 for 4) = '\x56503858'::bytea then
      w := 1 + get_byte(b,24) + get_byte(b,25)*256 + get_byte(b,26)*65536;
      h := 1 + get_byte(b,27) + get_byte(b,28)*256 + get_byte(b,29)*65536;
    elsif substring(b from 13 for 4) = '\x56503820'::bytea then
      if substring(b from 24 for 3) <> '\x9d012a'::bytea then return jsonb_build_object('mime', null); end if;
      w := (get_byte(b,26) + get_byte(b,27)*256) & 16383;
      h := (get_byte(b,28) + get_byte(b,29)*256) & 16383;
    elsif substring(b from 13 for 4) = '\x5650384c'::bytea then
      w := 1 + ((get_byte(b,21) + get_byte(b,22)*256) & 16383);
      h := 1 + (((get_byte(b,22) >> 6) + get_byte(b,23)*4 + (get_byte(b,24) & 15)*1024) & 16383);
    else
      return jsonb_build_object('mime', null);
    end if;
    return jsonb_build_object('mime','image/webp','width',w,'height',h);
  end if;
  if get_byte(b,0) = 255 and get_byte(b,1) = 216 and get_byte(b,2) = 255 then
    i := 2;
    while i + 9 < n loop
      if get_byte(b,i) <> 255 then return jsonb_build_object('mime', null); end if;
      marker := get_byte(b,i+1);
      if marker = 255 then i := i + 1; continue; end if;
      seg := get_byte(b,i+2)*256 + get_byte(b,i+3);
      if marker in (192,193,194,195,197,198,199,201,202,203,205,206,207) then
        h := get_byte(b,i+5)*256 + get_byte(b,i+6);
        w := get_byte(b,i+7)*256 + get_byte(b,i+8);
        return jsonb_build_object('mime','image/jpeg','width',w,'height',h);
      end if;
      i := i + 2 + seg;
    end loop;
    return jsonb_build_object('mime', null);
  end if;
  if substring(b from 1 for 8) = '\x89504e470d0a1a0a'::bytea then
    w := get_byte(b,16)*16777216 + get_byte(b,17)*65536 + get_byte(b,18)*256 + get_byte(b,19);
    h := get_byte(b,20)*16777216 + get_byte(b,21)*65536 + get_byte(b,22)*256 + get_byte(b,23);
    return jsonb_build_object('mime','image/png','width',w,'height',h);
  end if;
  if substring(b from 5 for 4) = '\x66747970'::bytea then
    return jsonb_build_object('mime','video/mp4');
  end if;
  if substring(b from 1 for 4) = '\x1a45dfa3'::bytea then
    return jsonb_build_object('mime','video/webm');
  end if;
  return jsonb_build_object('mime', null);
end $function$
;

CREATE OR REPLACE FUNCTION cake_desk._text(t text, maxlen integer)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select nullif(left(btrim(regexp_replace(regexp_replace(coalesce(t, ''), '[\x01-\x08\x0B-\x1F\x7F]', '', 'g'), '[<>]', '', 'g')), maxlen), '')
$function$
;

CREATE OR REPLACE FUNCTION cake_desk._touch(p_id uuid)
 RETURNS integer
 LANGUAGE sql
AS $function$
  update cake_desk.commissions set revision = revision + 1, updated_at = now()
   where id = p_id returning revision
$function$
;

CREATE OR REPLACE FUNCTION cake_desk._try_promote(p_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
AS $function$
declare c cake_desk.commissions; missing int; prev jsonb;
begin
  select * into c from cake_desk.commissions where id = p_id for update;
  if c.pending_live is null then return false; end if;
  select count(*) into missing
    from jsonb_array_elements(c.pending_live->'media') x
    join cake_desk.media m on m.id = (x->>'id')::uuid
   where not (m.public ? c.env);
  if missing > 0 then return false; end if;
  prev := c.live;
  update cake_desk.commissions
     set live = pending_live, live_revision = (pending_live->>'revision')::int,
         pending_live = null, release_state = 'release_pending',
         release_detail = 'Checking the public page', updated_at = now()
   where id = p_id;
  perform cake_desk._bump(c.env);
  perform cake_desk._enqueue('verify', jsonb_build_object(
    'commission_id', p_id, 'env', c.env, 'anchor', c.anchor,
    'live_revision', (c.pending_live->>'revision')::int, 'prev_live', prev));
  return true;
end $function$
;

CREATE OR REPLACE FUNCTION cake_desk._variant_rule(v text)
 RETURNS jsonb
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select case v
    when 'master' then '{"mimes":["image/webp","image/jpeg"],"max":6000000,"edge":2400}'
    when 'w1600'  then '{"mimes":["image/webp","image/jpeg"],"max":2000000,"edge":1600}'
    when 'w960'   then '{"mimes":["image/webp","image/jpeg"],"max":800000,"edge":960}'
    when 'w480'   then '{"mimes":["image/webp","image/jpeg"],"max":300000,"edge":480}'
    when 'og'     then '{"mimes":["image/jpeg"],"max":1000000,"edge":1200}'
    when 'poster' then '{"mimes":["image/webp","image/jpeg"],"max":800000,"edge":1600}'
    when 'video'  then '{"mimes":["video/mp4","video/webm"],"max":26000000,"edge":0}'
    else null end::jsonb
$function$
;

CREATE OR REPLACE FUNCTION public.cake_catalogue(p_env text DEFAULT 'production'::text, p_preview text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'cake_desk', 'public', 'pg_temp'
AS $function$
begin
  if p_env = 'staging' then
    if p_preview is null or p_preview <> (cake_desk._setting('preview_token') #>> '{}') then
      return jsonb_build_object('error', 'preview_token_required');
    end if;
  elsif p_env <> 'production' then
    return jsonb_build_object('error', 'unknown_env');
  end if;
  return cake_desk._catalogue(p_env);
end $function$
;

CREATE OR REPLACE FUNCTION public.cake_desk_worker(p_job uuid, p_token text, p_op text, p_data jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'cake_desk', 'public', 'extensions', 'pg_temp'
AS $function$
declare
  j cake_desk.jobs; m cake_desk.media; u cake_desk.uploads; c cake_desk.commissions;
  v_env text; items jsonb := '[]'::jsonb; k text; urls jsonb; x jsonb; ok boolean;
begin
  select * into j from cake_desk.jobs where id = p_job for update;
  if not found or j.token <> coalesce(p_token, '') then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;
  if j.status in ('done','failed') then
    return jsonb_build_object('ok', false, 'error', 'job_closed');
  end if;

  if p_op = 'claim' then
    update cake_desk.jobs set status = 'running', attempts = attempts + 1 where id = j.id;
    if j.kind = 'store_variant' then
      select * into u from cake_desk.uploads where media_id = (j.payload->>'media_id')::uuid and variant = j.payload->>'variant';
      return jsonb_build_object('ok', true, 'kind', j.kind, 'media_id', u.media_id, 'variant', u.variant,
        'mime', u.mime, 'parts', u.parts, 'bytes', u.bytes, 'sha256', u.sha256,
        'path', 'media/' || u.media_id || '/' || u.variant ||
                case u.mime when 'image/webp' then '.webp' when 'image/jpeg' then '.jpg' when 'video/mp4' then '.mp4' when 'video/webm' then '.webm' else '.bin' end);
    elsif j.kind = 'publish_media' then
      select * into m from cake_desk.media where id = (j.payload->>'media_id')::uuid;
      for k in select jsonb_object_keys(m.variants) loop
        continue when k = 'master';
        items := items || jsonb_build_array(jsonb_build_object('variant', k,
          'from', m.variants->k->>'path', 'mime', m.variants->k->>'mime',
          'to', (j.payload->>'env') || '/' || m.id || '/' || k || '-' || left(m.variants->k->>'sha256', 10) ||
                case m.variants->k->>'mime' when 'image/webp' then '.webp' when 'image/jpeg' then '.jpg' when 'video/mp4' then '.mp4' else '.webm' end));
      end loop;
      return jsonb_build_object('ok', true, 'kind', j.kind, 'media_id', m.id, 'env', j.payload->>'env', 'items', items);
    elsif j.kind = 'verify' then
      v_env := j.payload->>'env';
      select * into c from cake_desk.commissions where id = (j.payload->>'commission_id')::uuid;
      urls := '[]'::jsonb;
      for x in select * from jsonb_array_elements(coalesce(c.live->'media','[]')) loop
        select * into m from cake_desk.media where id = (x->>'id')::uuid;
        if cake_desk._public_media(m, v_env) is not null then
          for k in select value from jsonb_each_text(cake_desk._public_media(m, v_env)->'src') loop
            urls := urls || to_jsonb(k);
          end loop;
        end if;
      end loop;
      return jsonb_build_object('ok', true, 'kind', j.kind, 'env', v_env, 'anchor', c.anchor,
        'live_revision', c.live_revision, 'is_live', c.live is not null,
        'hero', coalesce((j.payload->>'hero')::boolean, false),
        'urls', urls, 'site_url', cake_desk._setting('site_url'),
        'preview', case when v_env = 'staging' then cake_desk._setting('preview_token') end);
    elsif j.kind = 'import_url' then
      return jsonb_build_object('ok', true, 'kind', j.kind, 'import_id', j.payload->>'import_id', 'url', j.payload->>'url');
    end if;
    return jsonb_build_object('ok', false, 'error', 'unknown_kind');

  elsif p_op = 'chunk' then
    return jsonb_build_object('ok', true, 'b64', (select encode(data, 'base64') from cake_desk.upload_chunks
      where media_id = (j.payload->>'media_id')::uuid and variant = j.payload->>'variant' and part = (p_data->>'part')::int));

  elsif p_op = 'put_chunk' and j.kind = 'import_url' then
    insert into cake_desk.import_chunks (import_id, part, data)
    values ((j.payload->>'import_id')::uuid, (p_data->>'part')::int, decode(p_data->>'b64', 'base64'))
    on conflict (import_id, part) do update set data = excluded.data;
    return jsonb_build_object('ok', true);

  elsif p_op = 'fail' then
    if j.kind = 'verify' then
      return public.cake_desk_worker(p_job, p_token, 'done', jsonb_build_object('ok', false, 'checks', jsonb_build_object('error', p_data->>'error')));
    end if;
    update cake_desk.jobs set status = case when coalesce((p_data->>'retryable')::boolean, false) and attempts < 5 then 'queued' else 'failed' end,
           error = left(p_data->>'error', 500), finished_at = now() where id = j.id;
    if coalesce((p_data->>'retryable')::boolean, false) and j.attempts < 5 then
      return jsonb_build_object('ok', true, 'requeued', true);
    end if;
    if j.kind = 'store_variant' then
      update cake_desk.media set status = 'failed', error = left(p_data->>'error', 300) where id = (j.payload->>'media_id')::uuid;
    elsif j.kind = 'import_url' then
      update cake_desk.imports set status = 'failed', error = left(p_data->>'error', 300) where id = (j.payload->>'import_id')::uuid;
    elsif j.kind = 'publish_media' then
      update cake_desk.commissions set release_state = case when live is null then 'failed' else release_state end,
             release_detail = 'Could not copy a photo to the public store: ' || left(p_data->>'error', 200), pending_live = null
       where pending_live is not null and pending_live->'media' @> jsonb_build_array(jsonb_build_object('id', j.payload->>'media_id'));
    end if;
    return jsonb_build_object('ok', true);

  elsif p_op = 'done' then
    update cake_desk.jobs set status = 'done', result = p_data, finished_at = now() where id = j.id;
    if j.kind = 'store_variant' then
      select * into u from cake_desk.uploads where media_id = (j.payload->>'media_id')::uuid and variant = j.payload->>'variant';
      update cake_desk.media set variants = variants || jsonb_build_object(u.variant, jsonb_build_object(
          'path', p_data->>'path', 'bytes', u.bytes, 'mime', u.mime, 'sha256', u.sha256, 'width', u.width, 'height', u.height)),
          updated_at = now()
       where id = u.media_id returning * into m;
      update cake_desk.uploads set status = 'stored' where media_id = u.media_id and variant = u.variant;
      delete from cake_desk.upload_chunks where media_id = u.media_id and variant = u.variant;
      if (select bool_and(m.variants ? v) from unnest(m.expected_variants) v) then
        update cake_desk.media set status = 'stored', error = null,
               width = coalesce((m.variants->'master'->>'width')::int, (m.variants->'poster'->>'width')::int, width),
               height = coalesce((m.variants->'master'->>'height')::int, (m.variants->'poster'->>'height')::int, height)
         where id = m.id;
      end if;
    elsif j.kind = 'publish_media' then
      update cake_desk.media set public = public || jsonb_build_object(j.payload->>'env', p_data->'public'), updated_at = now()
       where id = (j.payload->>'media_id')::uuid;
      for c in select * from cake_desk.commissions
                where env = j.payload->>'env' and pending_live is not null
                  and pending_live->'media' @> jsonb_build_array(jsonb_build_object('id', j.payload->>'media_id')) loop
        perform cake_desk._try_promote(c.id);
      end loop;
      perform cake_desk._bump(j.payload->>'env');
    elsif j.kind = 'verify' then
      ok := coalesce((p_data->>'ok')::boolean, false);
      select * into c from cake_desk.commissions where id = (j.payload->>'commission_id')::uuid for update;
      if coalesce((j.payload->>'hero')::boolean, false) then
        update cake_desk.placements set verify = jsonb_build_object('ok', ok, 'at', now(), 'checks', p_data->'checks')
         where env = j.payload->>'env' and slot = 'hero';
      end if;
      if ok then
        update cake_desk.commissions set release_state = 'published', release_detail = null,
               published_at = coalesce(published_at, now()),
               verify = jsonb_build_object('ok', true, 'at', now(), 'checks', p_data->'checks')
         where id = c.id;
      elsif coalesce((j.payload->>'recheck')::boolean, false) then
        update cake_desk.commissions set verify = jsonb_build_object('ok', false, 'at', now(), 'checks', p_data->'checks'),
               release_detail = 'Re-check failed; the public page may be stale or unreachable'
         where id = c.id;
      else
        update cake_desk.commissions set
               live = case when jsonb_typeof(j.payload->'prev_live') = 'object' then j.payload->'prev_live' end,
               live_revision = case when jsonb_typeof(j.payload->'prev_live') = 'object' then (j.payload->'prev_live'->>'revision')::int end,
               release_state = 'failed',
               release_detail = 'Public check failed; the previous version was kept',
               verify = jsonb_build_object('ok', false, 'at', now(), 'checks', p_data->'checks')
         where id = c.id;
        perform cake_desk._bump(c.env);
      end if;
    elsif j.kind = 'import_url' then
      update cake_desk.imports set status = 'ready', mime = p_data->>'mime', bytes = (p_data->>'bytes')::int
       where id = (j.payload->>'import_id')::uuid;
    end if;
    return jsonb_build_object('ok', true);
  end if;
  return jsonb_build_object('ok', false, 'error', 'unknown_op');
end
$function$
;

CREATE OR REPLACE FUNCTION cake_desk.api(op text, args jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'cake_desk', 'public', 'extensions', 'pg_temp'
AS $function$
declare
  a jsonb := coalesce(args, '{}'::jsonb);
  v_env text;
  r jsonb;
  c cake_desk.commissions;
  m cake_desk.media;
  f cake_desk.flavours;
  b cake_desk.batches;
  u cake_desk.uploads;
  v_id uuid;
  v_rev int;
  v_cnt int;
  v_bytes bytea;
  v_sniff jsonb;
  v_rule jsonb;
  x jsonb;
  v_text text;
  i int;
  snap jsonb;
  rv cake_desk.revisions;
  p cake_desk.placements;
begin
  case op

  when 'status' then
    v_env := cake_desk._env(a);
    return jsonb_build_object('ok', true,
      'connection', jsonb_build_object(
        'project', 'selkies-atelier-data (suxjcdqlkxiswsgqwzwg)',
        'database', current_database(), 'role', current_user, 'checked_at', now()),
      'env', v_env,
      'site_url', cake_desk._setting('site_url'),
      'catalogue_revision', cake_desk._setting('catalogue_rev') -> v_env,
      'last_published', (select jsonb_build_object('title', title, 'at', published_at, 'state', release_state)
                           from cake_desk.commissions where commissions.env = v_env and published_at is not null
                          order by published_at desc limit 1),
      'last_verified_at', (select max((verify->>'at')::timestamptz) from cake_desk.commissions c2 where c2.env = v_env),
      'counts', (select jsonb_object_agg(s, n) from (select release_state s, count(*) n from cake_desk.commissions c3
                   where c3.env = v_env and c3.status <> 'archived' group by 1) q),
      'jobs', (select jsonb_object_agg(s, n) from (select status s, count(*) n from cake_desk.jobs
                   where created_at > now() - interval '2 days' group by 1) q),
      'auto_publish', cake_desk._setting('auto_publish'),
      'preview_url', case when v_env = 'staging'
         then (cake_desk._setting('site_url') #>> '{}') || '?cake_preview=' || (cake_desk._setting('preview_token') #>> '{}') end,
      'vocab', cake_desk._setting('vocab'));

  when 'list' then
    v_env := cake_desk._env(a);
    return jsonb_build_object('ok', true, 'env', v_env,
      'catalogue_revision', cake_desk._setting('catalogue_rev') -> v_env,
      'commissions', coalesce((select jsonb_agg(cake_desk._commission_json(c2)
                       order by c2.pinned desc, c2.display_priority, c2.created_at desc)
                       from cake_desk.commissions c2
                      where c2.env = v_env and (c2.status <> 'archived' or coalesce((a->>'include_archived')::boolean, false))), '[]'),
      'unassigned', coalesce((select jsonb_agg(cake_desk._media_json(m2) order by m2.created_at)
                       from cake_desk.media m2 where m2.env = v_env and m2.commission_id is null and m2.status in ('uploading','stored','failed')), '[]'),
      'flavours', coalesce((select jsonb_agg(to_jsonb(f2) order by f2.sort, f2.name) from cake_desk.flavours f2), '[]'),
      'hero', (select to_jsonb(p2) from cake_desk.placements p2 where p2.env = v_env and p2.slot = 'hero'),
      'open_batches', coalesce((select jsonb_agg(to_jsonb(b2) order by b2.created_at desc)
                       from cake_desk.batches b2 where b2.env = v_env and b2.status = 'open'), '[]'),
      'auto_publish', cake_desk._setting('auto_publish'),
      'vocab', cake_desk._setting('vocab'));

  when 'get' then
    select * into c from cake_desk.commissions
     where id = nullif(a->>'id','')::uuid or anchor = a->>'anchor';
    if not found then perform cake_desk._fail('not_found', 'No commission with that id or anchor'); end if;
    return jsonb_build_object('ok', true, 'commission', cake_desk._commission_json(c),
      'live', c.live, 'pending_live', c.pending_live,
      'history', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'action', action, 'at', created_at,
                    'revision', revision, 'undone', undone) order by id desc), '[]')
                  from cake_desk.revisions where entity = 'commission' and entity_key = c.id::text));

  when 'thumbs' then
    return jsonb_build_object('ok', true, 'thumbs',
      coalesce((select jsonb_object_agg(id, thumb_b64) from cake_desk.media
                 where id in (select (jsonb_array_elements_text(a->'ids'))::uuid) and thumb_b64 is not null), '{}'));

  when 'create_batch' then
    v_env := cake_desk._env(a);
    insert into cake_desk.batches (env, note, via, publish_requested)
    values (v_env, cake_desk._text(a->>'note', 2000), coalesce(a->>'via','desk'), coalesce((a->>'publish_requested')::boolean, false))
    returning * into b;
    return jsonb_build_object('ok', true, 'batch', to_jsonb(b));

  when 'update_batch' then
    update cake_desk.batches set
      note = coalesce(cake_desk._text(a->>'note', 2000), note),
      plan = coalesce(a->'plan', plan),
      publish_requested = coalesce((a->>'publish_requested')::boolean, publish_requested),
      status = coalesce(a->>'status', status), updated_at = now()
     where id = (a->>'id')::uuid returning * into b;
    if not found then perform cake_desk._fail('not_found', 'No batch with that id'); end if;
    return jsonb_build_object('ok', true, 'batch', to_jsonb(b));

  when 'batch' then
    select * into b from cake_desk.batches where id = (a->>'id')::uuid;
    if not found then perform cake_desk._fail('not_found', 'No batch with that id'); end if;
    return jsonb_build_object('ok', true, 'batch', to_jsonb(b),
      'media', coalesce((select jsonb_agg(cake_desk._media_json(m2) order by m2.created_at)
                 from cake_desk.media m2 where m2.batch_id = b.id), '[]'),
      'commissions', coalesce((select jsonb_agg(cake_desk._commission_json(c2))
                 from cake_desk.commissions c2 where c2.batch_id = b.id
                    or c2.id in (select commission_id from cake_desk.media where batch_id = b.id)), '[]'));

  when 'begin_media' then
    v_env := cake_desk._env(a);
    if a->>'kind' not in ('image','video') then perform cake_desk._fail('unsupported', 'kind must be image or video'); end if;
    if coalesce(a->>'sha256','') !~ '^[0-9a-f]{64}$' then perform cake_desk._fail('invalid', 'sha256 must be 64 hex characters'); end if;
    select * into m from cake_desk.media where client_id = a->>'client_id';
    if found then
      return jsonb_build_object('ok', true, 'media', cake_desk._media_json(m), 'resumed', true,
        'received', (select coalesce(jsonb_object_agg(variant, parts_in), '{}') from (
            select u2.variant, (select count(*) from cake_desk.upload_chunks uc where uc.media_id = u2.media_id and uc.variant = u2.variant) parts_in
              from cake_desk.uploads u2 where u2.media_id = m.id) q));
    end if;
    select * into m from cake_desk.media where media.env = v_env and sha256 = a->>'sha256' and status <> 'archived';
    if found then
      return jsonb_build_object('ok', true, 'duplicate', true, 'media', cake_desk._media_json(m),
        'commission', (select jsonb_build_object('id', id, 'title', title, 'anchor', anchor)
                         from cake_desk.commissions where id = m.commission_id));
    end if;
    insert into cake_desk.media (client_id, env, batch_id, kind, sha256, source_name, width, height, duration_s,
                                 expected_variants, thumb_b64, focal_x, focal_y)
    values (a->>'client_id', v_env, nullif(a->>'batch_id','')::uuid, a->>'kind', a->>'sha256',
            cake_desk._text(a->>'source_name', 200), (a->>'width')::int, (a->>'height')::int,
            (a->>'duration_s')::numeric,
            case when a->>'kind' = 'video' then array['video','poster','w960','w480','og']
                 else array['master','w1600','w960','w480','og'] end,
            case when length(coalesce(a->>'thumb_b64','')) <= 60000 then a->>'thumb_b64' end,
            coalesce((a->>'focal_x')::numeric, 0.5), coalesce((a->>'focal_y')::numeric, 0.5))
    returning * into m;
    return jsonb_build_object('ok', true, 'media', cake_desk._media_json(m));

  when 'chunk' then
    v_id := (a->>'media_id')::uuid;
    v_rule := cake_desk._variant_rule(a->>'variant');
    if v_rule is null then perform cake_desk._fail('invalid', 'Unknown variant'); end if;
    select * into m from cake_desk.media where id = v_id;
    if not found or m.status not in ('uploading','failed') then
      perform cake_desk._fail('invalid', 'This media item is not accepting uploads');
    end if;
    if not (a->>'variant' = any(m.expected_variants)) then perform cake_desk._fail('invalid', 'Variant not expected for this item'); end if;
    insert into cake_desk.uploads (media_id, variant, mime, parts, bytes, sha256, width, height)
    values (v_id, a->>'variant', a->>'mime', (a->>'parts')::int, (a->>'bytes')::int, a->>'sha256',
            (a->>'width')::int, (a->>'height')::int)
    on conflict (media_id, variant) do nothing;
    v_bytes := decode(a->>'b64', 'base64');
    if length(v_bytes) > 1000000 then perform cake_desk._fail('too_large', 'Chunk over 1,000,000 bytes'); end if;
    insert into cake_desk.upload_chunks (media_id, variant, part, data)
    values (v_id, a->>'variant', (a->>'part')::int, v_bytes)
    on conflict (media_id, variant, part) do nothing;
    select count(*) into v_cnt from cake_desk.upload_chunks where media_id = v_id and variant = a->>'variant';
    return jsonb_build_object('ok', true, 'received', v_cnt);

  when 'finish_variant' then
    v_id := (a->>'media_id')::uuid;
    select * into u from cake_desk.uploads where media_id = v_id and variant = a->>'variant' for update;
    if not found then perform cake_desk._fail('not_found', 'No upload for that variant'); end if;
    if u.status in ('queued','stored') then
      return jsonb_build_object('ok', true, 'status', u.status, 'already', true);
    end if;
    select count(*) into v_cnt from cake_desk.upload_chunks where media_id = v_id and variant = u.variant;
    if v_cnt <> u.parts then
      return jsonb_build_object('ok', false, 'error', jsonb_build_object('code','incomplete',
        'message', format('%s of %s parts received', v_cnt, u.parts),
        'missing', (select jsonb_agg(g) from generate_series(0, u.parts - 1) g
                     where g not in (select part from cake_desk.upload_chunks where media_id = v_id and variant = u.variant))));
    end if;
    select string_agg(data, ''::bytea order by part) into v_bytes
      from cake_desk.upload_chunks where media_id = v_id and variant = u.variant;
    v_rule := cake_desk._variant_rule(u.variant);
    v_sniff := cake_desk._sniff(v_bytes);
    if length(v_bytes) <> u.bytes then
      perform cake_desk._fail('corrupt', 'Byte count does not match');
    elsif encode(digest(v_bytes, 'sha256'), 'hex') <> u.sha256 then
      perform cake_desk._fail('corrupt', 'Checksum does not match; please retry this file');
    elsif v_sniff->>'mime' is null or not (v_rule->'mimes' ? (v_sniff->>'mime')) or (v_sniff->>'mime') <> u.mime then
      perform cake_desk._fail('unsupported', 'File content is not the declared type');
    elsif length(v_bytes) > (v_rule->>'max')::int then
      perform cake_desk._fail('too_large', format('%s is over the %s byte limit', u.variant, v_rule->>'max'));
    elsif (v_rule->>'edge')::int > 0 and greatest((v_sniff->>'width')::int, (v_sniff->>'height')::int) > (v_rule->>'edge')::int then
      perform cake_desk._fail('too_large', format('%s is wider than %s px', u.variant, v_rule->>'edge'));
    end if;
    update cake_desk.uploads set status = 'queued',
           width = coalesce((v_sniff->>'width')::int, width), height = coalesce((v_sniff->>'height')::int, height)
     where media_id = v_id and variant = u.variant;
    perform cake_desk._enqueue('store_variant', jsonb_build_object('media_id', v_id, 'variant', u.variant));
    return jsonb_build_object('ok', true, 'status', 'queued');

  when 'media_status' then
    return jsonb_build_object('ok', true, 'media',
      coalesce((select jsonb_agg(cake_desk._media_json(m2)) from cake_desk.media m2
                 where m2.id in (select (jsonb_array_elements_text(a->'ids'))::uuid)), '[]'),
      'jobs', coalesce((select jsonb_agg(jsonb_build_object('id', j.id, 'kind', j.kind, 'status', j.status,
                 'error', j.error, 'payload', j.payload - 'prev_live'))
                 from cake_desk.jobs j where (j.payload->>'media_id') in (select jsonb_array_elements_text(a->'ids'))
                   and j.created_at > now() - interval '1 day'), '[]'));

  when 'kick' then
    v_cnt := 0;
    for x in select to_jsonb(j) from cake_desk.jobs j
              where (j.status in ('queued','dispatched') and coalesce(j.dispatched_at, j.created_at) < now() - interval '40 seconds')
                 or (j.status = 'running' and coalesce(j.dispatched_at, j.created_at) < now() - interval '3 minutes')
                 or (j.status = 'failed' and j.attempts < 4 and coalesce((a->>'retry_failed')::boolean, false))
              order by j.created_at limit 40 loop
      if (x->>'attempts')::int >= 5 then
        update cake_desk.jobs set status = 'failed', error = coalesce(error, 'Gave up after 5 attempts') where id = (x->>'id')::uuid;
      else
        update cake_desk.jobs set status = 'queued' where id = (x->>'id')::uuid and status = 'failed';
        perform cake_desk._dispatch((x->>'id')::uuid);
        v_cnt := v_cnt + 1;
      end if;
    end loop;
    return jsonb_build_object('ok', true, 'redispatched', v_cnt);

  when 'discard_media' then
    update cake_desk.media set status = 'archived', commission_id = null, is_cover = false, updated_at = now()
     where id = (a->>'id')::uuid and (public = '{}'::jsonb or coalesce((a->>'force')::boolean, false))
    returning * into m;
    if not found then perform cake_desk._fail('in_use', 'This photo is on the public page. Replace or hide its cake instead.'); end if;
    delete from cake_desk.upload_chunks where media_id = m.id;
    return jsonb_build_object('ok', true, 'media', cake_desk._media_json(m));

  when 'import_url' then
    v_text := btrim(a->>'url');
    if v_text !~* '^https://[a-z0-9.-]+(:443)?(/[^\s]*)?$' then
      perform cake_desk._fail('invalid_url', 'Use a plain https:// image link');
    end if;
    insert into cake_desk.imports (batch_id, url) values (nullif(a->>'batch_id','')::uuid, v_text) returning id into v_id;
    perform cake_desk._enqueue('import_url', jsonb_build_object('import_id', v_id, 'url', v_text));
    return jsonb_build_object('ok', true, 'import_id', v_id);

  when 'import_status' then
    return jsonb_build_object('ok', true, 'import',
      (select to_jsonb(i2) || jsonb_build_object('parts', (select count(*) from cake_desk.import_chunks ic where ic.import_id = i2.id))
         from cake_desk.imports i2 where i2.id = (a->>'id')::uuid));

  when 'import_chunk' then
    return jsonb_build_object('ok', true, 'b64',
      (select encode(data, 'base64') from cake_desk.import_chunks
        where import_id = (a->>'id')::uuid and part = (a->>'part')::int));

  when 'import_done' then
    update cake_desk.imports set status = 'used' where id = (a->>'id')::uuid;
    delete from cake_desk.import_chunks where import_id = (a->>'id')::uuid;
    return jsonb_build_object('ok', true);

  when 'save_commission' then
    v_env := cake_desk._env(a);
    perform cake_desk._check_vocab('occasions', (select array_agg(v) from jsonb_array_elements_text(coalesce(a->'occasions','[]')) v));
    perform cake_desk._check_vocab('formats', (select array_agg(v) from jsonb_array_elements_text(coalesce(a->'formats','[]')) v));
    if a ? 'flavour_slug' and nullif(a->>'flavour_slug','') is not null then
      select * into f from cake_desk.flavours where slug = a->>'flavour_slug';
      if not found then perform cake_desk._fail('not_found', 'Unknown flavour: ' || (a->>'flavour_slug')); end if;
    end if;
    if nullif(a->>'id','') is null then
      if cake_desk._text(a->>'title', 80) is null then perform cake_desk._fail('invalid', 'A short title is needed'); end if;
      insert into cake_desk.commissions (env, anchor, title, occasions, formats, flavour_id, flavour_source, flavour_line,
                                         detail, brief, private_notes, review_flags, display_priority, pinned, batch_id)
      values (v_env, cake_desk._anchor(a->>'title'), cake_desk._text(a->>'title', 80),
              coalesce((select array_agg(v) from jsonb_array_elements_text(a->'occasions') v), '{}'),
              coalesce((select array_agg(v) from jsonb_array_elements_text(a->'formats') v), '{}'),
              f.id, case when f.id is not null then coalesce(a->>'flavour_source', 'owner') end,
              cake_desk._text(a->>'flavour_line', 140), cake_desk._text(a->>'detail', 160), cake_desk._text(a->>'brief', 220),
              left(a->>'private_notes', 2000), coalesce(a->'review_flags', '[]'),
              coalesce((a->>'display_priority')::int, 100), coalesce((a->>'pinned')::boolean, false),
              nullif(a->>'batch_id','')::uuid)
      returning * into c;
      perform cake_desk._record('commission', c.id::text, 'create', '{}'::jsonb, c.revision);
    else
      c := cake_desk._get_commission((a->>'id')::uuid, (a->>'expected_revision')::int);
      snap := cake_desk._snapshot(c.id);
      update cake_desk.commissions set
        title = coalesce(cake_desk._text(a->>'title', 80), title),
        occasions = case when a ? 'occasions' then coalesce((select array_agg(v) from jsonb_array_elements_text(a->'occasions') v), '{}') else occasions end,
        formats = case when a ? 'formats' then coalesce((select array_agg(v) from jsonb_array_elements_text(a->'formats') v), '{}') else formats end,
        flavour_id = case when a ? 'flavour_slug' then f.id else flavour_id end,
        flavour_source = case when a ? 'flavour_slug' then (case when f.id is not null then coalesce(a->>'flavour_source','owner') end) else flavour_source end,
        flavour_line = case when a ? 'flavour_line' then cake_desk._text(a->>'flavour_line', 140) else flavour_line end,
        detail = case when a ? 'detail' then cake_desk._text(a->>'detail', 160) else detail end,
        brief = case when a ? 'brief' then cake_desk._text(a->>'brief', 220) else brief end,
        private_notes = case when a ? 'private_notes' then left(a->>'private_notes', 2000) else private_notes end,
        review_flags = case when a ? 'review_flags' then a->'review_flags' else review_flags end,
        display_priority = coalesce((a->>'display_priority')::int, display_priority),
        pinned = coalesce((a->>'pinned')::boolean, pinned),
        revision = revision + 1, updated_at = now()
       where id = c.id returning * into c;
      perform cake_desk._record('commission', c.id::text, coalesce(a->>'action','edit'), snap, c.revision);
    end if;
    return jsonb_build_object('ok', true, 'commission', cake_desk._commission_json(c));

  when 'assign_media' then
    c := cake_desk._get_commission((a->>'commission_id')::uuid, (a->>'expected_revision')::int);
    snap := cake_desk._snapshot(c.id);
    for x in select * from jsonb_array_elements(coalesce(a->'items','[]')) loop
      select * into m from cake_desk.media where id = (x->>'id')::uuid for update;
      if not found or m.status = 'archived' then perform cake_desk._fail('not_found', 'Unknown or archived media ' || (x->>'id')); end if;
      if m.env <> c.env then perform cake_desk._fail('invalid', 'Staging media cannot join a production cake'); end if;
      if x ? 'role' and nullif(x->>'role','') is not null and not (cake_desk._setting('vocab')->'roles' ? (x->>'role')) then
        perform cake_desk._fail('invalid_tag', 'Unknown role ' || (x->>'role'));
      end if;
      if (x->>'role') = 'first_cut_video' and m.kind <> 'video' then perform cake_desk._fail('invalid', 'Only a clip can be the first-cut video'); end if;
      if m.kind = 'video' and coalesce(x->>'role', m.role, 'first_cut_video') <> 'first_cut_video' then
        perform cake_desk._fail('invalid', 'A clip can only be the first-cut video');
      end if;
      update cake_desk.media set
        commission_id = c.id,
        role = case when x ? 'role' then nullif(x->>'role','') else coalesce(role, case when kind = 'video' then 'first_cut_video' end) end,
        sort = coalesce((x->>'sort')::int, sort),
        is_cover = coalesce((x->>'is_cover')::boolean, is_cover),
        alt = case when x ? 'alt' then cake_desk._text(x->>'alt', 200) else alt end,
        caption = case when x ? 'caption' then cake_desk._text(x->>'caption', 200) else caption end,
        focal_x = coalesce((x->>'focal_x')::numeric, focal_x), focal_y = coalesce((x->>'focal_y')::numeric, focal_y),
        visible_features = case when x ? 'visible_features' then coalesce((select array_agg(cake_desk._text(v, 40)) from jsonb_array_elements_text(x->'visible_features') v), '{}') else visible_features end,
        suggestion = coalesce(x->'suggestion', suggestion),
        private_notes = case when x ? 'private_notes' then left(x->>'private_notes', 1000) else private_notes end,
        updated_at = now()
       where id = m.id;
      if coalesce((x->>'is_cover')::boolean, false) then
        update cake_desk.media set is_cover = false where commission_id = c.id and id <> m.id;
      end if;
    end loop;
    v_rev := cake_desk._touch(c.id);
    perform cake_desk._record('commission', c.id::text, coalesce(a->>'action','assign_media'), snap, v_rev);
    select * into c from cake_desk.commissions where id = c.id;
    return jsonb_build_object('ok', true, 'commission', cake_desk._commission_json(c));

  when 'detach_media' then
    c := cake_desk._get_commission((a->>'commission_id')::uuid, (a->>'expected_revision')::int);
    snap := cake_desk._snapshot(c.id);
    update cake_desk.media set commission_id = null, is_cover = false, updated_at = now()
     where commission_id = c.id and id in (select (jsonb_array_elements_text(a->'ids'))::uuid);
    v_rev := cake_desk._touch(c.id);
    perform cake_desk._record('commission', c.id::text, 'detach_media', snap, v_rev);
    select * into c from cake_desk.commissions where id = c.id;
    return jsonb_build_object('ok', true, 'commission', cake_desk._commission_json(c));

  when 'reorder' then
    c := cake_desk._get_commission((a->>'commission_id')::uuid, (a->>'expected_revision')::int);
    snap := cake_desk._snapshot(c.id);
    i := 0;
    for x in select * from jsonb_array_elements(a->'ids') loop
      i := i + 1;
      update cake_desk.media set sort = i * 10, updated_at = now() where id = (x #>> '{}')::uuid and commission_id = c.id;
    end loop;
    v_rev := cake_desk._touch(c.id);
    perform cake_desk._record('commission', c.id::text, 'reorder', snap, v_rev);
    select * into c from cake_desk.commissions where id = c.id;
    return jsonb_build_object('ok', true, 'commission', cake_desk._commission_json(c));

  when 'replace_media' then
    c := cake_desk._get_commission((a->>'commission_id')::uuid, (a->>'expected_revision')::int);
    select * into m from cake_desk.media where id = (a->>'old_id')::uuid and commission_id = c.id;
    if not found then perform cake_desk._fail('not_found', 'That photo is not on this cake'); end if;
    if not exists (select 1 from cake_desk.media where id = (a->>'new_id')::uuid and status = 'stored' and media.env = c.env) then
      perform cake_desk._fail('not_ready', 'The new photo has not finished uploading');
    end if;
    snap := cake_desk._snapshot(c.id);
    update cake_desk.media n set commission_id = c.id, role = m.role, sort = m.sort, is_cover = m.is_cover,
           caption = case when coalesce((a->>'keep_caption')::boolean, true) then m.caption else n.caption end,
           alt = coalesce(cake_desk._text(a->>'alt', 200), n.alt),
           updated_at = now()
     where n.id = (a->>'new_id')::uuid;
    update cake_desk.media set commission_id = null, is_cover = false, updated_at = now() where id = m.id;
    v_rev := cake_desk._touch(c.id);
    perform cake_desk._record('commission', c.id::text, 'replace_media', snap, v_rev);
    update cake_desk.placements set front_media_id = (a->>'new_id')::uuid where front_media_id = m.id;
    update cake_desk.placements set reverse_media_id = (a->>'new_id')::uuid where reverse_media_id = m.id;
    select * into c from cake_desk.commissions where id = c.id;
    return jsonb_build_object('ok', true, 'commission', cake_desk._commission_json(c));

  when 'publish' then
    r := '[]'::jsonb;
    for v_id in select (jsonb_array_elements_text(a->'ids'))::uuid loop
      begin
        select * into c from cake_desk.commissions where id = v_id for update;
        if not found then perform cake_desk._fail('not_found', 'Unknown commission'); end if;
        if c.status = 'archived' then perform cake_desk._fail('archived', 'Restore this cake before publishing it'); end if;
        if exists (select 1 from jsonb_array_elements(c.review_flags) fl where not coalesce((fl->>'resolved')::boolean, false)) then
          perform cake_desk._fail('needs_review', 'Resolve the review flags first (crop or confirm visible personal details)');
        end if;
        if not exists (select 1 from cake_desk.media where commission_id = c.id and status = 'stored' and kind = 'image') then
          perform cake_desk._fail('no_photo', 'A cake needs at least one finished photo');
        end if;
        if exists (select 1 from cake_desk.media where commission_id = c.id and status = 'stored' and coalesce(alt,'') = '') then
          perform cake_desk._fail('missing_alt', 'Every photo needs alt text before publishing');
        end if;
        if exists (select 1 from cake_desk.media where commission_id = c.id and status in ('uploading','failed')) then
          perform cake_desk._fail('not_ready', 'Some photos on this cake are still uploading or failed');
        end if;
        snap := cake_desk._snapshot(c.id);
        update cake_desk.commissions set pending_live = cake_desk._build_live(c.id),
               release_state = case when live is null then 'release_pending' else release_state end,
               release_detail = 'Copying photos to the public store', updated_at = now()
         where id = c.id returning * into c;
        perform cake_desk._record('commission', c.id::text, 'publish', snap, c.revision);
        for m in select * from cake_desk.media where id in (select (y->>'id')::uuid from jsonb_array_elements(c.pending_live->'media') y)
                  and not (public ? c.env) loop
          perform cake_desk._enqueue('publish_media', jsonb_build_object('media_id', m.id, 'env', c.env));
        end loop;
        perform cake_desk._try_promote(c.id);
        select * into c from cake_desk.commissions where id = v_id;
        r := r || jsonb_build_array(jsonb_build_object('id', v_id, 'ok', true, 'release_state', c.release_state,
               'detail', c.release_detail, 'anchor', c.anchor));
      exception when others then
        r := r || jsonb_build_array(jsonb_build_object('id', v_id, 'ok', false,
               'error', case when left(SQLERRM,1) = '{' then SQLERRM::jsonb else jsonb_build_object('code','error','message',SQLERRM) end));
      end;
    end loop;
    return jsonb_build_object('ok', true, 'results', r);

  when 'unpublish' then
    c := cake_desk._get_commission((a->>'id')::uuid, (a->>'expected_revision')::int);
    snap := cake_desk._snapshot(c.id);
    update cake_desk.commissions set live = null, pending_live = null,
           status = case when coalesce((a->>'archive')::boolean, false) then 'archived' else status end,
           release_state = case when coalesce((a->>'archive')::boolean, false) then 'archived' else 'draft' end,
           release_detail = 'Hidden from the public page', revision = revision + 1, updated_at = now()
     where id = c.id returning * into c;
    perform cake_desk._record('commission', c.id::text, case when coalesce((a->>'archive')::boolean,false) then 'archive' else 'unpublish' end, snap, c.revision);
    if jsonb_typeof(snap->'commission'->'live') = 'object' then
      perform cake_desk._bump(c.env);
    end if;
    update cake_desk.placements set commission_id = null, front_media_id = null, reverse_media_id = null,
           revision = revision + 1, updated_at = now()
     where commission_id = c.id;
    return jsonb_build_object('ok', true, 'commission', cake_desk._commission_json(c));

  when 'restore' then
    c := cake_desk._get_commission((a->>'id')::uuid, (a->>'expected_revision')::int);
    snap := cake_desk._snapshot(c.id);
    update cake_desk.commissions set status = 'draft', release_state = 'draft', revision = revision + 1, updated_at = now()
     where id = c.id returning * into c;
    perform cake_desk._record('commission', c.id::text, 'restore', snap, c.revision);
    return jsonb_build_object('ok', true, 'commission', cake_desk._commission_json(c));

  when 'verify' then
    select * into c from cake_desk.commissions where id = (a->>'id')::uuid;
    if c.live is null then perform cake_desk._fail('not_live', 'This cake is not on the public page'); end if;
    perform cake_desk._enqueue('verify', jsonb_build_object('commission_id', c.id, 'env', c.env,
      'anchor', c.anchor, 'live_revision', c.live_revision, 'recheck', true));
    return jsonb_build_object('ok', true, 'queued', true);

  when 'rollback' then
    select * into rv from cake_desk.revisions
     where entity = 'commission' and not undone
       and (case when a ? 'revision_id' then id = (a->>'revision_id')::bigint
                 else entity_key = a->>'id' and (not (a ? 'action') or action = a->>'action') end)
       and action <> 'create' and action not like 'undo:%'
     order by id desc limit 1;
    if not found then perform cake_desk._fail('nothing_to_undo', 'No earlier version to restore'); end if;
    c := cake_desk._get_commission(rv.entity_key::uuid, null);
    snap := cake_desk._snapshot(c.id);
    perform cake_desk._restore(rv.snapshot);
    update cake_desk.revisions set undone = true where id = rv.id;
    select * into c from cake_desk.commissions where id = rv.entity_key::uuid;
    perform cake_desk._record('commission', c.id::text, 'undo:' || rv.action, snap, c.revision);
    if c.live is not null or jsonb_typeof(snap->'commission'->'live') = 'object' then
      perform cake_desk._bump(c.env);
      for m in select * from cake_desk.media where id in (select (y->>'id')::uuid from jsonb_array_elements(coalesce(c.live->'media','[]')) y)
                and not (public ? c.env) loop
        perform cake_desk._enqueue('publish_media', jsonb_build_object('media_id', m.id, 'env', c.env));
      end loop;
      if c.live is not null then
        perform cake_desk._enqueue('verify', jsonb_build_object('commission_id', c.id, 'env', c.env,
          'anchor', c.anchor, 'live_revision', c.live_revision, 'recheck', true));
      end if;
    end if;
    return jsonb_build_object('ok', true, 'undone', jsonb_build_object('action', rv.action, 'at', rv.created_at),
      'commission', cake_desk._commission_json(c));

  when 'set_hero' then
    v_env := cake_desk._env(a);
    select * into p from cake_desk.placements where placements.env = v_env and slot = 'hero' for update;
    if found and a ? 'expected_revision' and (a->>'expected_revision')::int <> p.revision then
      perform cake_desk._fail('conflict', 'The hero was changed elsewhere. Reload and try again.');
    end if;
    snap := coalesce(to_jsonb(p), '{}'::jsonb);
    if nullif(a->>'commission_id','') is null then
      insert into cake_desk.placements (env, slot) values (v_env, 'hero')
      on conflict (env, slot) do update set commission_id = null, front_media_id = null, reverse_media_id = null,
        revision = cake_desk.placements.revision + 1, updated_at = now()
      returning * into p;
    else
      select * into c from cake_desk.commissions where id = (a->>'commission_id')::uuid;
      if c.live is null or c.env <> v_env then perform cake_desk._fail('not_live', 'Publish this cake before making it the hero'); end if;
      if not exists (select 1 from jsonb_array_elements(c.live->'media') y where (y->>'id') = a->>'front_media_id') then
        perform cake_desk._fail('invalid', 'The front photo must be a published photo of this cake');
      end if;
      if nullif(a->>'reverse_media_id','') is not null then
        if not exists (select 1 from jsonb_array_elements(c.live->'media') y where (y->>'id') = a->>'reverse_media_id') then
          perform cake_desk._fail('invalid', 'The reverse must be a published photo of the same cake. A slice from another cake is never shown as this one''s inside.');
        end if;
        if (select role from cake_desk.media where id = (a->>'reverse_media_id')::uuid) not in ('slice','closeup') then
          perform cake_desk._fail('invalid', 'The reverse must be this cake''s slice or close-up');
        end if;
      end if;
      insert into cake_desk.placements (env, slot, commission_id, front_media_id, reverse_media_id, pinned)
      values (v_env, 'hero', c.id, (a->>'front_media_id')::uuid, nullif(a->>'reverse_media_id','')::uuid, coalesce((a->>'pinned')::boolean, true))
      on conflict (env, slot) do update set commission_id = excluded.commission_id,
        front_media_id = excluded.front_media_id, reverse_media_id = excluded.reverse_media_id,
        pinned = excluded.pinned, revision = cake_desk.placements.revision + 1, updated_at = now()
      returning * into p;
    end if;
    perform cake_desk._record('placement', v_env || ':hero', 'set_hero', snap, p.revision);
    perform cake_desk._bump(v_env);
    if p.commission_id is not null then
      perform cake_desk._enqueue('verify', jsonb_build_object('commission_id', p.commission_id, 'env', v_env,
        'anchor', c.anchor, 'live_revision', c.live_revision, 'hero', true, 'recheck', true));
    end if;
    return jsonb_build_object('ok', true, 'hero', to_jsonb(p));

  when 'undo_hero' then
    v_env := cake_desk._env(a);
    select * into rv from cake_desk.revisions where entity = 'placement' and entity_key = v_env || ':hero' and not undone order by id desc limit 1;
    if not found then perform cake_desk._fail('nothing_to_undo', 'No earlier hero to restore'); end if;
    update cake_desk.placements set commission_id = (rv.snapshot->>'commission_id')::uuid,
      front_media_id = (rv.snapshot->>'front_media_id')::uuid, reverse_media_id = (rv.snapshot->>'reverse_media_id')::uuid,
      revision = revision + 1, updated_at = now()
     where placements.env = v_env and slot = 'hero' returning * into p;
    update cake_desk.revisions set undone = true where id = rv.id;
    perform cake_desk._bump(v_env);
    return jsonb_build_object('ok', true, 'hero', to_jsonb(p));

  when 'save_flavour' then
    select * into f from cake_desk.flavours where slug = a->>'slug' for update;
    if found then
      if a ? 'expected_revision' and (a->>'expected_revision')::int <> f.revision then
        perform cake_desk._fail('conflict', 'This flavour was changed elsewhere. Reload and try again.');
      end if;
      perform cake_desk._record('flavour', f.slug, 'edit', to_jsonb(f), f.revision);
      update cake_desk.flavours set
        name = coalesce(cake_desk._text(a->>'name', 80), name),
        layers = case when a ? 'layers' then cake_desk._text(a->>'layers', 300) else layers end,
        egg = coalesce(a->>'egg', egg), wholewheat = coalesce(a->>'wholewheat', wholewheat),
        cafe_product_slug = case when a ? 'cafe_product_slug' then nullif(a->>'cafe_product_slug','') else cafe_product_slug end,
        celebration_eligible = coalesce((a->>'celebration_eligible')::boolean, celebration_eligible),
        approved = coalesce((a->>'approved')::boolean, approved),
        source = coalesce(cake_desk._text(a->>'source', 300), source),
        sort = coalesce((a->>'sort')::int, sort),
        slice_media_id = case when a ? 'slice_media_id' then nullif(a->>'slice_media_id','')::uuid else slice_media_id end,
        private_notes = case when a ? 'private_notes' then a->>'private_notes' else private_notes end,
        revision = revision + 1, updated_at = now()
       where id = f.id returning * into f;
    else
      if cake_desk._slug(a->>'slug') is null or cake_desk._text(a->>'name', 80) is null then
        perform cake_desk._fail('invalid', 'A flavour needs a slug and a name');
      end if;
      insert into cake_desk.flavours (slug, name, layers, egg, wholewheat, cafe_product_slug, celebration_eligible, approved, source, sort)
      values (cake_desk._slug(a->>'slug'), cake_desk._text(a->>'name', 80), cake_desk._text(a->>'layers', 300),
              coalesce(a->>'egg','unknown'), coalesce(a->>'wholewheat','unknown'), nullif(a->>'cafe_product_slug',''),
              coalesce((a->>'celebration_eligible')::boolean, false), coalesce((a->>'approved')::boolean, false),
              cake_desk._text(a->>'source', 300), coalesce((a->>'sort')::int, 100))
      returning * into f;
    end if;
    if f.slice_media_id is not null and not exists (select 1 from cake_desk.media where id = f.slice_media_id and public ? 'production') then
      perform cake_desk._enqueue('publish_media', jsonb_build_object('media_id', f.slice_media_id, 'env', 'production'));
    end if;
    perform cake_desk._bump('production'); perform cake_desk._bump('staging');
    return jsonb_build_object('ok', true, 'flavour', to_jsonb(f));

  when 'missing_flavours' then
    v_env := cake_desk._env(a);
    return jsonb_build_object('ok', true, 'cakes', coalesce((select jsonb_agg(jsonb_build_object(
        'id', id, 'title', title, 'anchor', anchor, 'flavour_line', flavour_line))
        from cake_desk.commissions
       where commissions.env = v_env and live is not null
         and (flavour_id is null or not exists (select 1 from cake_desk.flavours fl where fl.id = flavour_id and fl.approved))), '[]'));

  when 'catalogue' then
    return jsonb_build_object('ok', true, 'catalogue', cake_desk._catalogue(cake_desk._env(a)));

  when 'set_setting' then
    if a->>'key' not in ('auto_publish') then perform cake_desk._fail('invalid', 'Only auto_publish can be changed here'); end if;
    update cake_desk.settings set value = a->'value', updated_at = now() where key = a->>'key';
    return jsonb_build_object('ok', true, 'auto_publish', cake_desk._setting('auto_publish'));

  when 'cleanup_staging' then
    update cake_desk.placements set commission_id = null, front_media_id = null, reverse_media_id = null where env = 'staging';
    update cake_desk.media set status = 'archived', commission_id = null where env = 'staging';
    update cake_desk.commissions set status = 'archived', live = null, pending_live = null, release_state = 'archived' where env = 'staging';
    delete from cake_desk.upload_chunks where media_id in (select id from cake_desk.media where env = 'staging');
    perform cake_desk._bump('staging');
    return jsonb_build_object('ok', true);

  else
    perform cake_desk._fail('unknown_op', 'Unknown op: ' || coalesce(op, 'null'));
  end case;
  return jsonb_build_object('ok', false);
exception when others then
  return jsonb_build_object('ok', false, 'error',
    case when left(SQLERRM, 1) = '{' then SQLERRM::jsonb
         else jsonb_build_object('code', 'error', 'message', SQLERRM, 'sqlstate', SQLSTATE) end);
end
$function$
;

revoke all on function cake_desk.api(text, jsonb) from public, anon, authenticated;
revoke all on function public.cake_catalogue(text, text) from public;
grant execute on function public.cake_catalogue(text, text) to anon, authenticated, service_role;
revoke all on function public.cake_desk_worker(uuid, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.cake_desk_worker(uuid, text, text, jsonb) to service_role;
