-- SOLO LECTURA. Contenido de las tablas de catálogo (datos compartidos, no partidas de usuarios).
-- Una tabla se considera catálogo si:
--   * no tiene columna game_id, owner_id ni user_id (no pertenece a una partida ni a un usuario), y
--   * no tiene ninguna clave foránea hacia el schema auth (excluye, por ejemplo, wc_profiles).
-- Así entran wc_catalog_*, formatos, estipulaciones, tipos de promo, dificultades,
-- rulesets, costes por dificultad y calificaciones. Cada fila del resultado es un registro en JSON.
-- Guardar el resultado como supabase/exports/10_catalogos.csv
with catalog_tables as (
  select n.nspname::text as schema_name, c.relname::text as table_name
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relkind in ('r', 'p')
    and c.relname like 'wc\_%'
    and not exists (
      select 1 from pg_attribute a
      where a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
        and a.attname in ('game_id', 'owner_id', 'user_id')
    )
    and not exists (
      select 1 from pg_constraint fk
      join pg_class ref on ref.oid = fk.confrelid
      join pg_namespace refn on refn.oid = ref.relnamespace
      where fk.conrelid = c.oid and fk.contype = 'f' and refn.nspname = 'auth'
    )
)
select
  ct.table_name,
  convert_from(decode(x.encoded::text, 'base64'), 'UTF8')::jsonb as row_data
from catalog_tables ct
cross join lateral unnest(xpath(
  '/table/row/j/text()',
  query_to_xml(
    format(
      'select encode(convert_to(to_jsonb(t)::text, %L), %L) as j from %I.%I t',
      'UTF8', 'base64', ct.schema_name, ct.table_name
    ),
    false, false, ''
  )
)) as x(encoded)
order by 1, 2::text;
