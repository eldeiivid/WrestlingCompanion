# Estado, evidencia y pendientes

Fecha: **4 de diciembre de 2026**. Este estado corresponde al checkout local, con cambios previos sin commit. No certifica GitHub ni Vercel ni Supabase remotos.

Herramientas observadas: Node **24.18.0** y npm **11.16.0**, en Windows/PowerShell. Son versiones de esta revisión, no un requisito `engines` declarado por el proyecto.

## Cierre de My GM (23 de diciembre de 2026)

Esta sección es la más reciente. Donde contradiga a las siguientes, vale esta.

**Base de datos.** Se leyó la BD de producción sin modificarla y se comparó cada función con los scripts del repo. Coinciden todas las versiones vigentes, incluidas las tres RPC del 8 de diciembre. Las únicas diferencias son versiones antiguas que otro script posterior reemplaza: `wc_get_mygm_resource_history` en `mygm_resources.sql` y `wc_assign_mygm_slug` en `mygm_slugs.sql`.

**Ciclo completo.** Con esa estructura y los catálogos se montó una copia en PostgreSQL 16 local, sin datos de partidas. En ella se aprobó:

- crear una carrera, y repetir la petición sin duplicarla;
- bookear, confirmar, reabrir y cerrar las semanas 46 a 50, con títulos, promos, rivalidades y un cierre repetido que no duplica efectos;
- fichar, extender y terminar un contrato, y ajustar dinero y fans con reintento;
- cambio de temporada: retener, draft, balances, revisión y confirmación con reintento;
- renombrar y eliminar una carrera, y rechazar a otro usuario.

En la interfaz se recorrieron las pantallas en escritorio y móvil sin errores ni desbordamiento horizontal. La semana 50 y el cambio de temporada se completaron desde los formularios, y el borrador de resultados sobrevivió a una recarga. La creación de carrera se recorrió en la interfaz hasta el roster. El servidor de Supabase se sustituyó por uno local, así que no se probaron el inicio de sesión ni la web publicada.

**Corregido:**

- Los hooks ya no reinician su estado dentro de un efecto. Queda una excepción de lint justificada: el aviso de que el borrador no se pudo guardar.
- La PWA instalada no pasaba a la versión nueva al recargar, porque esperaba un aviso que la interfaz no tiene. Ahora usa `autoUpdate`: la versión nueva se ve en la segunda carga.
- En el perfil de un campeón, si la imagen del título no cargaba, el navegador la pedía de nuevo sin parar.
- El enlace para volver a las carreras no tenía nombre accesible en móvil durante el cambio de temporada.
- `news-arena` pasa de PNG (1,7 MB) a WebP.

**Sigue abierto:**

- Probar en la web publicada con una sesión real, y la PWA instalada en un teléfono.
- Contraste del texto blanco sobre el morado de ECW: 3,88, por debajo del 4,5 recomendado. Cambiarlo afecta a la identidad de la marca y lo decide el propietario.
- JavaScript principal de 1,1 MB (290 kB comprimido). Dividirlo por pantallas es opcional.
- Coherencia de datos entre pestañas o dispositivos abiertos a la vez.
- Activar en Supabase la protección contra contraseñas filtradas, y decidir si se retira el permiso `PUBLIC` de las dos funciones que se describen al final.

## Cobertura observada

| Área | Estado y límite |
| --- | --- |
| MyGM principal | Pantallas, servicios, tipos y reglas para el ciclo de carrera; descritos en los documentos de flujos. |
| Presupuesto/Fans | Implementación local de rutas, gráficos, ledger y ajustes. Ya no corresponde describirlos como pantallas ausentes. |
| Show income | Cliente envía v3; existen SQL y pruebas para cálculo y compatibilidad. Instalación remota no confirmada aquí. |
| Perfiles/reinados | RPC wrapper, validación y pruebas locales; ejecución remota del verificador no confirmada aquí. |
| My Universe | Anunciado como próximo, sin rutas completas del modo. Alcance detallado abierto. |
| Offline | Caché estática y borradores locales; gestión completa de carreras offline no acreditada. |
| Documentación | Visión, arquitectura, flujos, reglas, contratos y guía operativa incorporados en esta revisión. |

