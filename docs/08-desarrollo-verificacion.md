# Desarrollo, pruebas y despliegue

## Preparar el entorno

El workspace de esta revisión es `C:\Users\USUARIO\Documents\Wrestling Companion`, con PowerShell en Windows. El código es un proyecto npm ESM (`type: module`). Revisar `package.json` y el lockfile antes de cambiar versiones.

El repositorio no declara aquí una versión de Node mediante `engines`. Para las pruebas actuales que importan `.ts` directamente, usar una versión compatible con esa ejecución; la documentación de integración local especifica Windows x64 y Node 24. La versión observada en la revisión se registra en [Estado](10-estado-pendientes.md).

```powershell
npm ci
```

Configurar localmente estas variables Vite mediante el mecanismo de entorno del proyecto:

```text
VITE_SUPABASE_URL=<URL del proyecto>
VITE_SUPABASE_PUBLISHABLE_KEY=<clave publicable del cliente>
```

El cliente falla explícitamente si faltan. Las variables `VITE_` se incorporan al frontend: nunca colocar claves de servidor/service role o secretos privados en ellas. `.env` y `.env.*` están ignorados, con excepción prevista para `.env.example`; no asumir que ese ejemplo ya existe.

## Comandos del proyecto

```powershell
npm run dev
npm run build
npm run preview
npm run lint
```

- `dev`: servidor Vite.
- `build`: `tsc -b` y build de Vite/PWA.
- `preview`: vista local del build, no un servidor de producción completo.
- `lint`: ESLint sobre `.`. Distinguirlo de una revisión acotada a `src`.

No hay un script `npm test` en el manifiesto actual. `dist/` es salida ignorada y no debe editarse para arreglar el código fuente.

## Pruebas locales específicas

```powershell
node --test tests/wrestlerReignsValidation.test.mjs tests/resources.test.mjs tests/showIncome.test.mjs
```

| Suite | Alcance |
| --- | --- |
| `wrestlerReignsValidation` | Validador del historial, IDs repetidos, holders, duración y MITB. |
| `resources` | Contratos de ejemplo, precisión, cantidades, rangos, paginación y metadatos de ajuste. |
| `showIncome` | Cálculos, payload v3, flags, migración de borradores y comportamiento acotado de componentes/servicio. |

Estas pruebas no abren un navegador ni prueban contra el proyecto Supabase real. Algunas transpilan módulos y sustituyen dependencias: un resultado verde no verifica RLS ni un show completo en producción.

## Integración PostgreSQL aislada

La documentación de recursos indica este entorno opcional:

```powershell
npm install --prefix supabase/tests/runtime --no-save --package-lock=false --ignore-scripts embedded-postgres@18.6.0-beta.19 pg@8.16.3
node supabase/tests/resources.test.mjs
node supabase/tests/show-income.test.mjs
node supabase/tests/show-history.test.mjs
node supabase/tests/record-book-show-main-event.test.mjs
node supabase/tests/resource-history-wrestler.test.mjs
```

Leer las suites antes de ejecutarlas: lanzan binarios PostgreSQL locales, crean clusters temporales por UUID y usan `127.0.0.1` en puertos elegidos por el sistema. No apuntarlas a producción ni a un directorio de datos compartido.

La suite de recursos usa una reconstrucción mínima del esquema y políticas RLS de fixture. La de ingresos incluye cuerpos heredados de fixture y parches reales; no equivale a validar las definiciones actuales de todo el servicio remoto. La dependencia nativa es específica de Windows x64.

## Comprobación manual por flujo

Usar una cuenta/carrera de prueba. No cerrar shows, liberar luchadores o borrar datos de una partida real para validar comportamiento.

| Flujo | Comprobaciones relevantes |
| --- | --- |
| Auth | Restauración, error de red, login/logout, redirects y acceso a rutas protegidas. |
| Creación | Catálogos, validación, pasos anteriores, doble clic, fallo de resolución después de crear, UUID/slug. |
| Booking | Límites según servidor, participantes únicos, disponibilidad, títulos, interferencia, reordenar y reabrir confirmación. |
| Resultados | Ratings, acciones en orden, borrador tras recarga, migración vieja, snapshot desactualizado, reintento tras timeout. |
| Contabilidad | Caso 118750, ingreso cero, saldo insuficiente, límites bigint, flags desactivados y promos sin doble suma. |
| Consulta | Coherencia entre show, perfil, título, noticia y récords; historial tag/MITB. |
| Recursos | Sin movimientos, semanas faltantes, inicio a mitad de temporada, comparaciones, ajustes bloqueados y paginación tras cambios. |
| Temporada | Retención, draft, balances, títulos vacantes, rivalidades terminadas y conservación del historial. |
| Seguridad | Cuenta A sin acceso a carrera de B; llamada anónima; IDs de otra carrera; políticas efectivas. |
| PWA | Instalación, enlaces profundos, actualización del service worker, conexión interrumpida y límites reales de offline. |
| UX/UI | Móvil/escritorio, teclado, foco de modales, carga/error/vacío y contenido largo. |

Registrar cada resultado con fecha, entorno, escenario y limitaciones. La revisión exploratoria de la web de noviembre no reemplaza esta matriz.

## Orden de despliegue

1. Revisar `git status`, diff y alcance: el checkout puede contener cambios de otras conversaciones.
2. Identificar si cambian contratos de BD y verificar los scripts aplicados en el entorno destino.
3. Hacer comprobaciones locales adecuadas al cambio.
4. Aplicar las dependencias SQL compatibles antes del frontend que las requiere, con autorización y procedimiento del entorno.
5. Desplegar mediante el flujo real de GitHub/Vercel y comprobar la URL resultante.
6. Verificar acceso, enlaces profundos, operaciones afectadas y actualización de la PWA.

Este documento no demuestra qué rama despliega Vercel ni ejecuta un despliegue. Antes de un cambio remoto comprobar la configuración concreta. La rama de trabajo, protección de ramas, backups y estrategia de reversión no están definidos por la documentación disponible.

## Resolver errores sin confundir causas

- RPC ausente o firma no reconocida: revisar instalación SQL y schema cache, no ocultar el error con un array vacío.
- Permission denied/RLS: revisar propietario/grants/policies; no usar service role en el navegador ni debilitar seguridad para hacerlo pasar.
- Snapshot económico rechazado: recargar booking y revisar, preservando resultados; no reenviar automáticamente con nuevos totales.
- Error local de permisos de archivo: distinguir sandbox/sistema de un error de TypeScript o de negocio. Registrar el resultado del reintento si se realiza.
- Lint fallido: identificar la regla. Un error de estilo/ciclo de React no significa por sí solo que cada función afectada esté rota.
