-- SOLO LECTURA. Tablas y vistas del schema public con sus columnas.
-- Guardar el resultado como supabase/exports/02_tablas_columnas.csv
select
  c.relname as table_name,
  case c.relkind
    when 'r' then 'table' when 'p' then 'partitioned table'
    when 'v' then 'view' when 'm' then 'materialized view'
  end as kind,
  a.attnum as position,
  a.attname as column_name,
  format_type(a.atttypid, a.atttypmod) as data_type,
  a.attnotnull as not_null,
  pg_get_expr(d.adbin, d.adrelid) as default_value,
  nullif(a.attidentity::text, '') as identity,
  nullif(a.attgenerated::text, '') as generated,
  col_description(c.oid, a.attnum) as column_comment,
  obj_description(c.oid, 'pg_class') as table_comment,
  case when c.relkind in ('v', 'm') and a.attnum = 1
    then pg_get_viewdef(c.oid, true) end as view_definition
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
join pg_attribute a on a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
left join pg_attrdef d on d.adrelid = c.oid and d.adnum = a.attnum
where n.nspname = 'public'
  and c.relkind in ('r', 'p', 'v', 'm')
  and not exists (
    select 1 from pg_depend dep
    where dep.classid = 'pg_class'::regclass and dep.objid = c.oid and dep.deptype = 'e'
  )
order by c.relname, a.attnum;
