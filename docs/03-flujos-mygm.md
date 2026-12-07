# Flujos funcionales de MyGM

Este documento describe el código local. Las mutaciones dependen de RPC cuya instalación y comportamiento remoto deben verificarse por separado. Consultar [referencia de integraciones](09-referencia-integraciones.md) para localizar cada consumidor.

## 1. Acceso y selección de modo

`AuthProvider` escucha los cambios de sesión y solicita la sesión inicial. Evita que esa lectura inicial sobrescriba un evento de autenticación más reciente. Si no logra restaurar la sesión, la app ofrece recargar.

`authService` implementa contraseña, registro con metadata `username`, OAuth de Google y cierre de sesión. La disponibilidad real de OAuth, confirmación de correo y redirects depende de la configuración de Supabase; no basta la presencia del método.

El lobby presenta MyGM y Universe. MyGM lleva a la biblioteca o al alta de carrera. Universe sigue anunciado como próximo.

## 2. Biblioteca y creación de carrera

La biblioteca carga las carreras del propietario y permite buscar/ordenar. El detalle usa un slug, mientras que los servicios operan con el UUID resuelto.

`NewCareerScreen` divide el alta en cuatro pasos:

1. **Configuration:** nombre, marca, GM, dificultad, semana inicial y seguimiento opcional de dinero/fans.
2. **Roster:** elegir luchadores del catálogo.
3. **Championships:** seleccionar títulos y campeones iniciales; activar MITB si se desea.
4. **Summary:** revisar y crear.

Las seis selecciones de campeonatos son world, midcard y tag team para hombres y mujeres. Los catálogos se consultan a Supabase; no mantener una copia divergente en la UI.

El formulario genera un UUID `creationId` y lo envía como `p_game_id` a `wc_create_mygm_career` junto con configuración, IDs de luchadores y selecciones de campeonatos. La respuesta del servicio es un string; el hook completa la obtención del slug para navegar. No cambiar ese contrato suponiendo que ya retorna un objeto.

Las selecciones iniciales viven en estado React; no se encontró en este flujo una persistencia equivalente al borrador de resultados. No prometer recuperación del wizard después de cerrar la pestaña.

## 3. Entrar a una carrera

El layout resuelve el enlace, carga el encabezado y consulta el estado de temporada. Una transición pendiente lleva a `season-draft`. El encabezado contiene identidad de la marca, GM, semana/temporada y métricas habilitadas.

El dashboard reúne vistas de consulta: llamada a continuar booking, noticias, último show, rivalidades, campeonatos, recursos, accesos rápidos y récords. Los widgets tienen sus propios hooks/consultas: un resumen cargado no demuestra que todos los detalles también hayan cargado.

## 4. Roster, perfiles y mercado

Roster ofrece búsqueda, filtros, orden y paginación. Un perfil combina identidad, clases, habilidades, membresía, contrato, estadísticas, campeonatos, MITB, rivalidades, combates recientes e historial contractual.

El perfil de carrera usa `wc_get_mygm_wrestler_profile_with_reigns`. El perfil de catálogo del mercado es otro contrato: un luchador de catálogo no tiene necesariamente un UUID de luchador de carrera ni historia en esa partida.

Las acciones contractuales relevantes son:

| Acción | Datos principales | Resultado esperado del cliente |
| --- | --- | --- |
| Fichar | Fuente `career` o `catalog`, duración, costo cuando corresponda, request UUID | UUID de luchador/membresía y ticks de contrato verificables. |
| Extender | Membresía, semanas añadidas, costo, request UUID | Nuevo fin igual a fin anterior más semanas añadidas. |
| Terminar | Membresía y request UUID | Confirmación del abandono de esa membresía. |

La duración de un fichaje se comprueba de forma inclusiva: `contract_end_tick - joined_tick + 1`. Los costos los registra el usuario conforme a su partida. No inventar un precio de mercado automático. Después de cambios, refrescar perfil/roster y encabezado de recursos.

El historial contractual identifica períodos de pertenencia y acciones registradas. No borrar al luchador ni sus resultados históricos para representar una salida de roster.

## 5. Construir y confirmar un show

El booking carga/abre el show actual mediante `wc_open_mygm_booking`. **No tratar esta RPC como una consulta garantizada sin efectos:** su propósito incluye abrir el booking. El tipo de show, límites y disponibilidad vienen del servidor.

En estado `draft`, el usuario añade combates y promos, edita, elimina y mueve segmentos. Un combate contiene formato, estipulación, participantes por lado y, opcionalmente, título e interferencia. Una promo tiene tipo y participantes con rol `initiator`/`target`.

La pantalla calcula requisitos pendientes y compara costo de cartelera con presupuesto si las finanzas están habilitadas. La confirmación muestra revisión antes de llamar a `wc_confirm_mygm_booking`.

