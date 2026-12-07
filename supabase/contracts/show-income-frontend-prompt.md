Corrige el cálculo financiero de los resultados de booking en este proyecto. Todos los textos de la UI deben permanecer en inglés. Trabaja únicamente en frontend; el SQL se instala por separado desde `supabase/sql/mygm_show_income.sql`.

Regla nueva:
`finalMoney = openingBudget - cardCost + moneyIncome`

Caso obligatorio: `150000 - 81250 + 50000 = 118750`.

El backend continúa usando `wc_close_mygm_show(p_game_id, p_event_id, p_results)` y admite payload version 3 para esta regla. Las versiones 1/2 mantienen su significado anterior para compatibilidad. El SQL debe instalarse antes de desplegar el frontend nuevo.

1. Cambiar el campo de dinero de `Net money gained or lost` a `Show income`. El usuario introduce ingresos totales antes de gastos, incluyendo Ad Break u otros ingresos de promos ya reportados. Solo enteros no negativos; cero es válido. Los efectos individuales de promos no se vuelven a sumar. El costo total de segmentos ya incluye sus costos y no debe descontarse más de una vez.

2. Mostrar el desglose en el editor y en la revisión final, con textos como `Opening budget`, `Card cost`, `Show income`, `Net change` y `Final budget`. Net change es income menos card cost. Sustituir textos que dicen que los costos no se descontarán o que el importe introducido ya incluye los gastos. El botón de ingreso cero debe decir `No income (0)` y no `No change`, porque la card sigue teniendo un costo.

3. Aplicar el mismo cálculo a todas las vistas previas, validaciones y al servicio que construye el payload. Usar BigInt y strings decimales, sin Number/parseInt para importes. Saldo inicial, costo, ingresos y saldo final deben estar en rango no negativo de bigint. La card debe poder pagarse con el presupuesto inicial, antes de cobrar los ingresos; ingresos futuros no pueden financiar una card que exceda el saldo disponible.

4. Enviar este contrato exacto para shows nuevos:

```json
{
  "version": 3,
  "eventId": "<event UUID>",
  "matches": {},
  "promos": {},
  "feuds": {},
  "show": {
    "moneyIncome": "50000",
    "expectedMoney": "150000",
    "expectedCardCost": "81250",
    "finalMoney": "118750",
    "fansChange": "1500",
    "finalFans": "<current fans plus fansChange>"
  }
}
```

Conservar el contenido real de matches/promos/feuds y las mismas reglas de acciones de rivalidades que en version 2. `expectedMoney` viene de `booking.budget_available`, `expectedCardCost` de `booking.total_cost`. Los cuatro campos financieros son strings, no números JSON. NO enviar `show.moneyChange` en version 3. Los campos `effects.moneyChange` de promos siguen siendo válidos: no renombrarlos ni confundirlos con el antiguo campo del show.

5. Fans conserva el comportamiento actual: cambio firmado y saldo final, sin restar el costo monetario. Si finances_enabled=false, ocultar los campos financieros y enviar `moneyIncome`, `expectedMoney`, `expectedCardCost` y `finalMoney` como strings vacíos; no bloquear el cierre por esos campos. Respetar también fans_enabled con el comportamiento existente.

6. Revisar tipos, borradores persistidos y localStorage. Un moneyChange de un borrador anterior representaba un cambio NETO; no reinterpretarlo silenciosamente como ingreso bruto. Invalidar únicamente ese dato antiguo y pedir que se introduzca Show income, preservando matches, promos, feuds y fans. Versionar o migrar de forma explícita el borrador; exigir reintroducir ingresos antes de cerrar.

7. Supabase valida el costo real de los segmentos y comprueba los snapshots de presupuesto y costo. Si cambian mientras los resultados están abiertos, rechaza el cierre con un error en inglés. Mostrarlo, ofrecer recargar booking para revisar el cálculo y preservar el borrador. No actualizar el snapshot silenciosamente ni reintentar el cierre automáticamente con valores nuevos. En caso de timeout se puede reintentar el mismo payload; el backend reconoce los cierres idénticos y no los cobra de nuevo.

8. No modificar ni recalcular shows completados, movimientos históricos o correcciones del saldo anterior. Esas correcciones se manejarán como ajustes explícitos.

Archivos a revisar:
- src/features/mygm/rules/booking/showResultsRules.ts
- src/features/mygm/components/booking/ShowResultsEditor.tsx
- src/features/mygm/components/booking/BookingResultsReview.tsx
- src/features/mygm/screens/booking/BookingResultsScreen.tsx
- src/features/mygm/services/booking/bookingResultsService.ts
- src/features/mygm/types/booking/bookingResults.types.ts
- src/features/mygm/hooks/booking/useBookingResultsDraft.ts

Conservar el estilo de los componentes actuales. Verificar el caso 118750, ingreso cero, ingreso igual al costo, costo cero, presupuesto insuficiente, límites bigint, finanzas desactivadas, fans sin cambios de semántica y borradores antiguos. Ejecutar compilación y las comprobaciones relevantes.
