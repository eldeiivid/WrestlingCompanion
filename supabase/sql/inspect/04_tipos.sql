-- SOLO LECTURA. Tipos propios del schema public: enums, dominios y tipos compuestos.
-- Guardar el resultado como supabase/exports/04_tipos.csv
select t.typname::text as type_name, 'enum' as kind,
  string_agg(e.enumlabel::text, ', ' order by e.enumsortorder) as definition
from pg_type t
join pg_namespace n on n.oid = t.typnamespace
join pg_enum e on e.enumtypid = t.oid
where n.nspname = 'public'
group by t.typname
union all
select t.typname::text, 'domain',
  format_type(t.typbasetype, t.typtypmod) || coalesce(' ' || (
    select string_agg(pg_get_constraintdef(c.oid), ' ')
    from pg_constraint c where c.contypid = t.oid
  ), '')
from pg_type t
join pg_namespace n on n.oid = t.typnamespace
where n.nspname = 'public' and t.typtype = 'd'
union all
select t.typname::text, 'composite',
  string_agg(a.attname || ' ' || format_type(a.atttypid, a.atttypmod), ', ' order by a.attnum)
from pg_type t
join pg_namespace n on n.oid = t.typnamespace
join pg_class c on c.oid = t.typrelid and c.relkind = 'c'
join pg_attribute a on a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
where n.nspname = 'public'
group by t.typname
order by 2, 1;
