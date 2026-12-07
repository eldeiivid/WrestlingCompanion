# Inspección de solo lectura de Supabase

Estas consultas sirven para conocer el estado real de la BD remota sin conectar a Claude ni a otra herramienta con credenciales. Todas son `SELECT` sobre el catálogo de PostgreSQL. No crean, modifican ni borran nada.

## Qué se obtiene

| Archivo | Contenido |
| --- | --- |
| `01_resumen.sql` | Versión de PostgreSQL, extensiones y conteo de tablas, funciones, políticas y triggers. |
| `02_tablas_columnas.sql` | Tablas y vistas de `public`, con tipo, nulabilidad y default de cada columna. |
| `03_restricciones_indices.sql` | Claves primarias y foráneas, unique, check e índices. |
| `04_tipos.sql` | Enums, dominios y tipos compuestos propios. |
| `05_rls_politicas.sql` | Si RLS está activo en cada tabla y la definición de cada política. |
| `06_permisos.sql` | Grants de tablas y `EXECUTE` de funciones por rol. |
| `07_funciones.sql` | Definición completa de cada función/RPC de `public`, `SECURITY DEFINER` y `search_path`. |
| `08_triggers.sql` | Triggers de `public` y `auth`. |
| `09_conteo_filas.sql` | Número de filas por tabla, sin contenido. |
| `10_catalogos.sql` | Contenido de las tablas de referencia compartidas: catálogos de marcas, managers, luchadores y títulos; formatos, estipulaciones, tipos de promo, dificultades, rulesets, costes por dificultad y calificaciones. Excluye toda tabla con `game_id`/`owner_id`/`user_id` o enlazada a `auth` (como `wc_profiles`). |
| `11_migraciones.sql` | Opcional. Migraciones de la CLI de Supabase, si existen. |

No se consulta contenido de partidas, cuentas de usuario (`auth.users`) ni movimientos económicos.

## Cómo ejecutarlas

1. Abrir el proyecto en el panel de Supabase y entrar en **SQL Editor**.
2. Crear una consulta nueva, pegar el contenido **de un solo archivo** y pulsar **Run**. Cada archivo es una única consulta: así el editor muestra un único resultado.
3. En el resultado, usar **Export → Download CSV**.
4. Guardar el CSV en `supabase/exports/` con el mismo nombre que el archivo (`01_resumen.csv`, `02_tablas_columnas.csv`…).
5. Repetir con cada archivo. Si una consulta falla, copiar el mensaje de error en `supabase/exports/<nombre>.error.txt` y seguir con la siguiente.

`11_migraciones.sql` fallará si nunca se usaron migraciones de la CLI. Es normal.

Si el editor avisa de que una consulta contiene operaciones destructivas, no ejecutarla y revisar el archivo: ninguna de estas consultas debería provocar ese aviso.

## Privacidad

`supabase/exports/` está en `.gitignore` y su contenido no se sube a GitHub. Los CSV contienen la estructura de la BD y los catálogos, no datos personales; aun así, revisarlos antes de compartirlos fuera del proyecto.

## Después de exportar

Con los CSV en `supabase/exports/` se puede:

- Comparar las funciones reales con los scripts de `supabase/sql/` y saber cuáles están instalados (por ejemplo, si `wc_close_mygm_show` acepta el payload v3).
- Revisar RLS, grants y triggers frente a lo descrito en `docs/05-base-datos.md`.
- Actualizar `docs/10-estado-pendientes.md` con lo verificado y su fecha.
