# Base de datos, seguridad y contratos

## Alcance de lo que conocemos

Supabase proporciona Auth y persistencia PostgreSQL. El frontend consulta tablas y RPC mediante el cliente publicado. El repositorio contiene scripts que amplían una BD existente, documentación de contratos y fixtures locales de pruebas.

**No contiene una instalación completa y certificada desde cero de toda la BD de producción.** Los documentos previos mencionan un export de esquema y funciones aportado en otra conversación, pero su mención no sustituye un export vigente disponible y revisado aquí. No inventar columnas, políticas, triggers o relaciones que no se puedan comprobar.

Los tipos TypeScript describen respuestas/entradas del cliente; no son definiciones completas de tablas SQL. Un fixture reconstruye lo necesario para una prueba, no el esquema completo del servicio real.

## Modelo lógico observado

Las siguientes entidades están referenciadas por consultas o scripts locales. Las relaciones expresan su función lógica; la nulabilidad, cardinalidad y todas las claves físicas deben confirmarse en el esquema real.

| Entidades/tablas | Función y relación lógica |
| --- | --- |
| `auth.users` y `wc_games.owner_id` | Usuario autenticado propietario de una carrera. La configuración real de Auth es externa al código cliente. |
| `wc_games` | Identidad, modo, nombre, slug y reloj de carrera. |
| `wc_mygm_settings` | Opciones de MyGM, reglas y baselines de dinero/fans para una carrera. |
| `wc_game_brands` | Marca de la carrera, utilizada por miembros, shows y encabezados según los contratos. |
| `wc_game_managers` | General managers de la carrera, asociados a la marca en el select de biblioteca. |
| `wc_catalog_brands`, `wc_catalog_managers`, `wc_mygm_difficulties` | Catálogos usados en la creación. |
| `wc_catalog_wrestlers`, `wc_catalog_wrestler_classes` | Catálogo de luchadores y clases disponibles. |
| `wc_game_wrestlers` | Identidad y estado del luchador dentro de una carrera. |
| `wc_roster_memberships` | Períodos de pertenencia al roster y límites contractuales. |
| `wc_catalog_titles`, `wc_game_titles` | Catálogo de títulos y títulos de una carrera. |
| `wc_events` | Shows con tick y estado de booking. |
| `wc_segments` | Segmentos ordenados de un show; costo y relación con sus detalles. |
| `wc_matches`, `wc_match_participants`, `wc_match_formats` | Combates, participantes/lados y formatos. No constituyen una lista exhaustiva de tablas de booking. |
| `wc_match_ratings`, `wc_promo_ratings` | Catálogos de calificación consumidos por resultados. |
| `wc_feuds`, `wc_feud_members`, `wc_feud_log` | Rivalidades, bandos y actividad histórica. |
| `wc_title_reigns`, `wc_reign_holders`, `wc_title_defenses` | Reinados individuales, sus titulares y defensas. |
| `wc_money_movements`, `wc_fan_movements` | Movimientos firmados para construir balances. |
| `wc_mygm_season_transitions` | Proceso de cambio de temporada. |
| `wc_mygm_rivalry_requests` | Control de reintentos de creación/edición manual de rivalidades. |
| `wc_mygm_resource_requests` | Control de reintentos y respuesta persistida de ajustes de recursos. |

`wc_mygm_resource_movements` y `wc_mygm_resource_weeks` son helpers de funciones en el script de recursos; no tratarlos como tablas por coincidir en prefijo.

## Ownership y autorización

La sesión del cliente y los redirects de React sirven para UX. La autorización real debe conservar autenticación, comprobación de propietario y RLS/grants en PostgreSQL.

Los scripts de recursos y rivalidades revisados usan la identidad del llamador (`SECURITY INVOKER`) y validan propiedad. No es correcto cambiar a `SECURITY DEFINER` para ocultar un problema de permisos. Los privilegios efectivos de tablas y funciones dependen del entorno real.

Para recursos se documenta `search_path = ''` y permiso de ejecución restringido a `authenticated` y el rol dueño. No generalizar estos atributos a todas las RPC heredadas sin inspeccionarlas.

Al revisar una función comprobar autenticación, propiedad de todos los IDs recibidos, acceso a entidades de otra carrera, RLS, EXECUTE, grants de tablas y efectos de triggers. Un filtro `.eq('game_id', ...)` en el cliente no reemplaza esas comprobaciones.

## Llamadas y respuestas

