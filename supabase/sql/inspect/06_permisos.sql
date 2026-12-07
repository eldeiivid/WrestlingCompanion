-- SOLO LECTURA. Permisos (grants) sobre tablas, vistas y funciones del schema public.
-- Guardar el resultado como supabase/exports/06_permisos.csv
select
  'table' as object_type,
  c.relname::text as object_name,
  coalesce(r.rolname::text, 'PUBLIC') as grantee,
  string_agg(acl.privilege_type, ', ' order by acl.privilege_type) as privileges
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
cross join lateral aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) acl
left join pg_roles r on r.oid = acl.grantee
where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm')
group by c.relname, r.rolname
union all
select
  'function',
  p.oid::regprocedure::text,
  coalesce(r.rolname::text, 'PUBLIC'),
  string_agg(acl.privilege_type, ', ' order by acl.privilege_type)
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
cross join lateral aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) acl
left join pg_roles r on r.oid = acl.grantee
where n.nspname = 'public'
  and not exists (
    select 1 from pg_depend dep
    where dep.classid = 'pg_proc'::regclass and dep.objid = p.oid and dep.deptype = 'e'
  )
group by p.oid, r.rolname
order by 1, 2, 3;
