-- Run once in the Supabase SQL Editor.
--
-- Record Book: adds the main event of every show to the "best_shows" ranking of
-- wc_get_mygm_rating_records, so its podium and cards can show the faces of the
-- match that closed the show (design/redesign/c-record-book.html).
--
-- Based on the definition exported on 4 December 2026
-- (supabase/exports/07_funciones.csv, md5 362ac83bcb6289d98ecce36c52a3441c).
-- Before running it, compare with the live definition:
--   select md5(prosrc) from pg_proc where oid = 'public.wc_get_mygm_rating_records(uuid,text,integer,integer)'::regprocedure;
-- If the hash differs, the live function changed after the export: merge by hand.
--
-- Additive change only: every existing field keeps its name, type and meaning.
-- New field per item:
--   main_event: null for "best_matches" items and for a show without matches;
--     otherwise { segment_id, outcome, participants: [{ wrestler_id, name, image_url, side, result }] }
-- The main event is the match with the highest position on the card: the same rule as
-- wc_get_mygm_show_history (supabase/sql/mygm_show_history_main_event.sql).
-- Same signature, so existing grants are kept.
begin;

create or replace function public.wc_get_mygm_rating_records(p_game_id uuid, p_record text DEFAULT 'best_shows'::text, p_page integer DEFAULT 1, p_page_size integer DEFAULT 10)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare
  v_game public.wc_games%rowtype;
  v_result jsonb;
begin
  if auth.uid() is null then
    raise exception 'Authentication is required.';
  end if;

  select *
  into v_game
  from public.wc_games
  where id = p_game_id
    and owner_id = auth.uid()
    and mode = 'mygm';

  if not found then
    raise exception 'Career could not be found.';
  end if;

  if p_record is null
    or p_record not in ('best_shows', 'best_matches')
  then
    raise exception 'Invalid rating record.';
  end if;

  if p_page is null or p_page < 1 then
    raise exception 'Page must be greater than zero.';
  end if;

  if p_page_size is null or p_page_size not between 1 and 20 then
    raise exception 'Page size must be between 1 and 20.';
  end if;

  with scored as (
    select
      e.id as record_id,
      'show'::text as record_kind,
      e.rating as record_value,

      e.id as event_id,
      e.name as event_name,
      e.kind as event_kind,
      e.tick,
      e.rating as event_rating,

      null::uuid as segment_id,
      null::smallint as position,
      null::text as format_name,
      null::text as stipulation_name

    from public.wc_events e
    where e.game_id = p_game_id
      and e.status = 'completed'
      and e.rating is not null
      and p_record = 'best_shows'

    union all

    select
      s.id as record_id,
      'match'::text as record_kind,
      s.rating as record_value,

      e.id as event_id,
      e.name as event_name,
      e.kind as event_kind,
      e.tick,
      e.rating as event_rating,

      s.id as segment_id,
      s.position,
      f.name as format_name,
      st.name as stipulation_name

    from public.wc_segments s
    join public.wc_events e
      on e.game_id = s.game_id
     and e.id = s.event_id
    join public.wc_matches m
      on m.game_id = s.game_id
     and m.segment_id = s.id
    join public.wc_match_formats f
      on f.id = m.format_id
    left join public.wc_stipulations st
      on st.id = m.stipulation_id
    where s.game_id = p_game_id
      and s.kind = 'match'
      and e.status = 'completed'
      and s.rating is not null
      and p_record = 'best_matches'
  ),
  ranked as (
    select
      r.*,

      rank() over (
        order by r.record_value desc
      ) as rank,

      row_number() over (
        order by
          r.record_value desc,
          r.tick,
          r.event_id,
          r.position nulls first,
          r.record_id
      ) as row_number

    from scored r
  ),
  totals as (
    select count(*)::integer as total_count
    from ranked
  ),
  pagination as (
    select
      total_count,
      (
        total_count / p_page_size
        + case
            when mod(total_count, p_page_size) > 0 then 1
            else 0
          end
      ) as total_pages
    from totals
  ),
  page_info as (
    select
      total_count,
      total_pages,
      least(p_page, greatest(total_pages, 1)) as current_page
    from pagination
  ),
  page_items as (
    select r.*
    from ranked r
    cross join page_info pi
    where r.row_number >
      (pi.current_page::bigint - 1) * p_page_size
      and r.row_number <=
        pi.current_page::bigint * p_page_size
  )
  select jsonb_build_object(
    'career_id', p_game_id,
    'current_tick', v_game.current_tick,
    'record', p_record,
    'page', pi.current_page,
    'page_size', p_page_size,
    'total_count', pi.total_count,
    'total_pages', pi.total_pages,

    'items', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'id', r.record_id,
            'kind', r.record_kind,
            'rank', r.rank,
            'record_value', r.record_value,

            'event', jsonb_build_object(
              'id', r.event_id,
              'name', r.event_name,
              'kind', r.event_kind,
              'tick', r.tick,
              'season', ((r.tick - 1) / 50) + 1,
              'week', mod(r.tick - 1, 50) + 1,
              'rating', r.event_rating
            ),

            'main_event',
              case
                when r.record_kind <> 'show' then null
                else (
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
                  where me.game_id = p_game_id
                    and me.event_id = r.event_id
                    and me.kind = 'match'
                  order by me.position desc, me.id desc
                  limit 1
                )
              end,

            'match',
              case
                when r.record_kind = 'show' then null
                else jsonb_build_object(
                  'segment_id', r.segment_id,
                  'position', r.position,
                  'format_name', r.format_name,
                  'stipulation_name', r.stipulation_name,
                  'rating', r.record_value,

                  'participants', (
                    select coalesce(
                      jsonb_agg(
                        jsonb_build_object(
                          'wrestler_id', w.id,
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
                    where mp.game_id = p_game_id
                      and mp.segment_id = r.segment_id
                  )
                )
              end
          )
          order by r.row_number
        ),
        '[]'::jsonb
      )
      from page_items r
    )
  )
  into v_result
  from page_info pi;

  return v_result;
end;
$function$;

commit;
