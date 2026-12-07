# Reglas de negocio y vocabulario

Las reglas de este documento proceden del código y contratos locales; **no son una verificación independiente del reglamento oficial de WWE 2K26**. Para cambiar una regla por diferencias con el juego, confirmar primero el comportamiento deseado con el propietario.

## Glosario

| Término | Significado en el proyecto |
| --- | --- |
| Career / game | Partida registrada; las tablas/RPC usan normalmente `game_id` aunque la UI diga career. |
| Catalog wrestler/title | Plantilla o entrada del catálogo compartido. |
| Game wrestler/title | Entidad perteneciente a una carrera concreta. Su ID no debe intercambiarse con el de catálogo. |
| Membership | Un período de pertenencia al roster; permite conservar distintas etapas contractuales del mismo luchador. |
| Tick | Semana absoluta de la carrera. |
| Event / show | Show de una semana, con estado de booking y segmentos. |
| Segment | Combate (`match`) o promo (`promo`) dentro de un show. |
| Side | Equipo/lado de participantes de combate o rivalidad. |
| Role de promo | `initiator` o `target`; distinto del rol face/heel del luchador. |
| Feud / rivalry | Rivalidad; la interfaz usa rivalry y muchos contratos usan feud. |
| Reign | Reinado específico de un título; repetir título no implica repetir reinado. |
| Ledger / movement | Registro firmado que cambia presupuesto o fans. |
| Settlement | Movimiento de conciliación del cierre del show con los totales reportados. |
| Snapshot | Valores capturados para revisar y comprobar una operación; no un permiso para ignorar cambios posteriores. |

## Calendario

```text
season = floor((tick - 1) / 50) + 1
week   = ((tick - 1) % 50) + 1
tick   = (season - 1) * 50 + week
```

Ejemplos: tick 1 = temporada 1/semana 1; tick 50 = temporada 1/semana 50; tick 51 = temporada 2/semana 1. Empezar en semana 48 no convierte esa semana en semana 1 de las gráficas.

La creación valida semana inicial 1–50. Los datos de transición y de recursos usan tick absoluto. La duración de un reinado es `max(0, (lost_tick ?? current_tick) - won_tick)`, sin sumar una semana. La duración inclusiva de un contrato usa otra regla; no reutilizarla para reinados.

## Cartelera

`getBookingCardIssues` valida únicamente un show `draft`. Usa límites recibidos del servidor:

- Mínimo/máximo de combates y máximo de promos.
- Apertura/cierre con combate cuando el límite correspondiente lo exige.
- Promos separadas por combates.
- Espacios de promo: `max(0, matchCount - (must_end_with_match ? 1 : 0))`.

Si faltan espacios, propone añadir combates cuando el máximo lo permite o quitar promos. Algunas advertencias se omiten mientras otras explican la causa principal para no duplicar instrucciones.

El presupuesto inicial debe cubrir la cartelera antes de cobrar ingresos del show. La validación del cliente ayuda al usuario; la RPC sigue siendo responsable de verificar el estado real.

Los tipos de show son `weekly`, `go_home` y `ple`. No deducir sus límites por dificultad de ejemplos visuales: no están hardcodeados en esta regla, vienen del backend.

Según las funciones remotas exportadas el 4 de diciembre de 2026, `go_home` no se guarda: `wc_open_mygm_booking`, `wc_get_mygm_show_detail` y `wc_get_mygm_show_history` lo derivan cuando `tick mod 5 = 4`. La columna `wc_events.kind` solo admite `weekly`, `ple` y `special`. No intentar guardar `go_home` en esa columna.

Catálogos remotos en esa fecha: dificultades `easy`, `normal`, `hard`, `extreme` e `inmortal` (el ID se escribe así y su nombre visible es `Immortal`; no corregir el ID sin migrar referencias); un único ruleset `wwe2k26-mygm-v1`; costes de estipulaciones, promos e interferencia por ruleset y dificultad.

## Formatos, participantes y títulos

Los formatos contienen `team_sizes`; la cantidad total de slots es su suma. La UI no debe asumir siempre dos participantes o dos equipos.

Una selección titular requiere participantes completos, únicos y presentes en las opciones. `getEligibleMatchTitles` comprueba:

1. Dos o más lados en el formato.
2. Cada lado con tamaño 1 para singles o 2 para tag team.
3. Género compatible para un título masculino/femenino.
4. Si el título está vacante, no debe tener holders.
5. Si está ocupado, debe tener exactamente el número esperado de holders, todos seleccionados y en el mismo lado.

La sugerencia automática de título solo ocurre cuando hay exactamente un título elegible no vacante. No elegir uno arbitrario si hay varios.

