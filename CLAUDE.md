# Wrestling Book — Contexto del proyecto

Última revisión de este contexto: 4 de diciembre de 2026.

Este documento reúne la visión acordada con el propietario y una descripción del código local en esa fecha. Sirve como punto de entrada para Claude y otros colaboradores. El estado de implementación puede cambiar: consultar el código y los contratos actuales antes de iniciar una tarea.

## Documentación detallada y orden de lectura

Empezar por este archivo, seguir con [docs/00-traspaso.md](docs/00-traspaso.md) (qué se ha hecho, decisiones y próximos pasos al 22 de diciembre de 2026) y continuar en [docs/README.md](docs/README.md). El detalle está organizado por responsabilidad:

1. [Producto, visión y decisiones](docs/01-producto.md).
2. [Arquitectura y navegación](docs/02-arquitectura.md).
3. [Flujos completos de MyGM](docs/03-flujos-mygm.md).
4. [Reglas de negocio y glosario](docs/04-reglas-negocio.md).
5. [Base de datos, seguridad y contratos](docs/05-base-datos.md).
6. [Presupuesto, Fans y resultados v3](docs/06-recursos-y-resultados.md).
7. [UX/UI e identidad visual](docs/07-ux-ui.md).
8. [Entorno, pruebas y despliegue](docs/08-desarrollo-verificacion.md).
9. [Inventario de RPC, parámetros y tablas consultadas](docs/09-referencia-integraciones.md).
10. [Estado verificado, limitaciones y pendientes](docs/10-estado-pendientes.md).
11. [My Universe: alcance y decisiones de producto](docs/11-my-universe.md).

Antes de trabajar en un área, leer su documento y los archivos fuente enlazados. Los acuerdos de producto, el código local, las pruebas ejecutadas y el despliegue remoto son evidencias diferentes. No asumir que el repositorio incluye el esquema completo de producción o que una propuesta constituye un requisito aprobado.

El inventario de integraciones se regenera con `node docs/generate-reference.mjs`. No hace llamadas de red ni modifica datos de la aplicación.

## Qué estamos construyendo

**Wrestling Book** es una PWA que ayuda a los jugadores de **WWE 2K26** a organizar, registrar y enriquecer su experiencia en los modos **MyGM** y **My Universe**.

El repositorio y la carpeta local conservan el nombre **Wrestling Companion**; el nombre visible del producto es **Wrestling Book**. La web publicada es <https://wrestlingbook.vercel.app/>.

La idea central es ser el **companion de wrestling**: el lugar donde el jugador conserva la historia de sus partidas, prepara sus shows y consulta cómo evolucionan sus luchadores, rivalidades, campeonatos y recursos.

### Relación con el videojuego

- La partida se juega en WWE 2K26. La PWA acompaña esa experiencia.
- No existe conexión real, integración ni sincronización automática con el videojuego.
- El usuario introduce manualmente los datos de su partida: selección de roster, combates, resultados, calificaciones, contratos e importes, según el flujo correspondiente.
- La aplicación organiza esos registros y puede derivar estadísticas, noticias, reinados, defensas y balances a partir de ellos.
- La captura manual no significa que cada estadística derivada deba introducirse otra vez: aprovechar los datos ya registrados para evitar trabajo repetido.
- No asumir acceso a una API de WWE 2K26, lectura de partidas guardadas ni resultados importados automáticamente.
- No diseñar el producto como un videojuego autónomo que sustituya las decisiones o los resultados de la partida real.

## Visión y objetivo

Queremos que el jugador pueda seguir su carrera con más claridad y conservar las historias que construye: quién fue campeón, cómo se desarrolló una rivalidad, qué ocurrió en un show y cómo evolucionó su marca.

El valor del producto está en conectar esa información y hacerla fácil de registrar y consultar. Las propuestas deben facilitar el uso del companion mientras el usuario juega, con una experiencia útil en móvil y escritorio.

El foco actual es WWE 2K26 y sus modos MyGM y My Universe. La aspiración de ser un companion de wrestling no implica que ya esté aprobado soportar otros videojuegos, versiones, modos o integraciones; cualquier ampliación debe definirse con el propietario.

## Alcance y estado actual

### MyGM

Es el modo más desarrollado. El propietario considera que su alcance principal está cerca de completarse. El código local contiene estas áreas:

| Área | Cobertura presente en el código |
| --- | --- |
| Acceso y lobby | Registro, inicio de sesión y selección de modo. |
| Carreras | Biblioteca, búsqueda, creación por pasos y selección de carrera. |
| Configuración inicial | Marca, general manager, dificultad, semana inicial, opciones de seguimiento, roster y campeonatos. |
| Dashboard | Resumen de carrera, noticias, último show, rivalidades, campeones, récords y recursos. |
| Roster | Listado, filtros y perfiles con estadísticas, contratos, reinados y combates recientes. |
| Mercado | Catálogo, perfiles y flujos de contratación, extensión y terminación de contratos. |
| Booking | Construcción de cartelera con combates y promos, participantes, estipulaciones, títulos, interferencias, orden y requisitos. |
| Resultados | Captura de resultados, calificaciones, efectos de rivalidades y datos económicos; borradores locales y cierre del show. |
| Historial | Shows completados y detalle de sus segmentos y resultados. |
| Rivalidades | Consulta, detalle, historial y acciones de creación, edición y finalización/eliminación. |
| Campeonatos | Campeones actuales, reinados, defensas y seguimiento de maletines Money in the Bank. |
| Noticias | Feed y carrusel de acontecimientos derivados de la carrera. |
| Record Book | Rankings y récords de campeonatos, combates, shows y WrestleMania. |
| Temporadas | Retención de luchadores, draft, balances iniciales y revisión de transición. |
| Presupuesto y Fans | Pantallas de recursos con totales, comparación de semanas, gráficas, historial paginado y ajustes manuales. |
| Ajustes | Cambio de nombre, consulta de reglas y eliminación de carrera. |

**Presupuesto y Fans ya tienen implementación local.** En conversaciones anteriores se habían identificado como pendientes; no repetir ese diagnóstico sin revisar el estado actual. Sus rutas son `/mygm/:careerRef/budget` y `/mygm/:careerRef/fans`.

La existencia de pantallas, servicios o scripts no certifica que todos los flujos estén probados de extremo a extremo ni que todo el SQL esté instalado en producción. Separar siempre implementación, validación local y despliegue real.

### My Universe

Forma parte del objetivo del producto. En el lobby actual aparece como **Coming soon** y no tiene un flujo equivalente al de MyGM en las rutas de la aplicación. El 18 de diciembre de 2026 se acordaron su alcance y sus fases en [docs/11-my-universe.md](docs/11-my-universe.md): solo la variante de dirigir varios shows, sin presupuesto ni fans, con contenido custom, torneos, historias y stables. No hay implementación, y lo que ese documento marca como pendiente no es un requisito aprobado.

## Cómo trabajamos

El propietario propuso organizar el trabajo en conversaciones por área:

- **Contexto general y producto:** visión, alcance, prioridades y decisiones que afectan a varias áreas.
- **UX/UI:** flujos, navegación, diseño visual, accesibilidad y facilidad de captura manual.
- **Backend:** servicios, contratos de datos, reglas de negocio e integración con Supabase.
- **Base de datos:** tablas, relaciones, funciones SQL/RPC, permisos, RLS y scripts de instalación/verificación.

Los cambios de backend y BD suelen estar relacionados. Antes de modificar un contrato, revisar qué pantallas y servicios lo consumen y coordinar ambas partes mediante documentación en el repositorio.

Este archivo aporta contexto compartido; no presupone acceso al historial completo de otros chats. Documentar las decisiones relevantes y sus límites para que los siguientes colaboradores puedan continuar.

La comunicación con el propietario es en español. La interfaz actual está en inglés; conservar ese idioma en nuevos textos y mensajes de UI salvo que se solicite otra cosa.

## Tecnología y estructura

- **Frontend:** React 19, TypeScript y Vite.
- **Estilos:** SCSS/Sass y tokens compartidos.
- **Navegación:** React Router.
- **Iconos:** Lucide React.
- **Datos y autenticación:** Supabase, con consultas y funciones RPC consumidas desde el cliente.
- **PWA:** `vite-plugin-pwa`, manifiesto y service worker generado con Workbox.
- **Repositorio y publicación:** GitHub y web alojada en Vercel.

```text
src/
  app/                         Aplicación y rutas
  features/
    auth/                      Autenticación
    lobby/                     Selección de modo
    mygm/
      components/              Componentes por funcionalidad
      screens/                 Pantallas
      hooks/                   Estado y carga de datos
      services/                Consultas, RPC y validación de respuestas
      rules/                   Reglas y cálculos del cliente
      types/                   Tipos y contratos
      routes/                  Construcción de rutas
      layouts/                 Estructura compartida de carrera
  lib/                         Cliente Supabase
  styles/                      Estilos base y tokens
supabase/
  sql/                         Scripts SQL y documentación de instalación
  contracts/                   Contratos de integración
  tests/                       Pruebas de integración y fixtures
tests/                         Pruebas específicas del cliente/reglas
```

