-- Transactional installation, not an applied migration. Run after inspecting
-- inspect_mygm_resources.sql. Requires the existing owner RLS/grants; never
-- switches existing policies off or grants broad access to existing tables.
begin;

do $preflight$
declare v_table text;
begin
  foreach v_table in array array['wc_games','wc_mygm_settings','wc_events',
    'wc_money_movements','wc_fan_movements','wc_mygm_season_transitions'] loop
    if not exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relname = v_table and c.relrowsecurity) then
      raise exception 'Row level security must be enabled on public.%.', v_table;
    end if;
    if not has_table_privilege('authenticated', 'public.' || v_table, 'SELECT') then
      raise exception 'Authenticated owners require SELECT permission on public.%.', v_table;
    end if;
  end loop;
  if not has_table_privilege('authenticated', 'public.wc_games', 'UPDATE')
    or not has_table_privilege('authenticated', 'public.wc_money_movements', 'INSERT')
    or not has_table_privilege('authenticated', 'public.wc_fan_movements', 'INSERT') then
    raise exception 'Existing owner permissions must allow career locking and movement insertion.';
  end if;
  if exists (select 1 from public.wc_mygm_settings s join public.wc_games g on g.id = s.game_id
    where s.start_tick > g.current_tick) or exists (
    select 1 from (select game_id, tick from public.wc_money_movements
      union all select game_id, tick from public.wc_fan_movements) m
    join public.wc_mygm_settings s on s.game_id = m.game_id
    join public.wc_games g on g.id = m.game_id
    where m.tick < s.start_tick or m.tick > g.current_tick) then
    raise exception 'Movement weeks and career start weeks must match the career calendar before installation.';
  end if;
end;
$preflight$;

create table public.wc_mygm_resource_requests (
  game_id uuid not null references public.wc_games(id) on delete cascade,
  request_id uuid not null,
  resource text not null check (resource in ('money','fans')),
  amount bigint not null check (amount <> 0),
  reason text not null check (char_length(reason) between 1 and 500 and reason !~ '^[[:space:]]*$'),
  result jsonb not null,
  primary key (game_id, request_id)
);
alter table public.wc_mygm_resource_requests enable row level security;
revoke all on public.wc_mygm_resource_requests from public, anon, authenticated;
grant select, insert on public.wc_mygm_resource_requests to authenticated;
create policy wc_resource_requests_select on public.wc_mygm_resource_requests
  for select to authenticated using (exists (select 1 from public.wc_games g
    where g.id = game_id and g.owner_id = (select auth.uid()) and g.mode = 'mygm'));
create policy wc_resource_requests_insert on public.wc_mygm_resource_requests
  for insert to authenticated with check (exists (select 1 from public.wc_games g
    where g.id = game_id and g.owner_id = (select auth.uid()) and g.mode = 'mygm'));

alter table public.wc_money_movements add column origin text,
  add column request_id uuid,
  add constraint wc_money_resource_request_fk foreign key (game_id, request_id)
    references public.wc_mygm_resource_requests(game_id, request_id);
alter table public.wc_fan_movements add column origin text,
  add column request_id uuid,
  add constraint wc_fan_resource_request_fk foreign key (game_id, request_id)
    references public.wc_mygm_resource_requests(game_id, request_id);

-- Preserve amounts, descriptions and references. Only known producers are
-- classified. A missing event is never evidence of a manual adjustment.
update public.wc_money_movements set origin = case
  when category = 'signing' and roster_membership_id is not null then 'contract_signing'
  when category = 'contract_extension' and roster_membership_id is not null then 'contract_extension'
  when category = 'show_settlement' and event_id is not null then 'show_settlement'
  when category = 'season_opening' then 'season_opening'
  else 'other' end;
update public.wc_fan_movements set origin = case
  when event_id is not null and description = 'Adjustment to the final fan total reported after the show.'
    then 'show_settlement'
  when event_id is null and description ~ '^Starting fan adjustment for season [1-9][0-9]*\.$'
    then 'season_opening'
  else 'other' end;
