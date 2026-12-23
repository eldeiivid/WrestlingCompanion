-- Comprueba 01, 02 y 03 con datos de prueba y lo revierte todo al final.
-- Ejecutar como postgres, después de instalar los tres scripts.
begin;
insert into auth.users (id, email) values
  ('a0000000-0000-4000-8000-000000000001', 'universe-check-1@example.invalid'),
  ('a0000000-0000-4000-8000-000000000002', 'universe-check-2@example.invalid');

create function pg_temp.fails(p_sql text, p_label text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
    set constraints all immediate;
  exception when others then
    set constraints all deferred;
    raise notice 'PASS %', p_label;
    return;
  end;
  raise exception 'FAIL %: se aceptó', p_label;
end $$;
create function pg_temp.ok(p_cond boolean, p_label text) returns void language plpgsql as $$
begin
  if p_cond is not true then raise exception 'FAIL %', p_label; end if;
  raise notice 'PASS %', p_label;
end $$;

set local role authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-4000-8000-000000000001', true),
       set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000001","role":"authenticated"}', true);

do $$
declare
  g uuid := gen_random_uuid(); raw uuid; sd uuid; w uuid[]; dv uuid; tdv uuid; title uuid; tag uuid;
  team uuid; team2 uuid; st uuid; st2 uuid; ple uuid; ev uuid; n1 uuid; seg uuid; reign uuid; story uuid; ch uuid;
  tour uuid; en uuid[]; m1 uuid; m2 uuid; fin uuid; i int; n int;
begin
  -- Fecha
  perform pg_temp.ok((select (year, month, week, day) = (1, 1, 1, 1) from public.wc_universe_date(1)), 'día 1');
  perform pg_temp.ok((select (year, month, week, day) = (1, 12, 4, 7) from public.wc_universe_date(336)), 'último día del año 1');
  perform pg_temp.ok((select (year, month, week, day) = (2, 4, 3, 6) from public.wc_universe_date(336 + 84 + 14 + 6)), 'sábado de abril, año 2');

  -- Universo, shows y luchadores
  insert into public.wc_games (id, owner_id, name, mode, current_tick) values (g, auth.uid(), 'Check', 'universe', 1);
  insert into public.wc_universe_settings (game_id) values (g);
  insert into public.wc_universe_seasons (game_id, year) values (g, 1);
  insert into public.wc_game_brands (game_id, name, weekly_day, ring) values (g, 'Raw', 1, 'Red ropes') returning id into raw;
  insert into public.wc_game_brands (game_id, name, weekly_day) values (g, 'SmackDown', 5) returning id into sd;
  with x as (insert into public.wc_game_wrestlers (game_id, name, gender, role, overall)
    select g, 'Custom ' || k, 'male', 'face', 80 from generate_series(1, 32) k returning id)
    select array_agg(id) into w from x;
  insert into public.wc_roster_memberships (game_id, wrestler_id, brand_id, joined_tick, acquisition_type)
    select g, w[k], case when k <= 16 then raw else sd end, 1, 'custom' from generate_series(1, 30) k;
  perform pg_temp.fails(format('insert into public.wc_roster_memberships (game_id, wrestler_id, brand_id, joined_tick, acquisition_type) values (%L,%L,%L,1,''transfer'')', g, w[1], sd), 'un luchador no puede estar en dos shows');
  update public.wc_roster_memberships set left_tick = 1 where game_id = g and wrestler_id = w[1];
  insert into public.wc_roster_memberships (game_id, wrestler_id, brand_id, joined_tick, acquisition_type) values (g, w[1], sd, 1, 'transfer');
  perform pg_temp.ok((select count(*) = 2 from public.wc_roster_memberships where game_id = g and wrestler_id = w[1]), 'el traspaso conserva el historial');

  -- Turns
  update public.wc_game_wrestlers set role = 'heel' where id = w[1];
  perform pg_temp.ok((select count(*) = 1 from public.wc_wrestler_turns where wrestler_id = w[1] and to_role = 'heel'), 'turn registrado');
  update public.wc_game_wrestlers set role = 'face' where id = w[1];
  perform pg_temp.ok(not exists (select 1 from public.wc_wrestler_turns where wrestler_id = w[1]), 'corregir el turn el mismo día no deja rastro');

  -- Divisiones y títulos
  insert into public.wc_divisions (game_id, name, gender, kind) values (g, 'Men''s Singles', 'male', 'singles') returning id into dv;
  insert into public.wc_divisions (game_id, name, gender, kind) values (g, 'Men''s Tag', 'male', 'tag_team') returning id into tdv;
  insert into public.wc_game_titles (game_id, brand_id, name, gender, division, category, division_id) values (g, raw, 'World', 'male', 'singles', 'world', dv) returning id into title;
  insert into public.wc_game_titles (game_id, brand_id, name, gender, division, category, division_id) values (g, raw, 'Tag', 'male', 'tag_team', 'tag_team', tdv) returning id into tag;
  perform pg_temp.fails(format('insert into public.wc_game_titles (game_id, name, gender, division, category, division_id) values (%L,''X'',''female'',''singles'',''world'',%L)', g, dv), 'el título no puede contradecir a su división');
  insert into public.wc_title_reigns (game_id, title_id, won_tick) values (g, title, 1) returning id into reign;
  insert into public.wc_reign_holders (game_id, reign_id, wrestler_id) values (g, reign, w[2]);
  update public.wc_game_titles set brand_id = sd where id = title;
  perform pg_temp.ok((select count(*) = 1 from public.wc_title_moves where title_id = title and to_brand_id = sd)
    and exists (select 1 from public.wc_title_reigns where id = reign), 'mover el título queda registrado y conserva reinados');

  -- Tag teams y stables
  insert into public.wc_groups (game_id, name, kind) values (g, 'Team A', 'tag_team') returning id into team;
  insert into public.wc_groups (game_id, name, kind) values (g, 'Team B', 'tag_team') returning id into team2;
  insert into public.wc_groups (game_id, name, kind) values (g, 'Stable A', 'stable') returning id into st;
  insert into public.wc_groups (game_id, name, kind) values (g, 'Stable B', 'stable') returning id into st2;
  insert into public.wc_group_members (game_id, group_id, group_kind, wrestler_id, joined_tick) values
    (g, team, 'tag_team', w[3], 1), (g, team, 'tag_team', w[4], 1), (g, team2, 'tag_team', w[3], 1), (g, st, 'stable', w[3], 1);
  perform pg_temp.fails(format('insert into public.wc_group_members (game_id, group_id, group_kind, wrestler_id, joined_tick) values (%L,%L,''stable'',%L,1)', g, st2, w[3]), 'un solo stable activo por luchador');
  insert into public.wc_stable_leaders (game_id, stable_id, wrestler_id, from_tick) values (g, st, w[3], 1);
  insert into public.wc_stable_teams (game_id, stable_id, team_id, joined_tick) values (g, st, team, 1);
  perform pg_temp.fails(format('insert into public.wc_stable_teams (game_id, stable_id, team_id, joined_tick) values (%L,%L,%L,1)', g, team, st), 'un tag team no puede contener un stable');
  insert into public.wc_title_reigns (game_id, title_id, won_tick, group_id) values (g, tag, 1, team);

  -- Calendario
  insert into public.wc_events (game_id, brand_id, name, kind, tick, status)
    select g, b.id, b.name, 'weekly', k * 7 + b.weekly_day, 'scheduled' from public.wc_game_brands b, generate_series(0, 47) k where b.game_id = g;
  insert into public.wc_ples (game_id, name) values (g, 'WrestleMania') returning id into ple;
  insert into public.wc_events (game_id, name, kind, tick, status, ple_id, ple_night) values
    (g, 'WrestleMania', 'ple', 104, 'scheduled', ple, 1), (g, 'WrestleMania', 'ple', 105, 'scheduled', ple, 2), (g, 'WrestleMania', 'ple', 440, 'scheduled', ple, 1);
  insert into public.wc_event_brands (game_id, event_id, brand_id) select g, e.id, b from public.wc_events e, unnest(array[raw, sd]) b where e.game_id = g and e.ple_id = ple;
  perform pg_temp.fails(format('insert into public.wc_events (game_id, name, kind, tick, status, ple_id, ple_night) values (%L,''WM'',''ple'',120,''scheduled'',%L,1)', g, ple), 'una edición de cada PLE por año');
  perform pg_temp.ok((select count(*) = 51 from public.wc_universe_event_shows where game_id = g and brand_id = raw), 'calendario del show: 48 semanales y 3 noches de PLE');
  select id into ev from public.wc_events where game_id = g and status = 'scheduled' order by tick, day_position limit 1;
  update public.wc_events set status = 'skipped' where id = ev;
  perform pg_temp.ok((select brand_id = sd from public.wc_events where game_id = g and status = 'scheduled' order by tick, day_position limit 1), 'omitir Raw deja SmackDown como próximo');

  -- Royal Rumble con 30 participantes
  select id into n1 from public.wc_events where game_id = g and ple_id = ple and tick = 104;
  insert into public.wc_segments (game_id, event_id, position, kind, cost) values (g, n1, 1, 'match', 0) returning id into seg;
  insert into public.wc_matches (segment_id, game_id, special_kind, outcome) values (seg, g, 'royal_rumble', 'decisive');
  insert into public.wc_match_participants (game_id, segment_id, wrestler_id, side, result, entry_number)
    select g, seg, w[k], k, case when k = 30 then 'winner' else 'loser' end, k from generate_series(1, 30) k;
  insert into public.wc_match_eliminations (game_id, segment_id, wrestler_id, eliminator_id, position) values (g, seg, w[1], w[30], 1), (g, seg, w[1], w[29], 1), (g, seg, w[2], null, 2);
  perform pg_temp.ok((select count(*) = 1 from public.wc_match_participants p join public.wc_matches m using (segment_id) where m.game_id = g and m.special_kind = 'royal_rumble' and p.result = 'winner'), 'Royal Rumble de 30 con eliminaciones opcionales');

  -- Historias
  insert into public.wc_stories (game_id, title, kind, started_tick) values (g, 'Road to gold', 'rise', 1) returning id into story;
  insert into public.wc_story_members (game_id, story_id, wrestler_id) values (g, story, w[30]);
  insert into public.wc_story_chapters (game_id, story_id, position, title, tick) values (g, story, 1, 'Wins the Rumble', 104) returning id into ch;
  insert into public.wc_story_chapter_segments (game_id, chapter_id, segment_id) values (g, ch, seg);
  update public.wc_segments set story_id = story where id = seg;
  update public.wc_stories set status = 'paused' where id = story;
  update public.wc_stories set status = 'completed', ended_tick = 110 where id = story;
  update public.wc_stories set status = 'active', ended_tick = null where id = story;
  perform pg_temp.ok(true, 'historia pausada, cerrada y reabierta');

  -- Torneo por grupos + final
  insert into public.wc_tournaments (game_id, name, format, group_count, qualifiers_per_group, status, started_tick, division_id, title_id)
    values (g, 'King of the Ring', 'groups_knockout', 1, 2, 'active', 1, dv, title) returning id into tour;
  with x as (insert into public.wc_tournament_entries (game_id, tournament_id, wrestler_id, group_number) select g, tour, w[k], 1 from generate_series(5, 7) k returning id)
    select array_agg(id) into en from x;
  insert into public.wc_tournament_matches (game_id, tournament_id, stage, round, position, group_number) values (g, tour, 'group', 1, 1, 1) returning id into m1;
  insert into public.wc_tournament_matches (game_id, tournament_id, stage, round, position, group_number) values (g, tour, 'group', 1, 2, 1) returning id into m2;
  insert into public.wc_tournament_matches (game_id, tournament_id, stage, round, position) values (g, tour, 'knockout', 1, 1) returning id into fin;
  insert into public.wc_tournament_slots (game_id, tournament_id, match_id, slot, entry_id, result) values
    (g, tour, m1, 1, en[1], 'win'), (g, tour, m1, 2, en[2], 'loss'), (g, tour, m2, 1, en[1], 'draw'), (g, tour, m2, 2, en[3], 'draw'),
    (g, tour, fin, 1, en[1], 'win'), (g, tour, fin, 2, null, null);
  perform pg_temp.ok((select points = 3 and played = 2 from public.wc_tournament_standings where entry_id = en[1]), 'tabla de puntos 2-1-0, sin contar la final');
  insert into public.wc_segments (game_id, event_id, position, kind, cost) values (g, n1, 2, 'match', 0) returning id into seg;
  insert into public.wc_matches (segment_id, game_id, format_id) values (seg, g, '1v1');
  update public.wc_tournament_matches set segment_id = seg where id = fin;
  delete from public.wc_segments where id = seg;
  perform pg_temp.ok((select segment_id is null from public.wc_tournament_matches where id = fin), 'quitar el combate de la cartelera no rompe el torneo');

  -- Lesiones, retiros, rankings y premios
  insert into public.wc_wrestler_absences (game_id, wrestler_id, kind, started_tick, expected_end_tick) values (g, w[8], 'injury', 1, 29);
  insert into public.wc_wrestler_absences (game_id, wrestler_id, kind, started_tick) values (g, w[31], 'retirement', 1);
  update public.wc_wrestler_absences set ended_tick = 50 where wrestler_id = w[31];
  insert into public.wc_wrestler_absences (game_id, wrestler_id, kind, started_tick) values (g, w[31], 'retirement', 90);
  perform pg_temp.ok(true, 'retiro, regreso y segundo retiro');
  insert into public.wc_ranking_pins (game_id, division_id, brand_id, position, wrestler_id) values (g, dv, null, 1, w[5]);
  perform pg_temp.fails(format('insert into public.wc_ranking_pins (game_id, division_id, position, wrestler_id) values (%L,%L,1,%L)', g, dv, w[6]), 'una sola persona por posición fijada');
  insert into public.wc_season_awards (game_id, year, award, wrestler_id) values (g, 1, 'male_superstar', w[30]);
  insert into public.wc_season_awards (game_id, year, award, story_id) values (g, 1, 'best_story', story);
  perform pg_temp.fails(format('insert into public.wc_season_awards (game_id, year, award) values (%L,1,''empty'')', g), 'un premio necesita ganador');

  -- Otro usuario
  perform set_config('request.jwt.claim.sub', 'a0000000-0000-4000-8000-000000000002', true),
          set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
  select (select count(*) from public.wc_divisions where game_id = g) + (select count(*) from public.wc_ples where game_id = g)
    + (select count(*) from public.wc_tournaments where game_id = g) + (select count(*) from public.wc_tournament_standings where game_id = g)
    + (select count(*) from public.wc_universe_event_shows where game_id = g) + (select count(*) from public.wc_season_awards where game_id = g) into n;
  perform pg_temp.ok(n = 0, 'otro usuario no ve nada');
  perform pg_temp.fails(format('insert into public.wc_ples (game_id, name) values (%L,''Intruso'')', g), 'otro usuario no puede escribir');
  perform pg_temp.fails(format('insert into storage.objects (bucket_id, name) values (''universe-images'', ''a0000000-0000-4000-8000-000000000001/%s/x.webp'')', g), 'otro usuario no puede subir a mi carpeta');
  perform set_config('request.jwt.claim.sub', 'a0000000-0000-4000-8000-000000000001', true),
          set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000001","role":"authenticated"}', true);

  -- Borrar el universo borra todo
  set constraints all immediate;
  set constraints all deferred;
  delete from public.wc_games where id = g;
  set constraints all immediate;
  perform pg_temp.ok(not exists (select 1 from public.wc_games where id = g), 'eliminar el universo completo');
end $$;

reset role;
do $$
declare t record; n bigint := 0; k bigint;
begin
  -- Tablas nuevas: RLS activo y sin acceso anónimo.
  for t in select c.oid, c.relname from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' loop
    if not (select relrowsecurity from pg_class where oid = t.oid) then raise exception 'FAIL sin RLS: %', t.relname; end if;
    if has_table_privilege('anon', t.oid, 'select, insert, update, delete') then raise exception 'FAIL anon: %', t.relname; end if;
  end loop;
  raise notice 'PASS RLS activo y sin acceso anónimo';
end $$;
rollback;