Consultar `package.json` para las versiones exactas. Comandos disponibles:

```bash
npm run dev
npm run build
npm run lint
```

También existen pruebas `.test.mjs` en `tests/` y `supabase/tests/`. Revisar sus dependencias y requisitos antes de ejecutarlas; no asumir que hay un script genérico `npm test`.

El cliente usa `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`. No incluir valores de credenciales en documentación, commits o respuestas.

## Criterios para continuar el desarrollo

### Producto y UX/UI

- Partir del flujo real del jugador: registrar lo ocurrido en el juego y consultar su carrera.
- Reducir capturas repetidas y explicar con claridad qué dato se solicita, especialmente ingresos, gastos, cambios de fans y totales.
- Mantener la coherencia entre dashboard, perfiles, noticias, historial y récords.
- Conservar la identidad visual existente: superficies oscuras, acentos dorados y estilos de marca cuando corresponda. Reutilizar tokens y componentes antes de introducir otro sistema visual.
- Considerar navegación móvil, teclado, foco en modales, estados de carga/error/vacío y preferencias de movimiento reducido.
- Diferenciar una corrección de un error del usuario, una mejora opcional y una función imprescindible acordada. No convertir sugerencias de revisión en requisitos sin confirmación de alcance.

### Datos y reglas

- Verificar los contratos actuales antes de cambiar nombres de campos, firmas RPC o significados de importes.
- Mantener las comprobaciones de propiedad de carrera y las políticas RLS. La protección de rutas del frontend no sustituye la autorización en la BD.
- Para importes y totales grandes, conservar los strings decimales y `BigInt` usados por los contratos; evitar conversiones que pierdan precisión.
- El calendario actual de MyGM usa temporadas de 50 semanas y un tick absoluto. Reutilizar las conversiones existentes.
- Preservar el historial de la carrera y evitar duplicar movimientos, defensas o cierres por reintentos.
- En los contratos económicos actuales, el presupuesto final se calcula como `openingBudget - cardCost + moneyIncome`. Los ingresos incluyen los ingresos de promos reportados: no volver a sumarlos ni descontar dos veces los costos. Consultar el contrato de show income antes de trabajar en esta área.

### Estado local, Supabase y PWA

- Revisar `git status` antes de editar: puede haber trabajo del propietario o de otras conversaciones aún sin commit. Conservarlo.
- No asumir que el checkout local, GitHub y la web publicada tienen exactamente los mismos cambios.
- No asumir que un archivo `.sql` del repositorio ya se ejecutó en Supabase. Confirmar instalación y validación por separado.
- La documentación de recursos registra pruebas con PostgreSQL local y distingue las comprobaciones pendientes en Supabase; consultar su estado actual antes de afirmar que están verificadas en producción.
- La configuración PWA actual cachea recursos estáticos y no cachea respuestas autenticadas de Supabase. Existen borradores locales de resultados; esto no implica operación completa sin conexión.
- Ejecutar las verificaciones adecuadas al cambio y reportar qué se probó realmente. No trasladar conteos de errores ni resultados de revisiones antiguas como si fueran actuales.

## Archivos recomendados para empezar

- `src/app/App.tsx`: rutas y alcance visible de los modos.
- `src/features/lobby/screens/LobbyScreen.tsx`: presentación del producto y disponibilidad de modos.
- `src/features/mygm/`: implementación principal.
- `src/styles/_tokens.scss`: base visual compartida.
- `src/lib/supabase.ts`: configuración del cliente.
- `vite.config.ts`: manifiesto y comportamiento de la PWA.
- `supabase/sql/README.md`: contratos, scripts y notas de instalación.
- `supabase/sql/MYGM_RESOURCES.md`: presupuesto, fans, movimientos y estado de verificación.
- `supabase/contracts/show-income-frontend-prompt.md`: contrato del cálculo económico y payload de cierre.

## Recordatorio esencial

**Wrestling Book acompaña la partida del usuario y conserva su historia.** Toda propuesta debe contribuir a organizar, registrar o mejorar esa experiencia, manteniendo clara la captura manual y el alcance acordado.
