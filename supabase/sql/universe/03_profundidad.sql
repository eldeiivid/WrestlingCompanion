-- My Universe, fase 3: lesiones, retiros, rankings y premios.
-- PROPUESTA. Requiere 02_historias_torneos.sql. No ejecutar en producción sin aprobación.

begin;

-- Lesión: vuelve sola al llegar expected_end_tick; ended_tick solo si vuelve antes.
-- Retiro: ended_tick registra un regreso, así que se puede revertir sin perder historial.
create table public.wc_wrestler_absences (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.wc_universe_settings(game_id) on delete cascade,
  wrestler_id uuid not null,
  kind text not null check (kind in ('injury', 'retirement')),
  started_tick integer not null check (started_tick > 0),
  expected_end_tick integer check (expected_end_tick > started_tick),
  ended_tick integer check (ended_tick >= started_tick),
  notes text,
  check ((kind = 'injury') = (expected_end_tick is not null)),
  foreign key (game_id, wrestler_id)
    references public.wc_game_wrestlers (game_id, id) on delete cascade
);
create unique index wc_one_active_retirement_idx on public.wc_wrestler_absences (game_id, wrestler_id)
  where kind = 'retirement' and ended_tick is null;
create index wc_wrestler_absences_wrestler_idx on public.wc_wrestler_absences (game_id, wrestler_id);

-- El ranking se calcula con los resultados. Aquí solo van las posiciones fijadas a mano.
create table public.wc_ranking_pins (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.wc_universe_settings(game_id) on delete cascade,
  division_id uuid not null,
  brand_id uuid,   -- vacío = ranking de todo el universo
  position smallint not null check (position > 0),
  wrestler_id uuid,
  team_id uuid,
  unique nulls not distinct (division_id, brand_id, position),
  unique nulls not distinct (division_id, brand_id, wrestler_id, team_id),
  check (num_nonnulls(wrestler_id, team_id) = 1),
  foreign key (game_id, division_id) references public.wc_divisions (game_id, id) on delete cascade,
  foreign key (game_id, brand_id) references public.wc_game_brands (game_id, id) on delete cascade,
  foreign key (game_id, wrestler_id) references public.wc_game_wrestlers (game_id, id) on delete cascade,
  foreign key (game_id, team_id) references public.wc_groups (game_id, id) on delete cascade
);

-- La app sugiere candidatos; esta tabla guarda lo que elige el usuario.
create table public.wc_season_awards (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null,
  year integer not null,
  award text not null check (award ~ '^[a-z][a-z0-9_]*$'),
  label text,   -- nombre visible de un premio creado por el usuario
  wrestler_id uuid,
  group_id uuid,
  segment_id uuid,
  event_id uuid,
  story_id uuid,
  unique (game_id, year, award),
  check (num_nonnulls(wrestler_id, group_id, segment_id, event_id, story_id) = 1),
  foreign key (game_id, year) references public.wc_universe_seasons (game_id, year) on delete cascade,
  foreign key (game_id, wrestler_id) references public.wc_game_wrestlers (game_id, id) deferrable initially deferred,
  foreign key (game_id, group_id) references public.wc_groups (game_id, id) deferrable initially deferred,
  foreign key (game_id, segment_id) references public.wc_segments (game_id, id) deferrable initially deferred,
  foreign key (game_id, event_id) references public.wc_events (game_id, id) deferrable initially deferred,
  foreign key (game_id, story_id) references public.wc_stories (game_id, id) deferrable initially deferred
);

do $$
declare t text;
begin
  foreach t in array array['wc_wrestler_absences', 'wc_ranking_pins', 'wc_season_awards'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy wc_game_owner on public.%I for all to authenticated
      using (public.wc_owns_game(game_id)) with check (public.wc_owns_game(game_id))', t);
  end loop;
end $$;

commit;
