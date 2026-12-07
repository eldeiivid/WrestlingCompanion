-- SOLO LECTURA. Estado de RLS por tabla y todas las políticas del schema public.
-- Guardar el resultado como supabase/exports/05_rls_politicas.csv
select
  c.relname::text as table_name,
  'rls' as kind,
  null::text as policy_name,
  c.relrowsecurity as rls_enabled,
  c.relforcerowsecurity as rls_forced,
  null::text as permissive,
  null::text as command,
  null::text as roles,
  null::text as using_expression,
  null::text as with_check_expression
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind in ('r', 'p')
union all
select
  p.tablename::text, 'policy', p.policyname::text, null, null,
  p.permissive, p.cmd, array_to_string(p.roles, ', '), p.qual, p.with_check
from pg_policies p
where p.schemaname = 'public'
order by 1, 2 desc, 3;
