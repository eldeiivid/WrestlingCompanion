-- Read-only. Run before installation and retain every result set for review.
select version();
select c.relname, c.relrowsecurity, c.relforcerowsecurity,
  pg_get_userbyid(c.relowner) as owner
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname in
  ('wc_games', 'wc_mygm_settings', 'wc_events', 'wc_money_movements', 'wc_fan_movements','wc_mygm_season_transitions');
select * from pg_policies where schemaname = 'public' and tablename in
  ('wc_games', 'wc_mygm_settings', 'wc_events', 'wc_money_movements', 'wc_fan_movements','wc_mygm_season_transitions')
order by tablename, policyname;
select * from information_schema.role_table_grants where table_schema = 'public'
and table_name in ('wc_games', 'wc_mygm_settings', 'wc_events', 'wc_money_movements', 'wc_fan_movements','wc_mygm_season_transitions')
order by table_name, grantee, privilege_type;
select * from information_schema.column_privileges where table_schema = 'public'
and table_name in ('wc_games', 'wc_mygm_settings', 'wc_events', 'wc_money_movements', 'wc_fan_movements','wc_mygm_season_transitions');
select c.conrelid::regclass as relation, c.conname, pg_get_constraintdef(c.oid)
from pg_constraint c where c.conrelid in
  ('public.wc_games'::regclass, 'public.wc_mygm_settings'::regclass,
   'public.wc_money_movements'::regclass, 'public.wc_fan_movements'::regclass);
select t.tgrelid::regclass as relation, t.tgname, pg_get_triggerdef(t.oid)
from pg_trigger t where not t.tgisinternal and t.tgrelid in
  ('public.wc_games'::regclass, 'public.wc_events'::regclass,
   'public.wc_money_movements'::regclass, 'public.wc_fan_movements'::regclass);
-- All producers, including any added since the supplied function export.
select p.oid::regprocedure as signature, p.prosecdef as security_definer,
  p.proacl, pg_get_functiondef(p.oid) as definition
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.prokind = 'f' and
  (p.prosrc ~ 'wc_(money|fan)_movements' or p.proname in
    ('wc_close_mygm_show', 'wc_confirm_mygm_booking', 'wc_delete_mygm_career'))
order by p.proname;
select 'money' as resource, category, event_id is not null as has_show,
  roster_membership_id is not null as has_contract, count(*)::text
from public.wc_money_movements group by 2, 3, 4;
select event_id is not null as has_show, description, count(*)::text
from public.wc_fan_movements group by 1, 2 order by 1, 2;