Un atacante de interferencia debe estar disponible, tener `can_interfere` y no formar parte de los participantes del combate. Las sugerencias usan oposiciones de rivalidades y solo se autocompletan si la combinación es inequívoca.

Las sugerencias de participantes por rivalidad respetan slots existentes, disponibilidad, equipos y filtro de género; no mueven silenciosamente a alguien ya colocado en otro equipo. El filtro de género es una ayuda de selección; la elegibilidad titular tiene su propia validación.

## Promos y habilidades

Tipos presentes: `ad_break`, `call_out`, `charity`, `class_change`, `invasion`, `self_promo`, `tag_call_out`, `training`, `turn`.

| Tipo/regla | Comportamiento local |
| --- | --- |
| Call Out | 1 initiator y 1 target. |
| Tag Call Out | 2 initiators y 2 targets. |
| Otros tipos | Un slot initiator según `promoRules.ts`. |
| Turn | Vista previa de intercambio face ↔ heel. |
| Class Change | Exige nivel de ring ≥15 y dos clases no vacías y diferentes; intercambia primaria/secundaria. |
| Ad Break | Efecto monetario reportado si finanzas están habilitadas. |
| Charity/Invasion | Efecto de fans reportado si Fans está habilitado. |

`wrestlerRules.ts` solo expone secundaria como clase disponible desde nivel 15, si es distinta de primaria. Los permisos `can_initiate`/`can_swap_classes` del backend también cuentan; no derivar toda disponibilidad únicamente del nivel.

Los ratings de combate se consultan en `wc_match_ratings`; las promos admiten `excellent`, `good`, `okay`, `weak`, `embarrassing`. No convertir una nota de promo en estrellas sin un contrato que lo defina.

Los efectos de promos son información ya incluida en los ingresos/cambios globales reportados; no agregarlos una segunda vez al balance. Ver [contrato económico](06-recursos-y-resultados.md).

## Rivalidades durante resultados

- Los combates y las promos Call Out/Tag Call Out soportan resultados de rivalidad.
- Candidatos: oposición 1v1 o 2v2 y, en combates con interferencia, atacante frente a objetivo.
- Cambiar de orden los lados representa la misma rivalidad; no crea una rivalidad distinta.
- Acciones: `none`, `create`, `increase`, `resolve`.
- Crear empieza a nivel 1; aumentar está limitado a 4.
- Cada acción tiene un UUID único. `none` no se mezcla con otras acciones y no se permiten dos acciones para la misma rivalidad en un segmento.
- El contexto avanza en orden de segmentos. Crear puede producir una referencia temporal `draft:<segmentId>:<actionId>` que una acción posterior utiliza; no reemplazarla prematuramente por un UUID de BD.
- Resolver permite lado ganador 1, 2 o null según contrato.

Los tipos de lectura incluyen `stable`, pero los candidatos y acciones de creación de booking cubren singles/tag team. La existencia de un valor en un tipo o filtro no demuestra un flujo de edición completo para ese valor.

## Rivalidades manuales

El script de guardado valida miembros únicos, equipos compatibles, niveles 1–4, participantes de la carrera y fechas no futuras. Evita duplicados activos aunque se inviertan lados. Un inicio no puede ser posterior a su primera aparición registrada o a su fin.

La creación/edición usa request UUID para reintentos; reutilizarlo con otro payload es un conflicto. Finalizar preserva el historial; eliminar es otra acción y tiene consecuencias distintas.

## Reinados, defensas y MITB

- Identificar por `reign_id`, no solo por `title_id`: puede haber varios reinados del mismo título, incluso en la misma semana.
- Los holders pertenecen a un reinado específico; los compañeros de tag pueden variar entre reinados.
- Mantener títulos retirados en el historial.
- Defensas cuentan resultados de shows completados según el contrato del RPC.
- MITB se identifica con `category = 'mitb'`: es posesión de maletín, se muestra por separado y no acumula defensas de campeonato.
- `p_history_limit` del perfil limita combates recientes, no los reinados devueltos.

## Enteros y precisión

Importes y totales de recursos viajan como strings decimales. Usar `BigInt` en cálculos exactos. El límite de saldo nuevo es 0 a `9223372036854775807`; cantidades firmadas pueden tener límites diferentes según operación.

No afirmar que todo el proyecto ya sigue esta política de forma uniforme: el formulario inicial todavía valida importes con `Number.isSafeInteger(Number(value))`. Para ampliar ese rango hay que coordinar formulario, tipos, RPC y pruebas.

Los números limitados de página, tick y slots pueden ser `number`. Las gráficas convierten proporciones normalizadas a coordenadas flotantes, no los totales originales a números imprecisos.
