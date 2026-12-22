# Documentación de Wrestling Book

Revisada el **4 de diciembre de 2026**, a partir de la conversación de producto y del checkout local, incluidos cambios aún sin commit. Esta revisión no consultó ni modificó la BD remota o el despliegue publicado.

## Por dónde empezar

1. Leer [CLAUDE.md](../CLAUDE.md) para conocer el producto y sus límites, y [Traspaso](00-traspaso.md) para saber qué se ha hecho y qué sigue.
2. Leer [Producto y decisiones](01-producto.md) y [Arquitectura](02-arquitectura.md).
3. Consultar [Flujos MyGM](03-flujos-mygm.md) y [Reglas de negocio](04-reglas-negocio.md) antes de modificar comportamiento.
4. Para datos, leer [BD y contratos](05-base-datos.md), [Recursos y cierre de shows](06-recursos-y-resultados.md) y [Referencia de integraciones](09-referencia-integraciones.md).
5. Para diseño, leer [UX/UI](07-ux-ui.md).
6. Antes de ejecutar o desplegar, leer [Desarrollo y verificación](08-desarrollo-verificacion.md) y [Estado y pendientes](10-estado-pendientes.md).
7. Para My Universe, leer [My Universe: alcance y decisiones](11-my-universe.md).

## Guía por tarea

| Tarea | Documentación y código de entrada |
| --- | --- |
| Entender la visión | `CLAUDE.md`, `01-producto.md` |
| Crear una pantalla | `02-arquitectura.md`, `07-ux-ui.md`, `src/app/App.tsx` |
| Cambiar booking o resultados | `03-flujos-mygm.md`, `04-reglas-negocio.md`, `06-recursos-y-resultados.md` |
| Trabajar en contratos o mercado | `03-flujos-mygm.md`, `05-base-datos.md`, `services/market/` |
| Cambiar presupuesto o fans | `06-recursos-y-resultados.md`, `supabase/sql/MYGM_RESOURCES.md` |
| Modificar una RPC | `05-base-datos.md`, `09-referencia-integraciones.md`, servicio consumidor y script SQL si existe |
| Investigar un fallo | `08-desarrollo-verificacion.md`, `10-estado-pendientes.md` |
| Trabajar en My Universe | `11-my-universe.md` (acuerdos de producto, sin implementación), `01-producto.md` |

Las rutas abreviadas de la tabla corresponden a `src/features/mygm/` cuando no comienzan por `src/` o `supabase/`.

## Cómo interpretar la evidencia

- **Acuerdo de producto:** decisión expresada por el propietario en esta conversación.
- **Implementado localmente:** existe código que expresa el comportamiento; no garantiza que el flujo se haya ejecutado correctamente.
- **Probado localmente:** hay un resultado de prueba identificado con fecha y alcance.
- **Documentado previamente:** procede de documentación técnica existente; no se ha vuelto a verificar necesariamente.
- **Desplegado/verificado en producción:** requiere evidencia del entorno remoto. No deducirlo de archivos locales.
- **Propuesta o incógnita:** no convertirla en un requisito aprobado.

La documentación no puede aportar conocimiento que no está disponible: falta un inventario remoto completo del esquema, políticas, funciones y despliegues. Las lagunas están enumeradas para que otra IA las reconozca en lugar de rellenarlas con suposiciones.

## Mantener estos documentos

- Actualizar el documento del área cuando cambien reglas, payloads, navegación o decisiones.
- Mantener una sola explicación principal de cada regla y enlazarla desde otros documentos.
- Añadir la fecha y la evidencia de las verificaciones; no reemplazar un pendiente remoto por un resultado local.
- Conservar los contratos técnicos originales en `supabase/`; estos documentos los explican y enlazan.
- Revisar `09-referencia-integraciones.md` cuando cambien llamadas `.rpc()` o `.from()`.
- No publicar identificadores de usuarios, sesiones, credenciales, datos privados de partidas ni exports sin revisar su contenido.
- Si documentación y código difieren, investigar cuál representa la intención vigente antes de cambiar datos o comportamiento.