alter table public.wc_money_movements alter column origin set not null,
  add constraint wc_money_origin_check check (origin in
    ('contract_signing','contract_extension','show_settlement','season_opening','manual','other')),
  add constraint wc_money_manual_request_check check ((origin = 'manual') = (request_id is not null));
alter table public.wc_fan_movements alter column origin set not null,
  add constraint wc_fan_origin_check check (origin in ('show_settlement','season_opening','manual','other')),
  add constraint wc_fan_manual_request_check check ((origin = 'manual') = (request_id is not null));
create unique index wc_money_resource_request_idx on public.wc_money_movements(game_id,request_id)
  where request_id is not null;
create unique index wc_fan_resource_request_idx on public.wc_fan_movements(game_id,request_id)
  where request_id is not null;
create index wc_money_resource_history_idx on public.wc_money_movements(game_id,tick desc,id desc);
create index wc_fan_resource_history_idx on public.wc_fan_movements(game_id,tick desc,id desc);

-- Read helper: invoker + explicit ownership filter, including direct calls.
create function public.wc_mygm_resource_movements(p_game_id uuid, p_resource text)
returns table(id uuid, tick integer, amount numeric, description text, origin text,
  category text, event_id uuid, segment_id uuid, roster_membership_id uuid, request_id uuid)
language sql stable security invoker set search_path = '' as $fn$
  select m.id,m.tick,m.amount::numeric,m.description,m.origin,m.category,
    m.event_id,m.segment_id,m.roster_membership_id,m.request_id
  from public.wc_money_movements m where p_resource = 'money' and m.game_id = p_game_id
    and exists(select 1 from public.wc_games g where g.id = p_game_id
      and g.owner_id = auth.uid() and g.mode = 'mygm')
  union all
  select m.id,m.tick,m.amount::numeric,m.description,m.origin,null::text,
    m.event_id,null::uuid,null::uuid,m.request_id
  from public.wc_fan_movements m where p_resource = 'fans' and m.game_id = p_game_id
    and exists(select 1 from public.wc_games g where g.id = p_game_id
      and g.owner_id = auth.uid() and g.mode = 'mygm');
$fn$;

-- Shared weekly calculation. Positive decrements are magnitudes, net is signed.
create function public.wc_mygm_resource_weeks(p_game_id uuid,p_resource text,p_initial numeric,
  p_current_tick integer,p_from_tick integer,p_to_tick integer)
returns table(tick integer,season integer,week integer,is_current boolean,
  opening numeric,increases numeric,decreases numeric,net numeric,closing numeric)
language sql stable security invoker set search_path = '' as $fn$
  with movements as materialized (
    select * from public.wc_mygm_resource_movements(p_game_id,p_resource)
  ), weekly as (
    select m.tick,sum(m.amount) as net,
      coalesce(sum(m.amount) filter(where m.amount > 0),0) as increases,
      coalesce(sum(-m.amount) filter(where m.amount < 0),0) as decreases
    from movements m where m.tick between p_from_tick and p_to_tick group by m.tick
  ), opening as (
    select p_initial + coalesce(sum(m.amount),0) as balance
    from movements m where m.tick < p_from_tick
  ), series as (
    select t.tick,coalesce(w.increases,0) as increases,coalesce(w.decreases,0) as decreases,
      coalesce(w.net,0) as net,
      o.balance + coalesce(sum(w.net) over(order by t.tick rows between unbounded preceding and 1 preceding),0) as opening
    from generate_series(p_from_tick,p_to_tick) t(tick)
    cross join opening o left join weekly w on w.tick = t.tick
    where p_to_tick::bigint - p_from_tick::bigint between 0 and 499
      and exists(select 1 from public.wc_games g where g.id=p_game_id
        and g.owner_id=auth.uid() and g.mode='mygm')
  ) select s.tick,((s.tick-1)/50)+1,((s.tick-1)%50)+1,s.tick=p_current_tick,
    s.opening,s.increases,s.decreases,s.net,s.opening+s.net from series s;
