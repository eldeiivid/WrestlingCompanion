-- SOLO LECTURA. Funciones y procedimientos del schema public con su definición completa.
-- Excluye funciones que pertenecen a extensiones.
-- Guardar el resultado como supabase/exports/07_funciones.csv
select
  p.proname::text as function_name,
  p.oid::regprocedure::text as signature,
  pg_get_function_result(p.oid) as returns,
  case p.prokind
    when 'f' then 'function' when 'p' then 'procedure'
    when 'a' then 'aggregate' when 'w' then 'window'
  end as kind,
  l.lanname::text as language,
  p.prosecdef as security_definer,
  case p.provolatile when 'i' then 'immutable' when 's' then 'stable' else 'volatile' end as volatility,
  array_to_string(p.proconfig, '; ') as settings,
  pg_get_userbyid(p.proowner)::text as owner,
  md5(p.prosrc) as source_md5,
  case when p.prokind in ('f', 'p') then pg_get_functiondef(p.oid) end as definition
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
join pg_language l on l.oid = p.prolang
where n.nspname = 'public'
  and not exists (
    select 1 from pg_depend dep
    where dep.classid = 'pg_proc'::regclass and dep.objid = p.oid and dep.deptype = 'e'
  )
order by 1, 2;
