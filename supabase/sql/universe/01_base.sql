-- My Universe, fase 1: base.
-- PROPUESTA. No ejecutar en producción sin aprobación del propietario.
-- Reutiliza el núcleo compartido (wc_games, wc_events, wc_segments, reinados...)
-- y solo añade columnas opcionales, tablas nuevas y triggers limitados a mode = 'universe'.
--
-- En Universe un tick es un DÍA (1 = lunes de la semana 1 de enero del Año 1).
-- En My GM un tick sigue siendo una semana.

begin;

-- ── Fecha ────────────────────────────────────────────────────────────────
create function public.wc_universe_date(
  p_tick integer,
  out year integer, out month integer, out week integer, out day integer
)
language sql immutable strict set search_path = ''
as $$
  select (p_tick - 1) / 336 + 1,
         (p_tick - 1) % 336 / 28 + 1,
         (p_tick - 1) % 28 / 7 + 1,
         (p_tick - 1) % 7 + 1;   -- 1 = lunes, igual que wc_game_brands.weekly_day
$$;

-- ── Universo y años ──────────────────────────────────────────────────────
alter table public.wc_universe_settings
  add column start_tick integer not null default 1 check (start_tick > 0),
  add column creation_request jsonb;   -- permite repetir la creación sin duplicar

create table public.wc_universe_seasons (
  game_id uuid not null references public.wc_universe_settings(game_id) on delete cascade,
  year integer not null check (year > 0),
  status text not null default 'open' check (status in ('open', 'closed')),
  closed_at timestamptz,
  primary key (game_id, year),
  check ((status = 'closed') = (closed_at is not null))
);

-- ── Shows ────────────────────────────────────────────────────────────────
alter table public.wc_game_brands
  add column ring text,
  add column archived_tick integer check (archived_tick > 0);

-- ── Luchadores ───────────────────────────────────────────────────────────
alter table public.wc_game_wrestlers
  add column overall smallint check (overall between 1 and 100);

-- Un luchador está en un solo show. My GM tiene una marca por carrera y ya lo cumple.
create unique index wc_one_active_show_idx
  on public.wc_roster_memberships (game_id, wrestler_id) where left_tick is null;

create table public.wc_wrestler_turns (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.wc_universe_settings(game_id) on delete cascade,
  wrestler_id uuid not null,
  tick integer not null check (tick > 0),
  from_role text not null check (from_role in ('face', 'heel')),
  to_role text not null check (to_role in ('face', 'heel')),
  unique (game_id, wrestler_id, tick),
  check (from_role <> to_role),
  foreign key (game_id, wrestler_id)
    references public.wc_game_wrestlers (game_id, id) on delete cascade
);

-- ── Divisiones y campeonatos ─────────────────────────────────────────────
create table public.wc_divisions (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.wc_universe_settings(game_id) on delete cascade,
  name text not null check (length(btrim(name)) > 0),
  gender text not null check (gender in ('male', 'female', 'mixed', 'open')),
  kind text not null check (kind in ('singles', 'tag_team')),
  wrestler_class text,   -- límite opcional, por ejemplo 'cruiserweight'
  unique (game_id, id),
  unique (game_id, id, gender, kind)
);
create unique index wc_divisions_name_idx on public.wc_divisions (game_id, gender, lower(name));

alter table public.wc_game_titles
  add column division_id uuid,
  -- Mantiene género y tipo del título iguales a los de su división.
  add constraint wc_game_titles_division_fkey
    foreign key (game_id, division_id, gender, division)
    references public.wc_divisions (game_id, id, gender, kind) on update cascade deferrable initially deferred;
create index wc_game_titles_division_idx on public.wc_game_titles (game_id, division_id);