## Verificaciones realizadas en esta tarea

| Comprobación | Resultado | Qué demuestra |
| --- | --- | --- |
| Tres suites `node --test tests/...` | **29 pruebas aprobadas, 0 fallos** | Validaciones/cálculos y casos acotados de recursos, ingresos y reinados. |
| `npm run build` | **Aprobado al reintentar fuera del sandbox** | TypeScript y generación del bundle/PWA en este checkout. |
| ESLint sobre `src` en formato JSON | **37 errores, 0 warnings**, todos `react-hooks/set-state-in-effect` | Pendientes de análisis estático en hooks; no 37 fallos funcionales demostrados. |
| Suites PostgreSQL en `supabase/tests/` | No ejecutadas en esta tarea | No hay un resultado nuevo de integración SQL. |
| Web autenticada | No consultada en esta tarea | No hay certificación nueva del estado publicado. |
| BD remota: export de solo lectura (`supabase/sql/inspect/`) | **Todos los scripts del repo instalados**, incluido show income v3; las 58 RPC y 12 tablas del cliente existen; RLS activo en las 52 tablas | Estructura, código instalado y permisos. No prueba que los flujos funcionen de extremo a extremo. Detalle en [BD y contratos](05-base-datos.md#estado-remoto-verificado-4-de-diciembre-de-2026). |

El primer intento de build falló por `EPERM` al abrir `src/assets/backgrounds/news-arena.png` dentro del sandbox. El reintento autorizado fuera del sandbox finalizó correctamente; no se modificó el código para resolverlo.

El build advirtió tamaño de chunk superior a 500 kB: JS principal aproximadamente **1.127 MB** minificado, **284 kB** gzip; CSS aproximadamente **568 kB**, **75 kB** gzip; imagen news arena aproximadamente **1.70 MB**. Son métricas del build de esta fecha, no una medición de tiempos de carga ni un presupuesto de rendimiento aprobado.

Se ejecutó ESLint acotado a `src`; no se afirma que todo `npm run lint` sobre `.` esté validado. El checkout incluye skills y scripts adicionales fuera de `src`.

## Evidencia histórica disponible

`supabase/sql/MYGM_RESOURCES.md` registra 25 grupos de integración aprobados en PostgreSQL 18.6 local con esquema mínimo y políticas de fixture. Ese documento deja pendiente la inspección de productores/políticas y los flujos reales en Supabase. Este registro se conserva como evidencia previa, sin atribuirlo a una nueva ejecución.

La revisión de la web realizada en noviembre recorrió una carrera existente, sus perfiles, booking sin guardado de formularios, rivalidades, títulos, récords, noticias e historial. No ejecutó todo el ciclo de cierre/temporada ni validó cambios posteriores de diciembre.

## Pendientes confirmados de producto

- Desarrollar My Universe tras definir su alcance.
- Mantener alineado el objetivo de companion y la captura manual al añadir funciones.

No hay en esta conversación un backlog completo aprobado con prioridades/fechas. Las siguientes listas son aspectos a verificar o decisiones abiertas, no compromisos nuevos.

## Comprobaciones técnicas pendientes

1. ~~Exportar el estado real de la BD y registrar scripts instalados.~~ Hecho el 4 de diciembre de 2026. Repetir el export tras cada cambio de BD, porque no hay registro de migraciones.
2. ~~Confirmar soporte remoto de cierre v3 y del parser de rivalidades.~~ Confirmado en el código remoto de esa fecha; falta probar un cierre real en una carrera de prueba (punto 3).
3. Verificar en carrera de prueba el ciclo completo: crear, bookear, cerrar, consultar, contratos, ajustar recursos y transición de temporada.
4. Revisar coherencia de caché/refrescos cuando cambian datos desde otra pestaña/dispositivo.
5. Resolver los errores de lint del código de aplicación sin convertir una supresión de regla en una corrección funcional ficticia.
6. Medir rendimiento en dispositivos y decidir si dividir el bundle/optimizar imágenes es prioritario.
7. Revisar el foco visible global, modales y navegación móvil; hay criterios en el documento de UX/UI.
8. Verificar instalación/actualización de la PWA y comportamiento real al perder conexión.
9. `supabase/sql/mygm_show_history_main_event.sql` (main event en el historial de shows): el 8 de diciembre de 2026 la app local, conectada al proyecto Supabase, ya recibía `main_event` en `wc_get_mygm_show_history`, así que está instalado. Probado en PostgreSQL local con `supabase/tests/show-history.test.mjs`; falta repetir el export de la BD para registrar la nueva definición.
10. `supabase/sql/mygm_record_book_show_main_event.sql` (main event de cada show en el ranking "Highest-rated shows" del Record Book): añade `main_event` a `wc_get_mygm_rating_records`. Probado en PostgreSQL local con `supabase/tests/record-book-show-main-event.test.mjs` el 8 de diciembre de 2026. Ese mismo día la app local, conectada al proyecto Supabase, ya recibía `main_event` en el Record Book, así que está instalado; falta repetir el export de la BD.
11. `supabase/sql/mygm_resource_history_wrestler.sql` (foto del luchador en los movimientos de contrato del historial de Budget): añade `wrestler` a `wc_get_mygm_resource_history`. Probado en PostgreSQL local con `supabase/tests/resource-history-wrestler.test.mjs` el 8 de diciembre de 2026 e instalado en Supabase ese mismo día (la app recibe `wrestler` con foto en los seis movimientos de contrato de la carrera de prueba); falta repetir el export de la BD.

## Decisiones o limitaciones que requieren atención por tarea

- No se encontró un flujo general de edición de resultados ya completados en las pantallas revisadas. Definir política y efectos históricos antes de implementarlo.
- No se identificó un editor general de atributos del luchador fuera de los efectos y flujos existentes. Confirmar necesidad y alcance.
- Ajustes de recursos se bloquean con cualquier show draft/confirmed. Es una restricción documentada del contrato actual, no necesariamente un bug.
- Request UUID de ajuste vive en un `useRef` del modal; no se garantiza su conservación tras cerrar/reabrir. Revisar recuperación tras timeout si se amplía el flujo.
- Gráficas del cliente usan el conjunto de semanas entregado por overview; no asumir navegación por todo el histórico multitemporada.
- La creación inicial valida dinero/fans dentro del rango seguro de `Number`, mientras cierre/recursos usan bigint. No prometer el mismo rango en todas las pantallas.
- El reset global de foco usa outline de ancho cero; verificar estilos específicos.
- `wc_get_mygm_segment_rivalries` y `wc_mygm_result_feud_actions` son ejecutables por `PUBLIC`. No exponen datos (son invoker y `anon` no lee tablas), pero revocarlo sería una mejora de higiene que requiere script y aprobación.
- `wc_profiles` existe con política propia, pero está vacía y nada la usa. Decidir si se mantiene, se rellena al registrarse o se retira.
- My Universe ya tiene tablas (`wc_universe_settings`, `wc_stories`, `wc_story_members`, `wc_story_chapters`), vacías y sin flujo. Tenerlas en cuenta al definir el modo, sin darlas por diseño aprobado.
- El README raíz aún conserva el texto de plantilla Vite. Los documentos nuevos y `CLAUDE.md` son la entrada funcional actual.

## Qué falta para conocer el proyecto sin depender de otros chats

La documentación cubre lo accesible localmente y las decisiones expresadas. Para completar el contexto de infraestructura/producto hacen falta evidencias vigentes de BD y despliegue, reglas exactas de catálogos/dificultades, criterios de aceptación de lanzamiento y especificación de Universe.

No afirmar que una IA conoce el proyecto «al 100%» por leer estos archivos. Debe saber qué está confirmado, dónde está implementado y qué necesita verificar antes de actuar.
