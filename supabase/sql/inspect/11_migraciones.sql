-- SOLO LECTURA. OPCIONAL. Migraciones registradas por la CLI de Supabase.
-- Solo existe si alguna vez se usaron migraciones de la CLI
-- (ver la fila supabase_migrations_table en 01_resumen).
-- Si da el error "relation ... does not exist", no pasa nada: no hay migraciones registradas.
-- Guardar el resultado como supabase/exports/11_migraciones.csv
select version, name
from supabase_migrations.schema_migrations
order by version;
