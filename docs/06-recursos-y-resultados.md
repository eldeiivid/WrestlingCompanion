# Presupuesto, Fans y contrato de resultados

## Fuentes de verdad

El usuario registra los datos de su partida. Los servicios/RPC validan y persisten el cierre; los balances de consulta se construyen a partir del baseline de la carrera y los movimientos firmados existentes.

Documentos técnicos principales:

- [Contrato frontend de Show income](../supabase/contracts/show-income-frontend-prompt.md).
- [Recursos: semántica, instalación y verificación](../supabase/sql/MYGM_RESOURCES.md).
- [Tipos compartidos de recursos](../supabase/contracts/mygm-resources.types.ts).
- [Ejemplos de respuestas](../supabase/contracts/mygm-resources.examples.json).

## Cálculo de cierre v3

```text
finalMoney = openingBudget - cardCost + moneyIncome
netChange  = moneyIncome - cardCost
finalFans  = currentFans + fansChange
```

Ejemplo obligatorio: `150000 - 81250 + 50000 = 118750`. Con ingreso cero el presupuesto sí baja por el costo: `150000 - 81250 + 0 = 68750`.

- `moneyIncome` representa ingreso bruto del show, antes de costos, incluidos ingresos de promos ya reportados.
- `cardCost` ya incluye costos de segmentos/interferencia según booking.
- No volver a sumar efectos de promos ni volver a descontar la cartelera.
- El presupuesto previo debe cubrir el costo; los ingresos futuros no financian una cartelera que ya excede el presupuesto.
- El cambio de fans es firmado y no tiene descuento por costos monetarios.
- Importes enteros no negativos y saldos finales deben estar en rango bigint admitido. Usar strings y `BigInt`.

El constructor del cliente es `buildShowResultsPayload` en `rules/booking/showResultsRules.ts`. La RPC sigue siendo `wc_close_mygm_show(p_game_id, p_event_id, p_results)`.

```json
{
  "version": 3,
  "eventId": "<event UUID>",
  "matches": { "<segment UUID>": { "winningSide": 1, "ratingStars": 4 } },
  "promos": {},
  "feuds": {},
  "show": {
    "moneyIncome": "50000",
    "expectedMoney": "150000",
    "expectedCardCost": "81250",
    "finalMoney": "118750",
    "fansChange": "1500",
    "finalFans": "3500"
  }
}
```

El ejemplo ilustra la forma del payload, no un show completo listo para enviar: deben incluirse los segmentos/acciones realmente requeridos y sus UUID válidos. `expectedMoney` proviene de `booking.budget_available`; `expectedCardCost` de `booking.total_cost`.

Si finanzas está deshabilitado, los cuatro campos financieros se envían como strings vacíos y no deben bloquear por su contenido. Fans deshabilitado también envía sus campos vacíos. `show.moneyChange` no forma parte del payload v3; `effects.moneyChange` de promos conserva su significado y nombre.

## Concurrencia y fallos

El backend v3 comprueba presupuesto y costo reales frente a los snapshots enviados. Si cambiaron, se rechaza el cierre. El cliente debe mostrar el error y permitir recargar booking/revisar totales conservando el borrador; no adoptar valores nuevos y reintentar silenciosamente.

`useCloseBookingShow` bloquea envíos simultáneos y clona la entrada. La respuesta debe corresponder al mismo evento. Reintentos idénticos de cierre están contemplados por el contrato backend; no extrapolar eso a payloads modificados.

Un error de red no prueba que el servidor no haya realizado el commit. Revisar estado y conservar la identidad/payload del intento antes de intentar una operación distinta.

## Borradores locales de resultados

La clave sigue siendo:

```text
wc:mygm:results:v1:<careerId>:<eventId>
```

El sufijo `v1` de la clave **no es la versión actual del contenido**: el JSON guardado usa `version: 3` y el restaurador admite 1, 2 y 3.

- Cada resultado está asociado a una firma de configuración del segmento: participantes, formato/estipulación, título e interferencia, o tipo/roles en promos.
- Si cambia la configuración, no se restaura ese resultado como si siguiera siendo válido.
- Los borradores v1 migran acciones simples de rivalidad a arrays con IDs; se remapean referencias temporales dependientes.
- Un `moneyChange` antiguo significaba cambio neto: no se interpreta como ingreso bruto. Se exige reintroducir `Show income` y se conservan resultados compatibles, rivalidades, promos y fans.
- El indicador `incomeNeedsReentry` persiste para evitar que guardar una versión nueva valide silenciosamente un ingreso faltante.
- Fallos de storage se muestran; no implican que el borrador se haya sincronizado a Supabase.
- Se limpia al cerrar con éxito o al eliminar la carrera mediante su prefijo.