$fn$;

create function public.wc_get_mygm_resource_overview(p_game_id uuid,p_resource text,
  p_from_tick integer default null,p_to_tick integer default null)
returns jsonb language plpgsql stable security invoker set search_path = '' as $fn$
declare
  v_game public.wc_games%rowtype; v_settings public.wc_mygm_settings%rowtype;
  v_initial numeric; v_enabled boolean; v_from integer; v_to integer;
  v_series jsonb; v_current jsonb; v_completed jsonb; v_comparison jsonb;
  v_total numeric; v_blocked boolean; v_season_pending boolean;
begin
  if auth.uid() is null then raise exception 'Authentication is required.'; end if;
  if p_resource is null or p_resource not in ('money','fans') then
    raise exception 'Resource must be money or fans.'; end if;
  select * into v_game from public.wc_games where id=p_game_id
    and owner_id=auth.uid() and mode='mygm';
  if not found then raise exception 'Career could not be found.'; end if;
  select * into v_settings from public.wc_mygm_settings where game_id=p_game_id;
  if not found then raise exception 'Career settings could not be found.'; end if;
  v_initial := case when p_resource='money' then v_settings.initial_money else v_settings.initial_fans end;
  v_enabled := case when p_resource='money' then v_settings.finances_enabled else v_settings.fans_enabled end;
  v_to := coalesce(p_to_tick,v_game.current_tick);
  v_from := coalesce(p_from_tick,greatest(v_settings.start_tick::bigint,v_to::bigint-49)::integer);
  if v_from < v_settings.start_tick or v_to > v_game.current_tick or v_from > v_to
    or v_to::bigint-v_from::bigint > 499 then
    raise exception 'Choose between 1 and 500 weeks within the career calendar.'; end if;
  select v_initial+coalesce(sum(m.amount),0) into v_total
    from public.wc_mygm_resource_movements(p_game_id,p_resource) m;
  select coalesce(jsonb_agg(jsonb_build_object(
    'tick',w.tick,'season',w.season,'week',w.week,'is_current',w.is_current,
    'status',case when w.is_current then 'in_progress' else 'completed' end,
    'opening_total',w.opening::text,'increases',w.increases::text,'decreases',w.decreases::text,
    'net_change',w.net::text,'closing_total',w.closing::text,
    'absolute_change',case when w.tick > v_settings.start_tick then w.net::text end,
    'percentage_change',case when w.tick > v_settings.start_tick and w.opening<>0
      then round(w.net*100/w.opening,6)::text end) order by w.tick),'[]'::jsonb)
  into v_series from public.wc_mygm_resource_weeks(p_game_id,p_resource,v_initial,
    v_game.current_tick,v_from,v_to) w;
  select jsonb_build_object('tick',w.tick,'season',w.season,'week',w.week,
    'status','in_progress','opening_total',w.opening::text,'increases',w.increases::text,
    'decreases',w.decreases::text,'net_change',w.net::text,'closing_total',w.closing::text,
    'provisional_absolute_change',w.net::text,
    'provisional_percentage_change',case when w.opening<>0 then round(w.net*100/w.opening,6)::text end)
  into v_current from public.wc_mygm_resource_weeks(p_game_id,p_resource,v_initial,
    v_game.current_tick,v_game.current_tick,v_game.current_tick) w;
  if v_game.current_tick > v_settings.start_tick then
    select jsonb_build_object('tick',w.tick,'season',w.season,'week',w.week,
      'opening_total',w.opening::text,'increases',w.increases::text,'decreases',w.decreases::text,
      'net_change',w.net::text,'closing_total',w.closing::text)
    into v_completed from public.wc_mygm_resource_weeks(p_game_id,p_resource,v_initial,
      v_game.current_tick,v_game.current_tick-1,v_game.current_tick-1) w;
  end if;
  if v_game.current_tick::bigint-v_settings.start_tick::bigint >= 2 then
    select jsonb_build_object('previous_tick',w.tick-1,'current_tick',w.tick,
      'previous_total',w.opening::text,'current_total',w.closing::text,
      'absolute_change',w.net::text,
      'percentage_change',case when w.opening<>0 then round(w.net*100/w.opening,6)::text end)
    into v_comparison from public.wc_mygm_resource_weeks(p_game_id,p_resource,v_initial,
      v_game.current_tick,v_game.current_tick-1,v_game.current_tick-1) w;
  end if;
  select exists(select 1 from public.wc_events where game_id=p_game_id
    and status in ('draft','confirmed')) into v_blocked;
  select exists(select 1 from public.wc_mygm_season_transitions where game_id=p_game_id
    and status='pending') into v_season_pending;
  return jsonb_build_object('career_id',p_game_id,'resource',p_resource,
    'current_tick',v_game.current_tick,'start_tick',v_settings.start_tick,'enabled',v_enabled,
    'initial_total',v_initial::text,'current_total',v_total::text,
    'from_tick',v_from,'to_tick',v_to,'weeks',v_series,'current_week',v_current,
    'last_completed_week',v_completed,'completed_comparison',v_comparison,
    'manual_adjustment_available',v_enabled and not v_blocked and not v_season_pending,
    'manual_adjustment_blocked_reason',case when not v_enabled then 'resource_disabled'
      when v_blocked then 'pending_show' when v_season_pending then 'season_transition' else null end);