Estados observados:

```text
draft --confirmar--> confirmed --cerrar con resultados--> completed
draft <--reabrir--- confirmed
```

No hay en este diagrama una reapertura de un show completado. No confundir reabrir la cartelera confirmada con editar resultados históricos.

## 6. Registrar resultados y cerrar

`BookingResultsScreen` organiza captura de resultados de combates/promos, rivalidades, resumen del show y revisión. Consulta catálogos de ratings y rivalidades activas; las promos de turn/class change necesitan estado actual del luchador.

- El usuario introduce ganadores y calificaciones.
- Decide los efectos de rivalidad compatibles con cada segmento.
- Introduce `Show income` bruto y cambio firmado de fans si esas funciones están habilitadas.
- Revisa el presupuesto final y los efectos antes de cerrar.

`useBookingResultsDraft` guarda el borrador en el navegador. `useCloseBookingShow` evita envíos simultáneos y clona la entrada antes de enviarla. El servicio crea payload v3 y exige que la respuesta identifique el show enviado.

El cierre persiste la partida y sus efectos mediante `wc_close_mygm_show`; después, el cliente refresca la carrera, limpia el borrador tras éxito y navega según el flujo implementado. Un error conserva la posibilidad de revisión/reintento. Ver [Recursos y resultados](06-recursos-y-resultados.md) para snapshots, semántica económica y compatibilidad.

No describir la operación como una simulación de combates: se están registrando resultados introducidos por el jugador.

## 7. Consulta después del show

| Vista | Información conectada |
| --- | --- |
| Historial/detalle | Participantes, ganadores, ratings, títulos, rivalidades y balances registrados. |
| Perfil del luchador | Estadísticas de shows completados, combates y reinados. |
| Campeonatos | Titularidad, duración, historial y defensas. |
| Rivalidades | Nivel, participantes, estado y actividad. |
| Noticias | Cambios de campeón, defensas y comienzo/final de rivalidad. |
| Record Book | Récords históricos derivados; los empates comparten posición según el contrato. |
| Presupuesto/Fans | Totales, movimientos y evolución semanal. |

Las noticias son una presentación de eventos de carrera, no un feed externo de noticias reales de wrestling. Un cambio en las fuentes debe mantener coherencia entre estas vistas.

## 8. Rivalidades manuales

La pantalla de rivalidades permite crear/editar y gestionar el fin/eliminación. Crear o editar usa `wc_save_mygm_rivalry`; `p_feud_id = null` significa creación. Finalizar/eliminar usa `wc_manage_mygm_rivalry`.

Las rivalidades creadas manualmente deben ser utilizables desde booking. Finalizar conserva miembros e historial; eliminar limpia relaciones según el script pero conserva eventos y snapshots de resultados. Verificar permisos y cascadas antes de ejecutar acciones en una BD no inspeccionada.

## 9. Presupuesto y Fans

Ambas rutas reutilizan `ResourceScreen`: resumen total, comparación de semanas completadas, semana en progreso, gráficas e historial paginado. La UI selecciona rangos sobre las semanas cargadas y consulta movimientos para ese rango.

Un ajuste manual es una entrada nueva con cantidad y motivo. No es una edición del movimiento antiguo. El servidor puede bloquearlo por recurso deshabilitado, booking pendiente o transición de temporada. Tras éxito, actualizar resumen, historial y encabezado.

## 10. Cambio de temporada

El gate impide continuar por pantallas normales mientras hay una transición pendiente. `SeasonDraftScreen` incluye:

1. Retener luchadores de las membresías candidatas.
2. Elegir roster del draft mediante claves `career:<uuid>` o `catalog:<uuid>`.
3. Introducir balances iniciales si hay seguimiento de dinero o fans.
4. Revisar el roster final y efectos sobre títulos/rivalidades; confirmar.

Cada guardado vuelve a consultar datos antes del siguiente paso. La revisión identifica títulos que quedarán vacantes y rivalidades que terminarán por ausencia de sus integrantes. La confirmación envía `p_expected_review` para vincular el envío con lo revisado y verifica los conteos/totales de la respuesta.

No fijar una cantidad de retenciones, costo o reglas de draft inventadas en frontend: consultar las opciones y datos del servidor. El código disponible no contiene todas las funciones originales de temporada como una instalación desde cero.

## 11. Ajustes y eliminación

La pantalla permite renombrar, consultar progreso/reglas en modo lectura y eliminar la carrera. El nombre normalizado admite entre 1 y 100 caracteres en el servicio. El progreso y las reglas no son un formulario general editable.

Al eliminar se limpian borradores locales cuyo prefijo corresponde a esa carrera y se vuelve a la biblioteca. La eliminación de BD y sus cascadas dependen de `wc_delete_mygm_career` y del esquema real. No usar una carrera real para validar cascadas.
