# Arquitectura y navegación

## Ejecución de la aplicación

La aplicación es una SPA React/TypeScript compilada con Vite. `index.html` carga `src/main.tsx`, que monta:

```text
StrictMode
  BrowserRouter
    AuthProvider
      App
        rutas de auth, lobby y MyGM
```

El cliente `src/lib/supabase.ts` usa `@supabase/supabase-js`. No se encontró una capa de servidor propia equivalente a Express o rutas API de Next.js en la estructura de aplicación revisada. Las operaciones persistentes se hacen mediante Supabase Auth, tablas y RPC.

## Separación de responsabilidades

| Capa en `src/features/mygm/` | Responsabilidad y ejemplos |
| --- | --- |
| `screens/` | Componer una página y coordinar sus estados; `booking/BookingResultsScreen.tsx`. |
| `components/` | Mostrar y editar una parte de la interfaz; editores, cards, widgets y modales. |
| `hooks/` | Ciclo de carga, reintentos, estado de formularios y mutaciones. |
| `services/` | Invocar Supabase, traducir errores y validar las respuestas cuando está implementado. |
| `rules/` | Cálculos y reglas de selección/validación del cliente. No sustituyen las verificaciones del servidor. |
| `types/` | Contratos TypeScript por dominio. |
| `routes/` | Construcción de enlaces y canonicalización. |
| `layouts/` | Contexto compartido, navegación, tema y control de transición de temporada. |

No hay un store global general de MyGM: predomina el estado local y hooks por área. La sesión se comparte por `AuthContext`; la carrera se comparte por el contexto del `Outlet` de React Router.

El patrón habitual de lectura usa `AbortController`, una clave de solicitud y limpieza del efecto para evitar que una respuesta anterior reemplace otra posterior. No todos los servicios tienen la misma profundidad de validación: inspeccionar el consumidor real.

## Rutas

Fuente: [App.tsx](../src/app/App.tsx). `C` representa `/mygm/:careerRef`.

| Ruta | Pantalla |
| --- | --- |
| `/login`, `/register` | Acceso y alta de cuenta. |
| `/` | Lobby de modos. |
| `/mygm` | Biblioteca de carreras. |
| `/mygm/new` | Creación de carrera. |
| `C` | Dashboard. |
| `C/roster`, `C/roster/:wrestlerRef` | Roster y perfil de luchador de la carrera. |
| `C/market` | Mercado. |
| `C/market/wrestlers/:wrestlerId` | Perfil de un luchador que ya existe en la carrera. |
| `C/market/catalog/:catalogWrestlerId` | Perfil de catálogo. |
| `C/booking`, `C/booking/results` | Cartelera y registro de resultados. |
| `C/history`, `C/history/:eventId` | Historial y detalle de show. |
| `C/rivalries` | Lista y gestión de rivalidades; detalle mediante modal. |
| `C/titles`, `C/titles/:titleRef` | Campeonatos y detalle. |
| `C/news` | Archivo de noticias. |
| `C/record-book` | Récords y rankings. |
| `C/budget`, `C/fans` | `ResourceScreen`, con `resource="money"` o `"fans"`. |
| `C/settings` | Ajustes de carrera. |
| `C/season-draft` | Transición de temporada. |

Las rutas protegidas redirigen a `/login` si no hay sesión. Usuarios autenticados que abren login/register son enviados al lobby. La ruta comodín vuelve a `/`. Esto es navegación del cliente, no una barrera de autorización de datos.

## Resolución de identidad y slugs

`MyGmLayout` resuelve `careerRef` y, si corresponde, `titleRef` o `wrestlerRef` mediante `useMyGmRoute` y sus RPC. Las referencias pueden ser slugs o UUID según el contrato del resolver.

- `career_id`, `title_id` y `wrestler_id` resueltos alimentan las consultas y mutaciones.
- Los helpers de `routes/mygmPaths.ts` construyen URLs con `encodeURIComponent`.
- El layout redirige al path canónico conservando query, hash y estado de navegación.
- Los slugs de carrera son globalmente únicos en MyGM; los de títulos/luchadores están acotados a una carrera.
- Renombrar una carrera conserva el slug almacenado.
- Los perfiles de mercado conservan rutas basadas en UUID; no reemplazarlas indiscriminadamente por el resolver del roster.

Una consulta sin coincidencias puede significar que el recurso no existe o no es accesible. El texto del layout no revela datos de otra carrera.

## Contexto y transiciones de carrera

Una vez resuelta la ruta, `useMyGmCareer` carga el encabezado. El `Outlet` recibe `career`, `careerPath`, IDs de recursos y `refreshCareer`.

`CareerSeasonGate` consulta `useSeasonTransition`. Si hay una transición pendiente, redirige las rutas normales a `season-draft`. Si la consulta falla, muestra un estado recuperable en vez de suponer que se puede continuar.

La UI de carrera aplica `--career-accent` desde el color principal de la marca validado como hexadecimal de seis dígitos. Los componentes combinan ese tema con los tokens globales.

## Persistencia y actualización

| Estado | Ubicación |
| --- | --- |
| Sesión | Supabase Auth con `persistSession` y renovación automática. |
| Datos de carrera | Supabase. |
| Selecciones temporales de formularios | Estado de componentes/hooks. |
| Borradores de resultados | `localStorage`, por carrera/show; ver documentación de resultados. |
| Selecciones guardadas de transición | RPC de temporada; se vuelven a consultar entre pasos. |
| Recursos estáticos PWA | Caché Workbox según `vite.config.ts`. |

Las mutaciones suelen refrescar el área y el encabezado de carrera. No existe evidencia de una sincronización realtime general entre todas las vistas o dispositivos; no asumir que un cambio remoto actualiza automáticamente formularios abiertos.

## PWA y hosting

`vite.config.ts` configura `VitePWA` con registro `prompt`, manifiesto `display: standalone`, `start_url: /`, iconos y tema oscuro. Workbox precachea JS, CSS, HTML, SVG y fuentes según su patrón y tiene `runtimeCaching: []`.

Esto permite una instalación PWA y caché estática; no implementa una base local completa de carreras ni una cola de escrituras offline. El detalle de UX de actualización/instalación debe verificarse en un dispositivo real.

`vercel.json` reescribe rutas hacia `/index.html` para que React Router maneje enlaces profundos. Configuración real de Vercel, variables por entorno, dominios y despliegue vigente no están verificados por este documento.