end;
$fn$;

create function public.wc_get_mygm_resource_history(p_game_id uuid,p_resource text,
  p_page integer default 1,p_page_size integer default 25,
  p_from_tick integer default null,p_to_tick integer default null)
returns jsonb language plpgsql stable security invoker set search_path = '' as $fn$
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
    'request_id',m.request_id) order by m.tick desc,m.id desc),'[]'::jsonb)
  into v_count,v_rows from page m;
  return jsonb_build_object('career_id',p_game_id,'resource',p_resource,
    'enabled',case when p_resource='money' then v_settings.finances_enabled else v_settings.fans_enabled end,
    'current_tick',v_game.current_tick,'start_tick',v_settings.start_tick,
    'from_tick',v_from,'to_tick',v_to,'page',p_page,'page_size',p_page_size,
    'total_count',v_count::text,'has_next',p_page::numeric*p_page_size<v_count,'movements',v_rows);
end;
$fn$;

-- Every insert shares the career row lock with booking and contracts. All
-- arithmetic stays numeric until the individual signed bigint is stored.
create function public.wc_guard_mygm_resource_movement()
returns trigger language plpgsql security invoker set search_path = '' as $fn$
declare v_game public.wc_games%rowtype; v_settings public.wc_mygm_settings%rowtype;
  v_total numeric; v_resource text;