create table public.wc_title_moves (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.wc_universe_settings(game_id) on delete cascade,
  title_id uuid not null,
  tick integer not null check (tick > 0),
  from_brand_id uuid,   -- null = sin show
  to_brand_id uuid,
  unique (game_id, title_id, tick),
  check (from_brand_id is distinct from to_brand_id),
  foreign key (game_id, title_id) references public.wc_game_titles (game_id, id) on delete cascade,
  foreign key (game_id, from_brand_id) references public.wc_game_brands (game_id, id) deferrable initially deferred,
  foreign key (game_id, to_brand_id) references public.wc_game_brands (game_id, id) deferrable initially deferred
);

-- ── Historial automático de turns y cambios de show ──────────────────────
-- Varios cambios en el mismo día cuentan como uno; volver al valor inicial lo borra.
create function public.wc_log_universe_change()
returns trigger language plpgsql set search_path = ''
as $$
declare v_tick integer;
begin
  select g.current_tick into v_tick
  from public.wc_games g where g.id = new.game_id and g.mode = 'universe';
  if not found then return null; end if;   -- My GM no registra nada aquí

  if tg_table_name = 'wc_game_wrestlers' then
    delete from public.wc_wrestler_turns
    where game_id = new.game_id and wrestler_id = new.id and tick = v_tick and from_role = new.role;
    if not found then
      insert into public.wc_wrestler_turns (game_id, wrestler_id, tick, from_role, to_role)
      values (new.game_id, new.id, v_tick, old.role, new.role);
    end if;
  else
    delete from public.wc_title_moves
    where game_id = new.game_id and title_id = new.id and tick = v_tick
      and from_brand_id is not distinct from new.brand_id;
    if not found then
      insert into public.wc_title_moves (game_id, title_id, tick, from_brand_id, to_brand_id)
      values (new.game_id, new.id, v_tick, old.brand_id, new.brand_id)
      on conflict (game_id, title_id, tick) do update set to_brand_id = excluded.to_brand_id;
    end if;
  end if;
  return null;
end;
$$;

create trigger wc_log_universe_turn after update of role on public.wc_game_wrestlers
  for each row when (old.role is distinct from new.role)
  execute function public.wc_log_universe_change();
create trigger wc_log_universe_title_move after update of brand_id on public.wc_game_titles
  for each row when (old.brand_id is distinct from new.brand_id)
  execute function public.wc_log_universe_change();

-- ── Tag teams (y base de los stables de la fase 2) ───────────────────────
alter table public.wc_groups
  add column formed_tick integer not null default 1 check (formed_tick > 0),
  add column disbanded_tick integer,
  add constraint wc_groups_ticks_check check (disbanded_tick >= formed_tick),
  add constraint wc_groups_game_id_id_kind_key unique (game_id, id, kind);

alter table public.wc_group_members
  add column group_kind text not null,
  add constraint wc_group_members_kind_fkey
    foreign key (game_id, group_id, group_kind)
    references public.wc_groups (game_id, id, kind) on delete cascade,
  drop constraint wc_group_members_game_id_group_id_fkey;

-- Máximo un stable activo por luchador. Puede tener varios tag teams.
create unique index wc_one_active_stable_idx
  on public.wc_group_members (game_id, wrestler_id)
  where left_tick is null and group_kind = 'stable';
create index wc_group_members_wrestler_idx on public.wc_group_members (game_id, wrestler_id);

-- Reinados y combates disputados como tag team.
alter table public.wc_title_reigns
  add column group_id uuid,
  add constraint wc_title_reigns_group_fkey
    foreign key (game_id, group_id) references public.wc_groups (game_id, id) deferrable initially deferred;
create index wc_title_reigns_group_idx on public.wc_title_reigns (game_id, group_id) where group_id is not null;

alter table public.wc_match_participants
  add column group_id uuid,
  add constraint wc_match_participants_group_fkey
    foreign key (game_id, group_id) references public.wc_groups (game_id, id) deferrable initially deferred;
create index wc_match_participants_group_idx on public.wc_match_participants (game_id, group_id) where group_id is not null;
create index wc_match_participants_wrestler_idx on public.wc_match_participants (game_id, wrestler_id);

