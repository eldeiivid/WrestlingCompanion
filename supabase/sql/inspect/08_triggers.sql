-- SOLO LECTURA. Triggers de los schemas public y auth.
-- Guardar el resultado como supabase/exports/08_triggers.csv
select
  n.nspname::text as schema_name,
  c.relname::text as table_name,
  t.tgname::text as trigger_name,
  case t.tgenabled
    when 'O' then 'enabled' when 'D' then 'disabled'
    when 'R' then 'replica only' when 'A' then 'always'
  end as status,
  t.tgfoid::regprocedure::text as trigger_function,
  pg_get_triggerdef(t.oid) as definition
from pg_trigger t
join pg_class c on c.oid = t.tgrelid
join pg_namespace n on n.oid = c.relnamespace
where n.nspname in ('public', 'auth') and not t.tgisinternal
order by 1, 2, 3;
