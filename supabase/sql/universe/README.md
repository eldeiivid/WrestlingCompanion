# Base de datos de My Universe

**Estado (23 de diciembre de 2026): propuesta sin instalar en producción.** Probada en una copia local (PostgreSQL 16) de la estructura, las funciones y los catálogos de `dbWrestling`, sin datos de partidas.

| Archivo | Contenido |
| --- | --- |
| `01_base.sql` | Fase 1: años, shows, turns, divisiones, traslados de títulos, tag teams, calendario, PLEs e imágenes |
| `02_historias_torneos.sql` | Fase 2: stables, combates especiales, historias y torneos |
| `03_profundidad.sql` | Fase 3: lesiones, retiros, posiciones fijadas del ranking y premios |
| `verify.sql` | 26 comprobaciones con datos de prueba. Termina en `rollback`. Requiere los tres scripts |

Se instalan en orden. Cada uno es una transacción: si algo falla, no queda nada a medias. No son reejecutables.

## Decisión: núcleo compartido

Universe usa las mismas tablas que My GM para partidas, luchadores, shows, títulos, eventos, segmentos, combates y reinados. `wc_games.mode` separa los modos y las RPC de My GM ya filtran por `mode = 'mygm'`. Lo propio de Universe cuelga de `wc_universe_settings`.

Sobre las tablas compartidas solo se añaden columnas opcionales, índices y valores permitidos nuevos. Las restricciones que cambian: `wc_events.status` admite `scheduled` y `skipped`, y `wc_matches.format_id` puede ir vacío solo en combates especiales. Los dos triggers nuevos (turns y traslados de títulos) salen sin escribir cuando la partida es de My GM.

## Reglas que hay que respetar al escribir las RPC

- **`tick` es un día en Universe y una semana en My GM.** Un año son 336 días. Usar `wc_universe_date(tick)`.
- El show semanal usa `wc_events.brand_id`; el PLE usa `wc_event_brands`. Para leer ambos, `wc_universe_event_shows`.
- Cada noche de un PLE es un evento con su cartelera. `wc_ples` es la serie; la edición es `ple_id` más el año del `tick`.
- El calendario se genera por año, una vez, al insertar la fila de `wc_universe_seasons` en la misma transacción.
- El próximo show es el primer evento `scheduled`, `draft` o `confirmed` por `tick, day_position`.
- Al registrar tarde un show omitido, rechazar un cambio de campeón si ese título ya tiene un reinado posterior.
- `wc_feuds` queda solo para My GM. En Universe una rivalidad es una historia con `kind = 'rivalry'`.
- Una lesión está activa si `ended_tick` está vacío y `expected_end_tick` es mayor que el día actual. No hace falta un proceso que la cierre.
- Retirar a un luchador también cierra su membresía de show y deja vacantes sus títulos.
- Las claves foráneas nuevas sin cascada se comprueban al final de la transacción, para que borrar un universo no dependa del orden de las tablas.
- Al borrar un universo, el cliente debe borrar también su carpeta de `universe-images`: la cascada no llega a Storage.

## Fuera de esta propuesta

RPC, noticias de Universe, slugs de rutas, la lista de PLEs con fechas (`wc_catalog_ples` queda vacía) y los formatos y estipulaciones propios de Universe.
