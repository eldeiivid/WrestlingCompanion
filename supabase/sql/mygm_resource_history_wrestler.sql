-- Run once in the Supabase SQL Editor.
--
-- Budget history: adds the wrestler of each contract movement to
-- wc_get_mygm_resource_history, so signings and extensions can show the wrestler's
-- photo and link to the profile (design/redesign/c-budget.html).
--
-- Based on the definition exported on 4 December 2026
-- (supabase/exports/07_funciones.csv, md5 7db9761b29c1bb0fd782932ab0d5cc37), the same as
-- supabase/sql/mygm_resources.sql. Before running it, compare with the live definition:
--   select md5(prosrc) from pg_proc where oid = 'public.wc_get_mygm_resource_history(uuid,text,integer,integer,integer,integer)'::regprocedure;
-- If the hash differs, the live function changed after the export: merge by hand.
--
-- Additive change only: every existing field keeps its name, type and meaning.
-- New field per movement:
--   wrestler: { id, name, slug, image_url } of wc_roster_memberships.wrestler_id when the
--     movement has a roster_membership_id (contract signings and extensions); otherwise null.
-- Same signature and security invoker, so existing grants and RLS are kept.
begin;

create or replace function public.wc_get_mygm_resource_history(p_game_id uuid, p_resource text, p_page integer DEFAULT 1, p_page_size integer DEFAULT 25, p_from_tick integer DEFAULT NULL::integer, p_to_tick integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare
  v_game public.wc_games%rowtype; v_settings public.wc_mygm_settings%rowtype;
  v_from integer; v_to integer; v_count numeric; v_rows jsonb;
begin
  if auth.uid() is null then raise exception 'Authentication is required.'; end if;
  if p_resource is null or p_resource not in ('money','fans') then
    raise exception 'Resource must be money or fans.'; end if;
  if p_page is null or p_page not between 1 and 10000 or p_page_size is null
    or p_page_size not between 1 and 100 then
    raise exception 'Page must be between 1 and 10000 and page size between 1 and 100.'; end if;
  select * into v_game from public.wc_games where id=p_game_id and owner_id=auth.uid() and mode='mygm';
  if not found then raise exception 'Career could not be found.'; end if;
  select * into v_settings from public.wc_mygm_settings where game_id=p_game_id;
  if not found then raise exception 'Career settings could not be found.'; end if;
  v_to := coalesce(p_to_tick,v_game.current_tick);
  v_from := coalesce(p_from_tick,greatest(v_settings.start_tick::bigint,v_to::bigint-49)::integer);
  if v_from < v_settings.start_tick or v_to > v_game.current_tick or v_from > v_to
    or v_to::bigint-v_from::bigint > 499 then
    raise exception 'Choose between 1 and 500 weeks within the career calendar.'; end if;
  with filtered as materialized (
    select m.* from public.wc_mygm_resource_movements(p_game_id,p_resource) m
    where m.tick between v_from and v_to
  ), page as (
    select * from filtered order by tick desc,id desc
    limit p_page_size offset (p_page::bigint-1)*p_page_size
  ) select (select count(*) from filtered),coalesce(jsonb_agg(jsonb_build_object(
    'id',m.id,'tick',m.tick,'season',((m.tick-1)/50)+1,'week',((m.tick-1)%50)+1,
    'amount',m.amount::text,'description',m.description,'origin',m.origin,'category',m.category,
    'event_id',m.event_id,'segment_id',m.segment_id,'roster_membership_id',m.roster_membership_id,
    'request_id',m.request_id,
    'wrestler',(
      select jsonb_build_object('id',w.id,'name',w.name,'slug',w.slug,'image_url',w.image_url)
      from public.wc_roster_memberships rm
      join public.wc_game_wrestlers w on w.game_id=rm.game_id and w.id=rm.wrestler_id
      where rm.game_id=p_game_id and rm.id=m.roster_membership_id)
    ) order by m.tick desc,m.id desc),'[]'::jsonb)
  into v_count,v_rows from page m;
  return jsonb_build_object('career_id',p_game_id,'resource',p_resource,
    'enabled',case when p_resource='money' then v_settings.finances_enabled else v_settings.fans_enabled end,
    'current_tick',v_game.current_tick,'start_tick',v_settings.start_tick,
    'from_tick',v_from,'to_tick',v_to,'page',p_page,'page_size',p_page_size,
    'total_count',v_count::text,'has_next',p_page::numeric*p_page_size<v_count,'movements',v_rows);
end;
$function$;

commit;
