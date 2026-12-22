# Traspaso: qué llevamos y qué sigue

Escrito el **22 de diciembre de 2026** para continuar el proyecto desde otra cuenta de Claude, sin acceso a las conversaciones anteriores.

Leer primero [CLAUDE.md](../CLAUDE.md) (qué es el producto) y después este documento (en qué punto está). El detalle por área está en [docs/README.md](README.md).

## Resumen

- **MyGM está construido y rediseñado por completo.** El rediseño terminó el 10 de diciembre y ya está en `main` en GitHub.
- **My Universe es lo siguiente.** El alcance se acordó el 18 de diciembre en [11-my-universe.md](11-my-universe.md). No hay código, prototipos ni contratos de datos.
- **Lo último está en la rama `redesign`**, incluido el documento de My Universe, y falta llevarlo a `main`. Ver [Estado de git](#estado-de-git).

## Qué hemos hecho

| Fechas (2026) | Trabajo |
| --- | --- |
| 30 oct – 10 nov | Primera versión funcional de MyGM, PWA, marca Wrestling Book, despliegue en Vercel, URLs con slug y primeras mejoras de interfaz. |
| Hasta el 7 dic | Presupuesto y Fans, cierre económico de shows (v3) y documentación en `docs/`. |
| 4 dic | Inspección de solo lectura de la BD remota: los scripts SQL que tenía el repo ese día estaban instalados. |
| 4 – 7 dic | Exploración visual y aprobación de la **dirección C, "Stage & Spotlight"**, con prototipos y guía de estilo. |
| 7 – 10 dic | Rediseño de todas las pantallas (tabla siguiente). |
| 8 dic | Tres ampliaciones de RPC, ya instaladas en Supabase: main event en el historial, main event en el Record Book y luchador en los movimientos de Budget. |
| 18 dic | Alcance y fases de My Universe. |

Pantallas rediseñadas:

| Grupo | Pantallas |
| --- | --- |
| Fuera de una carrera | Login, registro, lobby, biblioteca de carreras y creación de carrera |
| Consulta | Dashboard, perfil de luchador, roster, noticias, historial y detalle de show, Record Book, Budget y Fans |
| Gestión | Mercado, contratos, títulos y su detalle, rivalidades, booking, resultados, cambio de temporada y ajustes |

## Decisiones del propietario que hay que respetar

Se acordaron en conversaciones y no todas se deducen del código.

**Forma de trabajar**

- Hablar en español. La interfaz de la app va en inglés.
- Primero un **prototipo en HTML local** en `design/redesign/`, que se ve con el servidor de Vite. Se implementa en la app cuando el propietario lo pide.
- No usar Figma, artifacts ni sistemas de diseño de una organización de Claude.

**Diseño** (guía completa: [STYLE-GUIDE.md](../design/redesign/STYLE-GUIDE.md))

- Debe sentirse como el menú de un videojuego, no como "una página de IA genérica".
- Dentro de una carrera, el único acento es el color del show, sin dorado. Fuera de una carrera, el acento es el dorado metálico de Wrestling Book.
- Login, registro, lobby y biblioteca no llevan fotos de luchadores ni de GMs: usan emblema, cinturones y foco de luz.
- No marcar estados con un borde de color en un solo lado. Usar pills, iconos o un fondo tintado.
- Las fotos de luchadores nunca muestran el corte del PNG: se difuminan con máscaras.
- Los tag teams muestran a todos sus miembros, y el VS va entre los dos lados.
- En móvil, barra inferior con menú "More". En escritorio, barra superior.

**CSS**

- Usar solo los breakpoints de `src/styles/_tokens.scss`.
- El contenido va en el mixin `t.container`. Los fondos y banners a pantalla completa no lo usan, pero su contenido interior sí.
- Todo `input`, `select` y `textarea` usa al menos **16px**, para que iOS Safari no haga zoom al enfocar.

## Estado de git

Comprobado el 22 de diciembre de 2026:

- Repositorio: `eldeiivid/WrestlingCompanion`. La rama de trabajo es `redesign`.
- El PR 1 (`redesign` → `main`) se fusionó el 10 de diciembre. El **`main` local está 27 commits atrás** del de GitHub.
- No se ha comprobado qué versión sirve Vercel.

Subido a `redesign` el 22 de diciembre, después del PR 1, y **todavía no fusionado en `main`**:

- alcance de My Universe, este documento y sus enlaces;
- lobby: "MyGM" pasa a "My GM" y se quita el texto "WWE 2K26";
- prototipos de mercado, creación de carrera y perfil de luchador, de pantallas ya implementadas;
- un segundo servidor de desarrollo, en el puerto 5174.

Solo en la carpeta original, sin commit: `.agents/`, con skills de diseño (4,6 MB). Falta decidir si van al repositorio.

## Abrir el proyecto en la otra cuenta

**En este mismo equipo:** abrir la misma carpeta. Los archivos, `.env` y los cambios sin commit siguen ahí.

**En otro equipo**, GitHub no trae todo:

1. Hacer commit y push de cualquier cambio nuevo antes de cambiar.
2. Clonar el repositorio, cambiar a la rama `redesign` y ejecutar `npm ci`.
3. Crear `.env` con `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`. Está ignorado por git; copiar los valores a mano, sin subirlos.
4. Copiar `supabase/exports/` si se quiere conservar la inspección de la BD. También está ignorado.
5. Arrancar con `npm run dev`.

Las conversaciones anteriores no se trasladan con el repositorio. Las decisiones que Claude guardaba en su memoria están copiadas en este documento.

## Estado de las comprobaciones

Ejecutadas el 22 de diciembre de 2026 sobre esta carpeta:

| Comprobación | Resultado |
| --- | --- |
| TypeScript (`tsc -b --noEmit`) | Sin errores |
| Pruebas de `tests/` | **29 de 30 aprobadas** |
| ESLint sobre `src` | 35 errores. El 4 de diciembre eran 37, todos de `react-hooks/set-state-in-effect` |
| Build, pruebas PostgreSQL y app en el navegador | No ejecutados en esta revisión |

La prueba que falla es `editor displays the breakdown and hides financial fields when disabled`, en `tests/showIncome.test.mjs`. Su cargador no encuentra el módulo `./bookingPresentation`. Mientras no se arregle, esa prueba no comprueba nada del editor.

## Qué haremos

### 1. Cerrar lo pendiente de MyGM

- Fusionar `redesign` en `main`.
- Arreglar la prueba que falla.
- Probar el ciclo completo en una **carrera de prueba**: crear, bookear, cerrar show, contratos, ajustes de recursos y cambio de temporada.
- Repetir el export de la BD, porque el del 4 de diciembre no incluye las tres RPC del día 8.

La lista completa, con lint, rendimiento, accesibilidad y PWA, está en [10-estado-pendientes.md](10-estado-pendientes.md). Son comprobaciones abiertas, sin prioridades ni fechas aprobadas.

### 2. Construir My Universe

Fases acordadas:

1. **Base:** universo y shows, roster, campeonatos, divisiones, tag teams, face/heel, calendario con PLEs, booking, resultados, dashboards, historial y contenido custom con imágenes.
2. **Valor diferencial:** stables, historias, torneos y combates especiales.
3. **Profundidad:** Record Book completo, premios y cierre de temporada, rankings, lesiones y retiros.

Orden propuesto para empezar, por confirmar con el propietario:

1. Prototipos HTML del dashboard con selector de show, del calendario y de la configuración de un show.
2. Decidir si los datos comparten un núcleo con MyGM o usan tablas propias. Ya existen cuatro tablas vacías de Universe en Supabase.
3. Definir rutas, entidades, contratos y RLS.
4. Implementar la fase 1.

Falta definir también la lista de PLEs de WWE 2K26 con sus fechas, la fórmula de los rankings, si los retiros se pueden revertir y las categorías de premios. Ver "Pendiente de definir" en [11-my-universe.md](11-my-universe.md).

## Documentos con partes desactualizadas

- `design/redesign/STYLE-GUIDE.md` dice que el diseño no está implementado en la app. Ya lo está; las reglas siguen vigentes.
- `docs/10-estado-pendientes.md` es del 4 de diciembre, con añadidos del día 8. Describe My Universe como alcance abierto y da 29 pruebas aprobadas sin fallos. En esos puntos vale este documento.

## Primer mensaje sugerido para la nueva cuenta

> Lee CLAUDE.md, docs/00-traspaso.md y docs/11-my-universe.md. Revisa `git status` y dime en qué punto estamos antes de cambiar nada. Quiero seguir con My Universe, empezando por los prototipos.
