-- SOLO LECTURA. Claves primarias, foráneas, unique, check e índices.
-- Guardar el resultado como supabase/exports/03_restricciones_indices.csv
select
  c.conrelid::regclass::text as table_name,
  'constraint' as object_type,
  c.conname::text as name,
  case c.contype
    when 'p' then 'primary key' when 'f' then 'foreign key'
    when 'u' then 'unique' when 'c' then 'check'
    when 'x' then 'exclusion' when 't' then 'constraint trigger'
    else c.contype::text
  end as kind,
  pg_get_constraintdef(c.oid) as definition
from pg_constraint c
join pg_namespace n on n.oid = c.connamespace
where n.nspname = 'public' and c.conrelid <> 0
union all
select
  i.indrelid::regclass::text,
  'index',
  ic.relname::text,
  case when i.indisprimary then 'primary' when i.indisunique then 'unique' else 'index' end,
  pg_get_indexdef(i.indexrelid)
from pg_index i
join pg_class ic on ic.oid = i.indexrelid
join pg_namespace n on n.oid = ic.relnamespace
where n.nspname = 'public'
order by 1, 2, 3;
