-- SOLO LECTURA. Número de filas por tabla del schema public. No devuelve contenido.
-- Guardar el resultado como supabase/exports/09_conteo_filas.csv
select
  c.relname::text as table_name,
  (xpath(
    '/row/n/text()',
    query_to_xml(format('select count(*) as n from %I.%I', n.nspname, c.relname), false, true, '')
  ))[1]::text::bigint as row_count
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind in ('r', 'p')
order by 1;
