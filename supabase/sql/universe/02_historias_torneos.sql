-- My Universe, fase 2: stables, combates especiales, historias y torneos.
-- PROPUESTA. Requiere 01_base.sql. No ejecutar en producción sin aprobación.

begin;

-- ── Stables ──────────────────────────────────────────────────────────────
-- Miembros con entrada y salida: wc_group_members, ya creado.
create table public.wc_stable_leaders (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.wc_universe_settings(game_id) on delete cascade,
  stable_id uuid not null,
  stable_kind text not null default 'stable' check (stable_kind = 'stable'),
  wrestler_id uuid not null,
  from_tick integer not null check (from_tick > 0),
  to_tick integer check (to_tick >= from_tick),
  foreign key (game_id, stable_id, stable_kind)
    references public.wc_groups (game_id, id, kind) on delete cascade,
  foreign key (game_id, wrestler_id) references public.wc_game_wrestlers (game_id, id) deferrable initially deferred
);
create unique index wc_one_stable_leader_idx on public.wc_stable_leaders (game_id, stable_id) where to_tick is null;

create table public.wc_stable_teams (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.wc_universe_settings(game_id) on delete cascade,
  stable_id uuid not null,
  stable_kind text not null default 'stable' check (stable_kind = 'stable'),
  team_id uuid not null,
  team_kind text not null default 'tag_team' check (team_kind = 'tag_team'),
  joined_tick integer not null check (joined_tick > 0),
  left_tick integer check (left_tick >= joined_tick),
  foreign key (game_id, stable_id, stable_kind)
    references public.wc_groups (game_id, id, kind) on delete cascade,
  foreign key (game_id, team_id, team_kind)
    references public.wc_groups (game_id, id, kind) on delete cascade
);
create unique index wc_one_stable_per_team_idx on public.wc_stable_teams (game_id, team_id) where left_tick is null;
create index wc_stable_teams_stable_idx on public.wc_stable_teams (game_id, stable_id);

-- ── Combates especiales ──────────────────────────────────────────────────
-- Participantes y ganador usan las tablas normales. Lo demás es opcional.
alter table public.wc_matches
  add column special_kind text
    check (special_kind in ('royal_rumble', 'elimination_chamber', 'money_in_the_bank')),
  alter column format_id drop not null,   -- un Royal Rumble no tiene formato de equipos
  add constraint wc_matches_format_check check (format_id is not null or special_kind is not null);
create index wc_matches_special_idx on public.wc_matches (game_id, special_kind) where special_kind is not null;

alter table public.wc_match_participants
  add column entry_number smallint check (entry_number > 0),
  add constraint wc_match_participants_entry_key unique (segment_id, entry_number);

-- Una fila por eliminador. eliminator_id vacío = no se sabe quién.
create table public.wc_match_eliminations (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.wc_universe_settings(game_id) on delete cascade,
  segment_id uuid not null,
  wrestler_id uuid not null,
  eliminator_id uuid,
  position smallint check (position > 0),   -- orden de eliminación
  unique nulls not distinct (segment_id, wrestler_id, eliminator_id),
  check (eliminator_id <> wrestler_id),
  foreign key (game_id, segment_id, wrestler_id)
    references public.wc_match_participants (game_id, segment_id, wrestler_id) on delete cascade,
  foreign key (game_id, eliminator_id) references public.wc_game_wrestlers (game_id, id) deferrable initially deferred
);
create index wc_match_eliminations_eliminator_idx on public.wc_match_eliminations (game_id, eliminator_id);

-- ── Historias ────────────────────────────────────────────────────────────
alter table public.wc_stories
  add column kind text not null default 'other'
    check (kind in ('rivalry', 'redemption', 'rise', 'other')),
  add column kind_label text,   -- nombre libre cuando kind = 'other'
  add column started_tick integer not null default 1 check (started_tick > 0),
  add column ended_tick integer,
  add constraint wc_stories_ticks_check check (ended_tick >= started_tick),
  drop constraint wc_stories_status_check,
  add constraint wc_stories_status_check check (status in ('active', 'paused', 'completed')),
  add constraint wc_stories_end_check check ((status = 'completed') = (ended_tick is not null));

alter table public.wc_story_members
  add column side smallint not null default 1 check (side > 0);
create index wc_story_members_wrestler_idx on public.wc_story_members (game_id, wrestler_id);

-- Un capítulo puede enlazar varios combates o promos, no solo uno.
alter table public.wc_story_chapters
  drop column event_id,
  drop column segment_id,
  add column tick integer not null check (tick > 0),
  add constraint wc_story_chapters_game_id_id_key unique (game_id, id),
  drop constraint wc_story_chapters_story_id_position_key,
  add constraint wc_story_chapters_story_id_position_key
    unique (story_id, position) deferrable initially immediate;

create table public.wc_story_chapter_segments (
  game_id uuid not null references public.wc_universe_settings(game_id) on delete cascade,
  chapter_id uuid not null,
  segment_id uuid not null,
  primary key (game_id, chapter_id, segment_id),
  foreign key (game_id, chapter_id) references public.wc_story_chapters (game_id, id) on delete cascade,
  foreign key (game_id, segment_id) references public.wc_segments (game_id, id) on delete cascade
);
-- Historia para la que cuenta un combate o promo desde el booking. Sirve para sugerir el capítulo.
alter table public.wc_segments
  add column story_id uuid,
  add constraint wc_segments_story_fkey foreign key (game_id, story_id)
    references public.wc_stories (game_id, id) on delete set null (story_id);
create index wc_segments_story_idx on public.wc_segments (game_id, story_id) where story_id is not null;
create index wc_story_chapter_segments_segment_idx on public.wc_story_chapter_segments (game_id, segment_id);