El borrador pertenece al dispositivo/navegador. No existe aquí un contrato de sincronización del borrador entre dispositivos. Tampoco se certifica con estas pruebas el comportamiento de dos pestañas editando el mismo borrador a la vez.

## Totales y evolución semanal

```text
currentTotal = initialTotal + suma de movimientos firmados
opening(t)   = initialTotal + suma de movimientos anteriores a t
increases(t) = suma de importes positivos en t
decreases(t) = magnitud positiva de la suma de importes negativos en t
net(t)       = increases(t) - decreases(t)
closing(t)   = opening(t) + net(t)
```

No recalcular el ledger sumando además costos/ingresos tomados de `results_payload`: esos efectos ya deben estar representados en movimientos. Contratos y aperturas de temporada también pueden generar movimientos sin un show asociado.

El parche SQL v3 registra el costo de la cartelera como movimiento negativo y los ingresos como positivo cuando son mayores que cero, ambos con categoría `show_settlement`. Los cierres antiguos conservan su semántica: no reinterpretar sus movimientos como si todos se hubieran generado con v3.

Semanas sin movimientos mantienen el cierre anterior. El baseline no inventa una semana completada. La semana actual siempre se representa como `in_progress` y su resumen es provisional.

La comparación completada usa los cierres de `current_tick-2` y `current_tick-1`, si existen después del inicio de carrera; excluye la semana activa. Porcentaje `100 * diferencia / total previo`, con denominador cero representado por null. Comparar cierres, no cambios netos semanales.

El overview conserva totales generales aunque se cambie el rango del gráfico. El backend admite rangos inclusivos de 1–500 ticks dentro de inicio/semana actual; por defecto devuelve hasta 50 semanas. El cliente actual obtiene el overview sin rango explícito y filtra visualmente las semanas cargadas: no asumir que ya ofrece todo el histórico multitemporada.

## Historial y orígenes

El backend pagina por `tick DESC, id DESC`; ID desempata, no demuestra orden de inserción en una misma semana. No inventar timestamps históricos ausentes. La UI pide 20 movimientos por página; el contrato general admite tamaños de 1–100 y páginas de 1–10000.

Orígenes: `contract_signing`, `contract_extension`, `show_settlement`, `season_opening`, `manual`, `other`. Solo identificar un origen si existe evidencia; la ausencia de `event_id` no convierte un movimiento en ajuste manual. Algunos orígenes antiguos se clasifican con categoría/descripción y esa clasificación no es una prueba infalible de procedencia.

Después de una mutación refrescar overview, historial y encabezado; la paginación por offset puede desplazarse cuando se insertan filas.

## Ajustes manuales

`wc_adjust_mygm_resource` recibe carrera, recurso `money`/`fans`, importe firmado canónico, motivo y request UUID. El tick lo elige el servidor bajo bloqueo; no hay parámetro para retroceder la fecha.

- Importe distinto de cero; sin fracciones, exponentes o signo `+`.
- El backend exige representación canónica; la UI normaliza ceros iniciales antes de enviar.
- Motivo recortado de 1–500 caracteres.
- Saldo final no negativo y dentro del rango admitido.
- Recurso habilitado, propietario correcto y temporada lista.
- Primera versión bloquea ajustes si existe **cualquier show draft o confirmed**. Esto cubre formularios de resultados abiertos sin necesidad de detectarlos desde la BD.

El UUID del request está acotado a la carrera y compartido entre dinero/fans. Mismo request y payload retorna la respuesta original; otro importe/recurso/motivo con ese ID se rechaza. La respuesta de un retry es un snapshot histórico, no necesariamente el saldo actual.

El modal conserva su request por firma mientras permanece montado. No afirmar que sobrevive al cierre del modal o reinicio del navegador: esa persistencia no está implementada en su `useRef`.

Movimientos y requests son append-only según el script. Corregir implica otra entrada de signo compensatorio con nuevo request y explicación. Los bloqueos, triggers y compatibilidad con productores reales deben verificarse en Supabase antes de dar el flujo por validado en producción.