[Referencia de integraciones](09-referencia-integraciones.md) enumera las llamadas literales del cliente con sus parámetros y archivos. Usarla como índice de consumidores, no como prueba de que las funciones existen o tienen esas firmas en la BD remota.

En general:

- Las consultas usan `AbortSignal` cuando el cliente Supabase lo permite.
- Los servicios propagan errores y muchos validan identidad, tipos y coherencia de la respuesta.
- Los UUID de catálogo, carrera, título, evento y membresía no son intercambiables.
- Slugs pertenecen a navegación; las mutaciones siguen usando UUID.
- Las respuestas de recursos usan strings decimales también para conteos grandes y porcentajes; respetar el contrato exacto.

Para recursos el tipo compartido está en [mygm-resources.types.ts](../supabase/contracts/mygm-resources.types.ts), reexportado por el frontend. Los ejemplos JSON sirven para contratos y pruebas, no son datos reales de una cuenta.

## Scripts disponibles e instalación

Esta tabla no es una instrucción para ejecutar todos los scripts indiscriminadamente. Primero inspeccionar qué hay instalado, luego seguir las precondiciones del script correspondiente.

| Script | Propósito y dependencia |
| --- | --- |
| `mygm_slugs.sql` | Slugs de carreras/títulos y resolución de ruta; backfill y generación. |
| `mygm_wrestler_slugs.sql` | Slugs de luchadores; instalar después del soporte de slugs de carrera. |
| `wrestler_profile_reigns.sql` | Wrapper de lectura del perfil con historial de reinados; conserva la RPC original. |
| `save_mygm_rivalry.sql` | Guardado manual de rivalidades y requests; depende de tablas/funciones originales existentes. No rerun sin revisar su creación de tabla. |
| `manage_mygm_rivalry.sql` | Finalizar/eliminar después del soporte de guardado. |
| `inspect_mygm_resources.sql` | Inspeccionar productores de movimientos, triggers, políticas, grants y cascadas antes de instalar recursos. |
| `mygm_resources.sql` | Consultas y ajustes de recursos, metadata de origen e invariantes de movimientos. |
| `mygm_show_income.sql` | Adaptar funciones existentes a payload económico v3 preservando compatibilidad v1/v2; instalar antes del frontend que envía v3. |
| `mygm_show_income_feud_compat.sql` | Compatibilidad para instalaciones previas del parche de ingresos: acciones de rivalidad en arrays para versiones 2 y 3. |

Los parches de show income trabajan sobre definiciones existentes. No sirven para reconstruir `wc_close_mygm_show` y toda su dependencia en una BD vacía. Debe inspeccionarse la definición real y la aplicabilidad del parche.

`supabase/sql/inspect/` contiene consultas de solo lectura para exportar el estado real de la BD (estructura, funciones, RLS, permisos, triggers y catálogos); ver su README.

Hay verificadores `verify_mygm_slugs.sql`, `verify_manage_mygm_rivalry.sql`, `verify_wrestler_profile_reigns.sql` y `verify_mygm_resources.sql`. Son comprobaciones con fixtures/rollback según sus documentos. Leer el archivo y sus precondiciones antes de usarlo, y comprobar el rollback si una ejecución falla.

## Historial, concurrencia y reintentos

Las operaciones de recursos documentadas bloquean `wc_games FOR UPDATE`, coordinándose con operaciones financieras/booking. Los triggers protegen incluso inserciones de movimientos procedentes de otros productores existentes.

Los movimientos y requests de recursos son append-only: corregir requiere una entrada compensatoria con motivo, no reescribir el registro anterior. La excepción es la cascada tras eliminar la propia carrera; debe ser compatible con las FK reales.

Request UUID se reutiliza únicamente para el mismo intento lógico y payload canónico. No generar otro automáticamente tras un timeout que puede haber ocurrido después del commit. Tampoco suponer que todas las RPC comparten la misma estrategia: el cierre compara su payload y otras operaciones usan `p_request_id` o IDs estables.

## Estado remoto verificado (4 de diciembre de 2026)

Fuente: consultas de solo lectura de [supabase/sql/inspect/](../supabase/sql/inspect/README.md), ejecutadas por el propietario en el SQL Editor del proyecto Supabase de producción. Los CSV quedan en `supabase/exports/`, que no se versiona. Es una foto de esa fecha: repetir las consultas tras cambiar la BD.

### Inventario