-- ── Torneos ──────────────────────────────────────────────────────────────
create table public.wc_tournaments (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.wc_universe_settings(game_id) on delete cascade,
  name text not null check (length(btrim(name)) > 0),
  format text not null check (format in ('groups_knockout', 'points', 'knockout')),
  entrant_kind text not null default 'wrestler' check (entrant_kind in ('wrestler', 'tag_team')),
  division_id uuid,
  title_id uuid,   -- título en juego, opcional
  status text not null default 'draft' check (status in ('draft', 'active', 'completed', 'cancelled')),
  points_win smallint not null default 2,
  points_draw smallint not null default 1,
  points_loss smallint not null default 0,
  group_count smallint check (group_count > 0),
  qualifiers_per_group smallint check (qualifiers_per_group > 0),
  started_tick integer check (started_tick > 0),
  ended_tick integer check (ended_tick >= started_tick),
  unique (game_id, id),
  check ((format = 'groups_knockout') = (group_count is not null)),
  check ((format = 'groups_knockout') = (qualifiers_per_group is not null)),
  foreign key (game_id, division_id) references public.wc_divisions (game_id, id) deferrable initially deferred,
  foreign key (game_id, title_id) references public.wc_game_titles (game_id, id) deferrable initially deferred
);
create index wc_tournaments_status_idx on public.wc_tournaments (game_id, status);

create table public.wc_tournament_entries (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null,
  tournament_id uuid not null,
  wrestler_id uuid,
  team_id uuid,
  group_number smallint check (group_number > 0),
  seed smallint check (seed > 0),
  manual_rank smallint check (manual_rank > 0),   -- desempate decidido por el usuario
  is_winner boolean not null default false,
  unique (game_id, tournament_id, id),
  unique (tournament_id, wrestler_id),
  unique (tournament_id, team_id),
  check (num_nonnulls(wrestler_id, team_id) = 1),
  foreign key (game_id, tournament_id) references public.wc_tournaments (game_id, id) on delete cascade,
  foreign key (game_id, wrestler_id) references public.wc_game_wrestlers (game_id, id) deferrable initially deferred,
  foreign key (game_id, team_id) references public.wc_groups (game_id, id) deferrable initially deferred
);
create unique index wc_one_tournament_winner_idx on public.wc_tournament_entries (tournament_id) where is_winner;

create table public.wc_tournament_matches (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null,
  tournament_id uuid not null,
  stage text not null check (stage in ('group', 'knockout')),
  round smallint not null check (round > 0),
  position smallint not null check (position > 0),
  group_number smallint check (group_number > 0),
  segment_id uuid,   -- combate real; vacío hasta bookearlo
  unique (game_id, tournament_id, id),
  unique nulls not distinct (tournament_id, stage, group_number, round, position),
  unique (game_id, segment_id),
  foreign key (game_id, tournament_id) references public.wc_tournaments (game_id, id) on delete cascade,
  -- Quitar el combate de la cartelera lo devuelve a "por bookear".
  foreign key (game_id, segment_id) references public.wc_matches (game_id, segment_id)
    on delete set null (segment_id)
);

-- Lugares de cada combate. Permite 1 vs 1, triple threat o más.
create table public.wc_tournament_slots (
  game_id uuid not null,
  tournament_id uuid not null,
  match_id uuid not null,
  slot smallint not null check (slot > 0),
  entry_id uuid,          -- vacío hasta conocerse
  source_match_id uuid,   -- "ganador del combate X"
  result text check (result in ('win', 'draw', 'loss')),
  primary key (match_id, slot),
  unique (match_id, entry_id),
  check (source_match_id <> match_id),
  check (result is null or entry_id is not null),
  foreign key (game_id, tournament_id, match_id)
    references public.wc_tournament_matches (game_id, tournament_id, id) on delete cascade,
  foreign key (game_id, tournament_id, entry_id)
    references public.wc_tournament_entries (game_id, tournament_id, id) on delete cascade,
  foreign key (game_id, tournament_id, source_match_id)
    references public.wc_tournament_matches (game_id, tournament_id, id) on delete cascade
);
create index wc_tournament_slots_entry_idx on public.wc_tournament_slots (game_id, tournament_id, entry_id);

-- Tabla de posiciones, calculada. El enfrentamiento directo lo resuelve la capa de lectura.
create view public.wc_tournament_standings with (security_invoker = true) as
  select e.game_id, e.tournament_id, e.id as entry_id, e.group_number, e.manual_rank,
    count(s.result)::integer as played,
    count(*) filter (where s.result = 'win')::integer as wins,
    count(*) filter (where s.result = 'draw')::integer as draws,
    count(*) filter (where s.result = 'loss')::integer as losses,
    coalesce(sum(case s.result when 'win' then t.points_win when 'draw' then t.points_draw
      when 'loss' then t.points_loss end), 0)::integer as points
  from public.wc_tournament_entries e
  join public.wc_tournaments t on t.game_id = e.game_id and t.id = e.tournament_id
  left join (
    public.wc_tournament_slots s
    join public.wc_tournament_matches m on m.id = s.match_id and m.stage = 'group'
  ) on s.entry_id = e.id
  where t.format <> 'knockout'
  group by e.id, t.id;

-- ── Permisos ─────────────────────────────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array['wc_stable_leaders', 'wc_stable_teams', 'wc_match_eliminations',
    'wc_story_chapter_segments', 'wc_tournaments', 'wc_tournament_entries',
    'wc_tournament_matches', 'wc_tournament_slots'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy wc_game_owner on public.%I for all to authenticated
      using (public.wc_owns_game(game_id)) with check (public.wc_owns_game(game_id))', t);
  end loop;
end $$;
revoke all on public.wc_tournament_standings from public, anon, authenticated;
grant select on public.wc_tournament_standings to authenticated;

commit;