begin
  if tg_op <> 'INSERT' then
    if tg_op='DELETE' and not exists(select 1 from public.wc_games where id=old.game_id) then
      return old; end if;
    raise exception 'Movement history is immutable. Record a compensating adjustment instead.';
  end if;
  select * into v_game from public.wc_games where id=new.game_id for update;
  if not found then raise exception 'Career could not be found.'; end if;
  if auth.uid() is null or v_game.owner_id<>auth.uid() or v_game.mode<>'mygm' then
    raise exception 'Career could not be found.'; end if;
  select * into v_settings from public.wc_mygm_settings where game_id=new.game_id;
  if not found then raise exception 'Career settings could not be found.'; end if;
  if new.tick < v_settings.start_tick or new.tick > v_game.current_tick then
    raise exception 'The movement week is outside the career calendar.'; end if;
  v_resource := case when tg_table_name='wc_money_movements' then 'money' else 'fans' end;
  if (v_resource='money' and not v_settings.finances_enabled)
    or (v_resource='fans' and not v_settings.fans_enabled) then
    raise exception 'This resource is disabled for this career.'; end if;
  if new.origin is null then
    if v_resource='money' then
      new.origin := case
        when new.category='signing' and new.roster_membership_id is not null then 'contract_signing'
        when new.category='contract_extension' and new.roster_membership_id is not null then 'contract_extension'
        when new.category='show_settlement' and new.event_id is not null then 'show_settlement'
        when new.category='season_opening' then 'season_opening' else 'other' end;
    else
      new.origin := case
        when new.event_id is not null and new.description='Adjustment to the final fan total reported after the show.'
          then 'show_settlement'
        when new.event_id is null and new.description ~ '^Starting fan adjustment for season [1-9][0-9]*\.$'
          then 'season_opening' else 'other' end;
    end if;
  end if;
  select (case when v_resource='money' then v_settings.initial_money else v_settings.initial_fans end)::numeric
    + coalesce(sum(m.amount),0) + new.amount::numeric into v_total
  from public.wc_mygm_resource_movements(new.game_id,v_resource) m;
  if v_total < 0 then raise exception 'The movement would leave the total below zero.'; end if;
  if v_total > 9223372036854775807::numeric then
    raise exception 'The updated total is outside the supported bigint range.'; end if;
  return new;
end;
$fn$;
create trigger wc_money_resource_guard before insert or update or delete on public.wc_money_movements
for each row execute function public.wc_guard_mygm_resource_movement();
create trigger wc_fan_resource_guard before insert or update or delete on public.wc_fan_movements
for each row execute function public.wc_guard_mygm_resource_movement();

-- The request trigger owns result construction even for direct table inserts;
-- clients cannot forge the stored response or attach an unrelated movement.
create function public.wc_apply_mygm_resource_request()
returns trigger language plpgsql security invoker set search_path = '' as $fn$
declare v_game public.wc_games%rowtype; v_settings public.wc_mygm_settings%rowtype;
  v_id uuid := gen_random_uuid(); v_total numeric; v_movement jsonb;
begin
  if tg_op <> 'INSERT' then
    if tg_op='DELETE' and not exists(select 1 from public.wc_games where id=old.game_id) then
      return old; end if;
    raise exception 'Adjustment requests are immutable.';
  end if;
  if auth.uid() is null then raise exception 'Authentication is required.'; end if;
  if new.resource is null or new.resource not in ('money','fans') then
    raise exception 'Resource must be money or fans.'; end if;
  if new.request_id is null then raise exception 'A request ID is required.'; end if;
  if new.amount is null or new.amount=0 then raise exception 'Amount must be a nonzero integer.'; end if;
  new.reason := regexp_replace(new.reason,'^[[:space:]]+|[[:space:]]+$','','g');
  if new.reason is null or char_length(new.reason) not between 1 and 500 then
    raise exception 'Enter a reason between 1 and 500 characters.'; end if;
  select * into v_game from public.wc_games where id=new.game_id and owner_id=auth.uid()
    and mode='mygm' for update;
  if not found then raise exception 'Career could not be found.'; end if;
  select * into v_settings from public.wc_mygm_settings where game_id=new.game_id;
  if not found then raise exception 'Career settings could not be found.'; end if;
  if (new.resource='money' and not v_settings.finances_enabled)
    or (new.resource='fans' and not v_settings.fans_enabled) then
    raise exception 'This resource is disabled for this career.'; end if;
  perform public.wc_assert_mygm_season_ready(new.game_id);
  if exists(select 1 from public.wc_events where game_id=new.game_id and status in ('draft','confirmed')) then
    raise exception 'Complete all pending shows before recording a manual adjustment.'; end if;
  select (case when new.resource='money' then v_settings.initial_money else v_settings.initial_fans end)::numeric
    + coalesce(sum(m.amount),0) + new.amount::numeric into v_total
  from public.wc_mygm_resource_movements(new.game_id,new.resource) m;
  if v_total < 0 then raise exception 'The movement would leave the total below zero.'; end if;
  if v_total > 9223372036854775807::numeric then
    raise exception 'The updated total is outside the supported bigint range.'; end if;
  v_movement := jsonb_build_object('id',v_id,'tick',v_game.current_tick,
    'season',((v_game.current_tick-1)/50)+1,'week',((v_game.current_tick-1)%50)+1,
    'amount',new.amount::text,'description',new.reason,'origin','manual',
    'category',case when new.resource='money' then 'manual_adjustment' else null end,
    'event_id',null,'segment_id',null,'roster_membership_id',null,'request_id',new.request_id);
  new.result := jsonb_build_object('career_id',new.game_id,'resource',new.resource,
    'request_id',new.request_id,'current_tick',v_game.current_tick,
    'current_total',v_total::text,'movement',v_movement);
  return new;