- PostgreSQL 17.6. Extensiones relevantes en el schema `extensions` (`pgcrypto`, `uuid-ossp`, `pg_stat_statements`) y `supabase_vault`.
- `public` contiene 52 tablas, 1 vista (`wc_catalog_wrestler_classes`), 83 funciones, 54 políticas y 15 triggers. No hay enums ni dominios: los valores permitidos se expresan con `CHECK` sobre `text`.
- No existe `supabase_migrations.schema_migrations`: los scripts se aplican a mano en el SQL Editor y no hay registro automático de qué se ejecutó. Para saberlo, comparar definiciones como se hizo aquí.
- Tablas que no figuraban en el modelo lógico anterior: `wc_profiles`, `wc_groups`, `wc_group_members`, `wc_event_brands`, `wc_mygm_news`, `wc_roster_contract_log`, `wc_mygm_season_candidates`, `wc_stipulations`, `wc_stipulation_formats`, `wc_promo_types`, `wc_mygm_rulesets`, los costes por dificultad (`wc_mygm_stipulation_costs`, `wc_mygm_promo_costs`, `wc_mygm_action_costs`) y las de Universe (`wc_universe_settings`, `wc_stories`, `wc_story_members`, `wc_story_chapters`, todas vacías).
- `wc_profiles` está vacía, ningún trigger la rellena al registrarse y el cliente no la consulta.

### Scripts del repositorio instalados

Se comparó el código de cada función remota con los scripts de `supabase/sql/` ignorando espacios y comentarios.

| Script | Estado remoto |
| --- | --- |
| `mygm_slugs.sql` + `mygm_wrestler_slugs.sql` | Instalados. `wc_assign_mygm_slug` coincide con la versión de luchadores, que sustituye a la de `mygm_slugs.sql`. |
| `wrestler_profile_reigns.sql` | Instalado. |
| `save_mygm_rivalry.sql`, `manage_mygm_rivalry.sql` | Instalados. |
| `mygm_resources.sql` | Instalado: sus 9 funciones, columnas `origin`/`request_id`, restricciones y triggers de guardia. |
| `mygm_show_income.sql` (+ compat) | Instalado: `wc_mygm_result_feud_actions`, `wc_validate_mygm_show_results` y `wc_close_mygm_show` llevan la marca `wc_show_income_v3` y aceptan la versión 3. |

Las 58 RPC que llama el cliente existen y aceptan los nombres de parámetros que envía; las 12 tablas consultadas con `.from()` existen.

Funciones sin llamada directa desde el cliente y su uso: `wc_add_mygm_match`/`_with_title`, `wc_update_mygm_match`/`_with_title`, `wc_set_mygm_match_interference` y `wc_set_mygm_match_title` son pasos internos de `wc_save_mygm_match`; `wc_get_mygm_segment_rivalries` la usan el detalle de show, el de rivalidad y la generación de noticias; `wc_owns_game` la usan 29 políticas RLS; el resto son funciones de trigger.

### Seguridad observada

- RLS activo en las 52 tablas y todas tienen política. Todas las políticas son solo para `authenticated`; `anon` no tiene grants sobre tablas.
- Las 15 tablas de catálogo y costes permiten `SELECT` con `true` a `authenticated`; son datos compartidos.
- Las tablas de partida usan `wc_owns_game(game_id)`, o una comprobación equivalente de `owner_id = auth.uid()` y `mode = 'mygm'`. Las tablas de requests, noticias, log contractual y transiciones de temporada solo admiten `SELECT` o `INSERT`; se escriben mediante RPC.
- 16 funciones son `SECURITY DEFINER`, todas con `search_path = ''`. Las 12 invocables por `authenticated` (incluida `wc_owns_game`, que usan las políticas) comprueban `auth.uid()`/propietario; las 4 restantes son funciones de trigger sin `EXECUTE` para `authenticated`. Contratos, temporada, noticias y borrado de carrera usan este modo; recursos, rivalidades y slugs de ruta siguen como invoker.
- Ninguna función queda sin `search_path` fijo.
- `wc_get_mygm_segment_rivalries` y `wc_mygm_result_feud_actions` tienen `EXECUTE` para `PUBLIC` (incluye `anon`). Son invoker y `anon` no puede leer tablas, así que no exponen datos; revocar ese permiso sería solo higiene y requiere un script aprobado.

### Información remota aún pendiente

1. Configuración de Auth, OAuth, redirects y confirmación de email.
2. Configuración real de Storage, backups y recuperación, si se usan.
3. Entornos y relación entre proyecto Supabase, rama de GitHub y despliegue Vercel.
4. Revisión funcional del cuerpo de las RPC heredadas sin script en el repositorio (booking, temporada, noticias, contratos). Su código está en el export, pero no se ha auditado línea por línea.
