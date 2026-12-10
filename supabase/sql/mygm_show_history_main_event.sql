-- Run once in the Supabase SQL Editor.
--
-- Show history: adds the main event of every show to wc_get_mygm_show_history,
-- so the history list can show its faces (design/redesign/c-history.html).
--
-- Based on the definition exported on 4 December 2026
-- (supabase/exports/07_funciones.csv, md5 6b074bc1e4917d26b934c936e8fe6ea3).
-- Before running it, compare with the live definition:
--   select md5(prosrc) from pg_proc where oid = 'public.wc_get_mygm_show_history(uuid,integer,integer)'::regprocedure;
-- If the hash differs, the live function changed after the export: merge by hand.
--
-- Additive change only: every existing field keeps its name, type and meaning.
-- New field per show:
--   main_event: null when the show has no match, otherwise
--     { segment_id, outcome, participants: [{ wrestler_id, name, image_url, side, result }] }
-- The main event is the match with the highest position on the card: the same
-- rule as the record book (main_event_position) and the dashboard latest show.
-- Same signature, so existing grants are kept.
begin;

create or replace function public.wc_get_mygm_show_history(
  p_game_id uuid,
  p_page integer default 1,
  p_page_size integer default 10
) returns jsonb
language plpgsql
stable
set search_path = ''
as $function$
declare
  v_total_count bigint;
  v_total_pages integer;
  v_page integer;
  v_offset bigint;
  v_shows jsonb;
begin
  if auth.uid() is null then
    raise exception 'Authentication is required.';
  end if;

  if not exists (
    select 1
    from public.wc_games
    where id = p_game_id
      and owner_id = auth.uid()
      and mode = 'mygm'
  ) then
    raise exception 'Career could not be found.';
  end if;

  if p_page is null or p_page < 1 then
    raise exception 'The page must be a positive number.';
  end if;

  if p_page_size is null
     or p_page_size < 1
     or p_page_size > 20 then
    raise exception 'The page size must be between 1 and 20.';
  end if;

  select count(*)
  into v_total_count
  from public.wc_events
  where game_id = p_game_id
    and status = 'completed';

  v_total_pages := greatest(
    1,
    ceil(v_total_count::numeric / p_page_size)::integer
  );

  v_page := least(p_page, v_total_pages);
  v_offset := (v_page::bigint - 1) * p_page_size;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', e.id,
        'name', e.name,
        'kind', e.kind,
        'tick', e.tick,

        'season', ((e.tick - 1) / 50) + 1,
        'week', mod(e.tick - 1, 50) + 1,

        'show_type', case
          when e.kind = 'special' then 'special'
          when e.kind = 'ple' then 'ple'
          when mod(e.tick, 5) = 4 then 'go_home'
          else 'weekly'
        end,

        'rating', e.rating,
        'completed_at', e.completed_at,

        'match_count', (
          select count(*)
          from public.wc_segments s
          where s.game_id = e.game_id
            and s.event_id = e.id
            and s.kind = 'match'
        ),

        'promo_count', (
          select count(*)
          from public.wc_segments s
          where s.game_id = e.game_id
            and s.event_id = e.id
            and s.kind = 'promo'
        ),

        'main_event', (
          select jsonb_build_object(
            'segment_id', me.id,
            'outcome', m.outcome,
            'participants', (
              select coalesce(
                jsonb_agg(
                  jsonb_build_object(
                    'wrestler_id', mp.wrestler_id,
                    'name', w.name,
                    'image_url', w.image_url,
                    'side', mp.side,
                    'result', mp.result
                  )
                  order by mp.side, w.name, w.id
                ),
                '[]'::jsonb
              )
              from public.wc_match_participants mp
              join public.wc_game_wrestlers w
                on w.game_id = mp.game_id
               and w.id = mp.wrestler_id
              where mp.game_id = me.game_id
                and mp.segment_id = me.id
            )
          )
          from public.wc_segments me
          left join public.wc_matches m
            on m.game_id = me.game_id
           and m.segment_id = me.id
          where me.game_id = e.game_id
            and me.event_id = e.id
            and me.kind = 'match'
          order by me.position desc, me.id desc
          limit 1
        )
      )
      order by e.tick desc, e.id desc
    ),
    '[]'::jsonb
  )
  into v_shows
  from (
    select *
    from public.wc_events
    where game_id = p_game_id
      and status = 'completed'
    order by tick desc, id desc
    limit p_page_size
    offset v_offset
  ) e;

  return jsonb_build_object(
    'career_id', p_game_id,
    'page', v_page,
    'page_size', p_page_size,
    'total_count', v_total_count,
    'total_pages', v_total_pages,
    'shows', v_shows
  );
end;
$function$;

commit;
