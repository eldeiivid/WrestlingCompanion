-- LOCAL TEST DATABASE ONLY. Minimal reconstruction of the supplied schema;
-- these owner policies are test fixtures, not an export of production RLS.
create role anon nologin;
create role authenticated nologin;
create schema auth;
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid;
$$;
grant usage on schema auth,public to authenticated,anon;
grant execute on function auth.uid() to authenticated,anon;
create table public.wc_games (
  id uuid primary key default gen_random_uuid(), owner_id uuid not null,
  name text not null,mode text not null,current_tick integer not null check(current_tick>0),
  created_at timestamptz not null default now()
);
create table public.wc_mygm_settings (
  game_id uuid primary key references public.wc_games on delete cascade,
  finances_enabled boolean not null default false,fans_enabled boolean not null default false,
  initial_money bigint not null default 0,initial_fans bigint not null default 0,
  start_tick integer not null default 1,mode text not null default 'mygm',
  difficulty text not null default 'normal',pricing_ruleset_id text not null default 'wwe2k26-mygm-v1'
);
create table public.wc_events (
  id uuid primary key default gen_random_uuid(),game_id uuid not null references public.wc_games on delete cascade,
  name text not null,kind text not null default 'weekly',tick integer not null,
  status text not null default 'draft',results_payload jsonb,
  unique(game_id,id)
);
create table public.wc_roster_memberships (
  id uuid primary key default gen_random_uuid(),game_id uuid not null references public.wc_games on delete cascade,
  unique(game_id,id)
);
create table public.wc_money_movements (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.wc_mygm_settings on delete cascade,tick integer not null check(tick>0),
  event_id uuid,segment_id uuid,roster_membership_id uuid,category text not null,
  amount bigint not null check(amount<>0),description text,
  foreign key(game_id,event_id) references public.wc_events(game_id,id),
  foreign key(game_id,roster_membership_id) references public.wc_roster_memberships(game_id,id)
);
create table public.wc_fan_movements (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.wc_mygm_settings on delete cascade,tick integer not null check(tick>0),
  event_id uuid,amount bigint not null check(amount<>0),description text,
  foreign key(game_id,event_id) references public.wc_events(game_id,id)
);
create table public.wc_mygm_season_transitions (
  game_id uuid references public.wc_games on delete cascade,status text not null
);
create function public.wc_assert_mygm_season_ready(p_game_id uuid) returns void
language plpgsql security invoker set search_path='' as $$
begin
  if exists(select 1 from public.wc_mygm_season_transitions where game_id=p_game_id and status='pending') then
    raise exception 'Complete the season transition before continuing.'; end if;
end;
$$;
alter table public.wc_games enable row level security;
create policy games_owner on public.wc_games to authenticated
  using(owner_id=auth.uid()) with check(owner_id=auth.uid());
do $setup$
declare v_table text;
begin
  foreach v_table in array array['wc_mygm_settings','wc_events','wc_money_movements',
    'wc_fan_movements','wc_roster_memberships','wc_mygm_season_transitions'] loop
    execute format('alter table public.%I enable row level security',v_table);
    execute format('create policy owner on public.%I to authenticated using
      (exists(select 1 from public.wc_games g where g.id=game_id and g.owner_id=auth.uid()))
      with check(exists(select 1 from public.wc_games g where g.id=game_id and g.owner_id=auth.uid()))',v_table);
  end loop;
end;
$setup$;
grant select,insert,update,delete on all tables in schema public to authenticated;
grant execute on function public.wc_assert_mygm_season_ready(uuid) to authenticated;

insert into public.wc_games(id,owner_id,name,mode,current_tick) values
  ('10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','Resource fixture','mygm',53),
  ('10000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000002','Other owner','mygm',53),
  ('10000000-0000-0000-0000-000000000003','20000000-0000-0000-0000-000000000001','New career','mygm',48);
insert into public.wc_mygm_settings(game_id,finances_enabled,fans_enabled,initial_money,initial_fans,start_tick)
select id,true,true,1000,100,48 from public.wc_games;
insert into public.wc_roster_memberships(id,game_id)
values('30000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001');
insert into public.wc_events(id,game_id,name,tick,status) values
  ('40000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','Completed show',51,'completed');
insert into public.wc_money_movements(game_id,tick,category,amount,description,roster_membership_id,event_id) values
  ('10000000-0000-0000-0000-000000000001',48,'legacy',200,'Legacy import',null,null),
  ('10000000-0000-0000-0000-000000000001',48,'signing',-50,'Signed a wrestler','30000000-0000-0000-0000-000000000001',null),
  ('10000000-0000-0000-0000-000000000001',50,'contract_extension',-100,'Extended contract','30000000-0000-0000-0000-000000000001',null),
  ('10000000-0000-0000-0000-000000000001',51,'show_settlement',400,'Adjustment to the final money balance reported after the show.',null,'40000000-0000-0000-0000-000000000001'),
  ('10000000-0000-0000-0000-000000000001',52,'season_opening',-250,'Starting money adjustment for season 2.',null,null),
  ('10000000-0000-0000-0000-000000000001',53,'unknown_producer',20,'Imported balance',null,null);
insert into public.wc_fan_movements(game_id,tick,amount,description,event_id) values
  ('10000000-0000-0000-0000-000000000001',48,10,'Unknown import',null),
  ('10000000-0000-0000-0000-000000000001',50,50,'Adjustment to the final fan total reported after the show.','40000000-0000-0000-0000-000000000001'),
  ('10000000-0000-0000-0000-000000000001',51,-20,'Starting fan adjustment for season 2.',null),
  ('10000000-0000-0000-0000-000000000001',52,-140,'Historical correction',null),
  ('10000000-0000-0000-0000-000000000001',53,5,'Other producer',null);
