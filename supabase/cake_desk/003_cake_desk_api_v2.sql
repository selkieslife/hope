-- Applied as migration cake_desk_005_api_v2_batched_uploads (5 Dec 2026).
-- The desk calls cake_desk.api_v2 for everything. It is cake_desk.api plus:
--   begin_media: a removed (archived) upload no longer blocks re-adding the same file
--   put_parts:   several chunks in one call; each variant is finished as soon as all its parts are in
create or replace function cake_desk.api_v2(op text, args jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
set search_path = cake_desk, public, extensions, pg_temp
as $fn$
declare
  a jsonb := coalesce(args, '{}'::jsonb);
  it jsonb; r jsonb; fin jsonb; results jsonb := '[]'::jsonb;
begin
  if op = 'begin_media' then
    update cake_desk.media set client_id = null
     where client_id = a->>'client_id' and status = 'archived';
    return cake_desk.api('begin_media', a);
  elsif op = 'put_parts' then
    for it in select * from jsonb_array_elements(coalesce(a->'items', '[]')) loop
      r := cake_desk.api('chunk', it);
      if not coalesce((r->>'ok')::boolean, false) then
        return jsonb_build_object('ok', false, 'error', r->'error', 'results', results,
          'failed', jsonb_build_object('variant', it->>'variant', 'part', it->>'part'));
      end if;
      fin := null;
      if (r->>'received')::int >= (it->>'parts')::int then
        fin := cake_desk.api('finish_variant', jsonb_build_object('media_id', it->>'media_id', 'variant', it->>'variant'));
        if not coalesce((fin->>'ok')::boolean, false) then
          return jsonb_build_object('ok', false, 'error', fin->'error', 'results', results,
            'failed', jsonb_build_object('variant', it->>'variant', 'part', it->>'part'));
        end if;
      end if;
      results := results || jsonb_build_array(jsonb_build_object('variant', it->>'variant', 'part', (it->>'part')::int,
        'received', (r->>'received')::int, 'finished', fin is not null));
    end loop;
    return jsonb_build_object('ok', true, 'results', results);
  end if;
  return cake_desk.api(op, a);
end
$fn$;
revoke all on function cake_desk.api_v2(text, jsonb) from public, anon, authenticated;
