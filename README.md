# Wrestling Book

PWA companion para organizar y enriquecer partidas de **WWE 2K26** en **MyGM** y **My Universe**. El jugador registra manualmente los datos; la aplicación conecta shows, roster, contratos, campeonatos, rivalidades, récords y recursos. No tiene integración ni sincronización con el videojuego.

La carpeta y el repositorio conservan el nombre Wrestling Companion. El nombre visible del producto es Wrestling Book.

Web publicada: <https://wrestlingbook.vercel.app/>. El checkout local puede incluir cambios aún no publicados.

## Documentación

- [CLAUDE.md](CLAUDE.md): contexto de producto y punto de entrada para colaboradores/IA.
- [Índice de documentación](docs/README.md): arquitectura, flujos, reglas, BD, UX/UI y operación.
- [Estado y verificaciones](docs/10-estado-pendientes.md): implementación local, comprobaciones y límites de conocimiento remoto.
- [Referencia de integraciones](docs/09-referencia-integraciones.md): RPC y tablas consultadas por el cliente.

MyGM es el modo más desarrollado; Universe aparece como próximo. Presupuesto y Fans ya tienen implementación local. La presencia de código o SQL no certifica su despliegue ni validación en producción.

## Stack

React, TypeScript, Vite, React Router, SCSS, Lucide, Supabase y `vite-plugin-pwa`. Consultar `package.json`/lockfile para versiones.

## Desarrollo local

```powershell
npm ci
npm run dev
```

Configurar `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` en el entorno local. No incluir credenciales privadas ni service role en variables del frontend. Ver [guía de desarrollo](docs/08-desarrollo-verificacion.md) antes de preparar una BD o ejecutar integración SQL.

```powershell
npm run build
npm run lint
node --test tests/wrestlerReignsValidation.test.mjs tests/resources.test.mjs tests/showIncome.test.mjs
```

No hay un script genérico `npm test`. Las suites PostgreSQL aisladas tienen dependencias y condiciones propias en [MYGM_RESOURCES.md](supabase/sql/MYGM_RESOURCES.md).

## Mantener el contexto

Actualizar la documentación del área cuando cambien contratos, reglas o decisiones. El inventario del cliente se regenera sin llamadas de red:

```powershell
node docs/generate-reference.mjs
```

Antes de modificar código o instalar SQL, revisar el trabajo pendiente en Git y distinguir el estado local del remoto. Los scripts de `supabase/sql/` amplían una BD existente; no constituyen por sí solos una instalación completa de todo el backend.