-- ── Calendario ───────────────────────────────────────────────────────────
-- Catálogo de PLEs de WWE 2K26. Vacío hasta confirmar la lista y las fechas.
create table public.wc_catalog_ples (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  logo_url text,
  month smallint not null check (month between 1 and 12),
  week smallint not null check (week between 1 and 4),
  weekday smallint not null check (weekday between 1 and 7),
  nights smallint not null default 1 check (nights between 1 and 7),
  brand_names text[] not null default '{}',   -- nombres de wc_catalog_brands
  game_version text not null default 'wwe2k26',
  unique (game_version, name)
);

-- El PLE como serie: "WrestleMania" existe una vez y tiene una edición por año.
create table public.wc_ples (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.wc_universe_settings(game_id) on delete cascade,
  source_ple_id uuid references public.wc_catalog_ples(id) on delete set null,
  name text not null check (length(btrim(name)) > 0),
  logo_url text,
  is_active boolean not null default true,   -- false = no se propone el próximo año
  unique (game_id, id)
);
create unique index wc_ples_name_idx on public.wc_ples (game_id, lower(name));

-- Cada noche de un PLE y cada show semanal es una fila de wc_events.
alter table public.wc_events
  drop constraint wc_events_status_check,
  add constraint wc_events_status_check
    check (status in ('scheduled', 'draft', 'confirmed', 'completed', 'skipped')),
  add column ple_id uuid,
  add column ple_night smallint check (ple_night > 0),
  add column day_position smallint not null default 1 check (day_position > 0),
  add constraint wc_events_ple_check
    check ((ple_id is null) = (ple_night is null) and (ple_id is null or kind = 'ple')),
  add constraint wc_events_ple_fkey
    foreign key (game_id, ple_id) references public.wc_ples (game_id, id) deferrable initially deferred;
create unique index wc_events_ple_edition_idx
  on public.wc_events (game_id, ple_id, ((tick - 1) / 336), ple_night) where ple_id is not null;
create index wc_events_status_idx on public.wc_events (game_id, status, tick, day_position);

-- Shows de cada evento: el semanal usa brand_id y el PLE usa wc_event_brands.
create view public.wc_universe_event_shows with (security_invoker = true) as
  select e.game_id, e.id as event_id, e.brand_id
  from public.wc_events e join public.wc_universe_settings u using (game_id)
  where e.kind <> 'ple' and e.brand_id is not null
  union all
  select b.game_id, b.event_id, b.brand_id
  from public.wc_event_brands b join public.wc_universe_settings u using (game_id);

-- ── Permisos ─────────────────────────────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array['wc_universe_seasons', 'wc_wrestler_turns', 'wc_divisions', 'wc_title_moves', 'wc_ples'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy wc_game_owner on public.%I for all to authenticated
      using (public.wc_owns_game(game_id)) with check (public.wc_owns_game(game_id))', t);
  end loop;
end $$;

alter table public.wc_catalog_ples enable row level security;
revoke all on public.wc_catalog_ples from public, anon, authenticated;
grant select on public.wc_catalog_ples to authenticated;
create policy wc_catalog_read on public.wc_catalog_ples for select to authenticated using (true);

revoke all on public.wc_universe_event_shows from public, anon, authenticated;
grant select on public.wc_universe_event_shows to authenticated;
revoke all on function public.wc_universe_date(integer) from public, anon;
grant execute on function public.wc_universe_date(integer) to authenticated;
revoke all on function public.wc_log_universe_change() from public, anon, authenticated;

-- ── Imágenes subidas por el usuario ──────────────────────────────────────
-- Ruta: <usuario>/<universo>/<archivo>. Cualquiera con el enlace exacto puede ver
-- la imagen; solo su dueño puede subirla, reemplazarla, listarla o borrarla.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('universe-images', 'universe-images', true, 2097152, array['image/webp', 'image/png', 'image/jpeg']);

create policy wc_universe_images_owner on storage.objects for all to authenticated
  using (bucket_id = 'universe-images' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'universe-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

commit;
