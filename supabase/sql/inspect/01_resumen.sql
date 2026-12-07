-- SOLO LECTURA. Resumen general del entorno.
-- Guardar el resultado como supabase/exports/01_resumen.csv
select 'postgres_version' as item, version() as value
union all select 'database', current_database()
union all select 'current_user', current_user::text
union all
select 'extension:' || e.extname, e.extversion || ' (schema ' || n.nspname || ')'
from pg_extension e join pg_namespace n on n.oid = e.extnamespace
union all
select 'count:' || x.kind, x.total::text
from (
  select 'public_tables' as kind, count(*) as total
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind in ('r', 'p')
  union all
  select 'public_views', count(*)
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind in ('v', 'm')
  union all
  select 'public_functions', count(*)
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and not exists (
      select 1 from pg_depend dep
      where dep.classid = 'pg_proc'::regclass and dep.objid = p.oid and dep.deptype = 'e'
    )
  union all
  select 'public_policies', count(*) from pg_policies where schemaname = 'public'
  union all
  select 'public_triggers', count(*)
  from pg_trigger t join pg_class c on c.oid = t.tgrelid
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and not t.tgisinternal
) x
union all
select 'supabase_migrations_table',
  (to_regclass('supabase_migrations.schema_migrations') is not null)::text;