end;
$fn$;
create trigger wc_resource_request_apply before insert or update or delete
on public.wc_mygm_resource_requests for each row execute function public.wc_apply_mygm_resource_request();

-- AFTER INSERT makes the request visible before the ledger FK/link checks,
-- including sessions using SET CONSTRAINTS ALL IMMEDIATE.
create function public.wc_insert_mygm_resource_request_movement()
returns trigger language plpgsql security invoker set search_path = '' as $fn$
declare v_id uuid := (new.result #>> '{movement,id}')::uuid;
  v_tick integer := (new.result ->> 'current_tick')::integer; v_total numeric;
begin
  if new.resource='money' then
    insert into public.wc_money_movements(id,game_id,tick,category,amount,description,origin,request_id)
    values(v_id,new.game_id,v_tick,'manual_adjustment',new.amount,new.reason,'manual',new.request_id);
    select s.initial_money::numeric+coalesce((select sum(m.amount::numeric)
      from public.wc_money_movements m where m.game_id=new.game_id),0)
    into v_total from public.wc_mygm_settings s where s.game_id=new.game_id;
  else
    insert into public.wc_fan_movements(id,game_id,tick,amount,description,origin,request_id)
    values(v_id,new.game_id,v_tick,new.amount,new.reason,'manual',new.request_id);
    select s.initial_fans::numeric+coalesce((select sum(m.amount::numeric)
      from public.wc_fan_movements m where m.game_id=new.game_id),0)
    into v_total from public.wc_mygm_settings s where s.game_id=new.game_id;
  end if;
  if v_total is distinct from (new.result ->> 'current_total')::numeric then
    raise exception 'The persisted adjustment does not match its balance snapshot.'; end if;
  return null;
end;
$fn$;
create trigger wc_resource_request_movement after insert on public.wc_mygm_resource_requests
for each row execute function public.wc_insert_mygm_resource_request_movement();

create function public.wc_check_mygm_manual_movement()
returns trigger language plpgsql security invoker set search_path = '' as $fn$
declare v_request public.wc_mygm_resource_requests%rowtype; v_resource text;
begin
  if new.origin<>'manual' then return null; end if;
  -- A request and its movement may both have cascaded away before this
  -- deferred INSERT check runs at commit (career deletion in the same txn).
  if not exists(select 1 from public.wc_games where id=new.game_id) then return null; end if;
  v_resource := case when tg_table_name='wc_money_movements' then 'money' else 'fans' end;
  select * into v_request from public.wc_mygm_resource_requests
    where game_id=new.game_id and request_id=new.request_id;
  if not found or v_request.resource<>v_resource or v_request.amount<>new.amount
    or v_request.reason is distinct from new.description
    or v_request.result #>> '{movement,id}' is distinct from new.id::text
    or new.event_id is not null then
    raise exception 'A manual movement must match its original adjustment request.'; end if;
  return null;
end;
$fn$;
create constraint trigger wc_money_manual_request_link after insert on public.wc_money_movements
deferrable initially immediate for each row execute function public.wc_check_mygm_manual_movement();
create constraint trigger wc_fan_manual_request_link after insert on public.wc_fan_movements
deferrable initially immediate for each row execute function public.wc_check_mygm_manual_movement();

create function public.wc_adjust_mygm_resource(p_game_id uuid,p_resource text,
  p_amount text,p_reason text,p_request_id uuid)
returns jsonb language plpgsql security invoker set search_path = '' as $fn$
declare v_game public.wc_games%rowtype; v_amount numeric; v_reason text;
  v_request public.wc_mygm_resource_requests%rowtype;
begin
  if auth.uid() is null then raise exception 'Authentication is required.'; end if;
  if p_resource is null or p_resource not in ('money','fans') then
    raise exception 'Resource must be money or fans.'; end if;
  if p_request_id is null then raise exception 'A request ID is required.'; end if;
  if p_amount is null or p_amount !~ '^-?(0|[1-9][0-9]{0,18})$' then
    raise exception 'Amount must be a nonzero integer string within the bigint range.'; end if;
  v_amount := p_amount::numeric;
  if v_amount=0 or v_amount < -9223372036854775808::numeric or v_amount > 9223372036854775807::numeric then
    raise exception 'Amount must be a nonzero integer string within the bigint range.'; end if;
  v_reason := regexp_replace(p_reason,'^[[:space:]]+|[[:space:]]+$','','g');
  if v_reason is null or char_length(v_reason) not between 1 and 500 then
    raise exception 'Enter a reason between 1 and 500 characters.'; end if;
  select * into v_game from public.wc_games where id=p_game_id and owner_id=auth.uid()
    and mode='mygm' for update;
  if not found then raise exception 'Career could not be found.'; end if;
  select * into v_request from public.wc_mygm_resource_requests
    where game_id=p_game_id and request_id=p_request_id;
  if found then
    if v_request.resource is distinct from p_resource or v_request.amount::numeric<>v_amount
      or v_request.reason is distinct from v_reason then
      raise exception 'This request ID has already been used with a different payload.'; end if;
    return v_request.result;
  end if;
  insert into public.wc_mygm_resource_requests(game_id,request_id,resource,amount,reason,result)
  values(p_game_id,p_request_id,p_resource,v_amount::bigint,v_reason,'{}'::jsonb)
  returning * into v_request;
  return v_request.result;
end;
$fn$;

-- Trigger functions cannot be invoked as RPCs. Read helpers retain ownership
-- filters and invoker semantics even when called directly by authenticated.
revoke all on function public.wc_guard_mygm_resource_movement() from public,anon,authenticated;
revoke all on function public.wc_apply_mygm_resource_request() from public,anon,authenticated;
revoke all on function public.wc_insert_mygm_resource_request_movement() from public,anon,authenticated;
revoke all on function public.wc_check_mygm_manual_movement() from public,anon,authenticated;
revoke all on function public.wc_mygm_resource_movements(uuid,text) from public,anon;
revoke all on function public.wc_mygm_resource_weeks(uuid,text,numeric,integer,integer,integer) from public,anon;
revoke all on function public.wc_get_mygm_resource_overview(uuid,text,integer,integer) from public,anon;
revoke all on function public.wc_get_mygm_resource_history(uuid,text,integer,integer,integer,integer) from public,anon;
revoke all on function public.wc_adjust_mygm_resource(uuid,text,text,text,uuid) from public,anon;
grant execute on function public.wc_mygm_resource_movements(uuid,text),
  public.wc_mygm_resource_weeks(uuid,text,numeric,integer,integer,integer),
  public.wc_get_mygm_resource_overview(uuid,text,integer,integer),
  public.wc_get_mygm_resource_history(uuid,text,integer,integer,integer,integer),
  public.wc_adjust_mygm_resource(uuid,text,text,text,uuid) to authenticated;
commit;
