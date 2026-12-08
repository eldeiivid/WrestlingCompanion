# Wrestling Book — Guía de estilo del rediseño (dirección C · "Stage & Spotlight")

Estado: **aprobada por el propietario el 7 de diciembre de 2026** sobre el prototipo del dashboard.
Todavía **no está implementada en la app**. Este documento describe cómo debe verse y comportarse la interfaz para replicarla en login, create account, lobby y el resto de pantallas de MyGM.

- Prototipos de referencia (abrir con `npm run dev` → `http://localhost:5173/design/redesign/<archivo>`): [`c-dashboard.html`](c-dashboard.html) (dashboard de carrera), [`c-auth.html`](c-auth.html) (sign in y create account) y [`c-lobby.html`](c-lobby.html) (lobby).
- Estilos base del prototipo: [`shared.css`](shared.css). Galería de texturas: [`assets-gallery.html`](assets-gallery.html).
- Los prototipos `a-seleccion.html`, `b-hud.html` y `c-spotlight.html` son exploraciones descartadas o previas; no usarlos como referencia.

---

## 1. Principios

1. **Menú de videojuego, no página web.** La interfaz se siente como el menú de WWE 2K: escenario iluminado, luchadores grandes, tipografía condensada en cursiva, movimiento sutil.
2. **Las imágenes cuentan la historia.** Cada bloque que habla de luchadores, títulos o shows muestra su foto, cinturón o fondo. Nada de tarjetas planas vacías.
3. **Un solo color de acento por pantalla.** Dentro de una carrera, el del show (nada de dorado); fuera de una carrera, el dorado de Wrestling Book. Todo lo destacado (botón principal, estado activo, barras de nivel, etiquetas "hot") usa el color de la marca.
4. **Sin bordes decorativos.** No hay contornos por sección, líneas de color en los laterales ni marcos. La profundidad viene de la luz, las texturas, los degradados y las sombras. Objetivo explícito: que no parezca "una página de IA genérica".
5. **Un único lenguaje de tarjeta** (la *scene card*) para hero, noticias, último show, rivalidades, campeonatos y récords. Si un bloque nuevo parece de otro sistema, está mal.
6. **Densidad media (3/5).** Separación entre secciones de 40 px; dentro de una sección 14 px entre tarjetas. Ni vacío ni saturado.
7. **Móvil y escritorio por igual.** En móvil la navegación es de app (tab bar inferior + sheets); en escritorio, barra superior tipo menú de juego.

---

## 2. Color

### 2.1 Base (oscura)

| Token | Valor | Uso |
| --- | --- | --- |
| `--bg` | `#07080b` | Fondo de página |
| `--card` | `#0d0e13` | Fondo de tarjetas, sheets y modales |
| `--text` | `#f5f4fa` | Texto principal |
| `--muted` | `#adb2c2` | Texto secundario, etiquetas, metadatos |
| `--green` | `#a0e0c0` | Solo deltas positivos (presupuesto/fans) |
| Superficie suave | `rgba(255,255,255,.04–.10)` | Chips, filtros, filas, fichas de datos |

### 2.2 Acento de marca

El acento sale de `wc_brands.primary_color` (la app ya lo expone como `--career-accent` en `MyGmLayout.tsx`).

| Marca | `--accent` | `--accent-on` (texto encima) |
| --- | --- | --- |
| RAW | `#E2231A` | `#fff` |
| SmackDown | `#0078FF` | `#fff` |
| NXT | `#FFC72C` | `#111` |
| ECW | `#A259FF` | `#fff` |
| WCW | `#e08651` | `#111` |

Tokens derivados (no definir colores nuevos a mano):

```css
--accent-text: color-mix(in srgb, var(--accent) 65%, #fff);      /* texto de acento legible sobre oscuro */
--accent-soft: color-mix(in srgb, var(--accent) 32%, transparent); /* halos y luces */
--accent-tint: color-mix(in srgb, var(--accent) 70%, transparent); /* teñido de texturas */
```

- `--accent-on` debe calcularse por contraste (NXT y WCW necesitan texto oscuro). Al implementar, guardarlo junto al color de marca o calcularlo por luminancia.
- Texto de acento sobre fondo oscuro → siempre `--accent-text`, nunca `--accent` puro.

### 2.3 Fuera de una carrera (login, create account, lobby)

**Decidido por el propietario (7 dic 2026): dorado de la marca Wrestling Book.** Fuera de una carrera no hay show seleccionado, así que el acento es la identidad del producto:

Aplica en login, create account, lobby, biblioteca de carreras y cualquier pantalla sin carrera activa. El dorado se trata como **metal**, no como color plano. Un `#c99a4e` liso se ve apagado y tira a ocre sobre fondo oscuro; el propietario lo descartó.

| Token | Valor | Uso |
| --- | --- | --- |
| `--accent-fill` | `linear-gradient(180deg, #f6dc9c 0%, #e4b85f 55%, #d9a94e 100%)` | Superficies rellenas: botón principal, eyebrow, pill `.hot`, avatar, enlace de salto |
| `--accent` | `#e0b25a` | Color sólido cuando no cabe un degradado: franjas de foco, subrayados, tintado de texturas |
| `--accent-text` | `#f2cf7d` | Texto dorado sobre oscuro ("Own the story.", kickers, enlaces) |
| `--accent-on` | `#101216` (`$brand-ink`) | Texto sobre el dorado |
| `--accent-soft` | `color-mix(in srgb, #f2c66d 38%, transparent)` | Halos de luz del escenario |
- El resto de reglas de esta guía aplica igual: solo cambia `--accent`.
- Al entrar en una carrera, el dorado desaparece y manda el color del show (§2.2). Las dos paletas no se mezclan en la misma pantalla.
- El fallback `#E2231A` sigue existiendo solo para carreras cuya marca no tenga color.

---

## 3. Tipografía

| Rol | Fuente | Estilo |
| --- | --- | --- |
| Display (títulos, números, botones, nav, etiquetas) | **Barlow Condensed** 700/800 | MAYÚSCULAS; títulos y cifras en *cursiva* |
| Texto | **Inter** 400–600 | Normal |

Escala de referencia:

| Elemento | Tamaño | Notas |
| --- | --- | --- |
| Título hero | `clamp(46px, 7vw, 92px)`, line-height .88 | Cursiva 800, segunda línea en `--accent-text` |
| Título de sección (`h2`) | 32 px (26 px móvil) | Cursiva 800, `white-space: nowrap`; subtítulo en `--muted` 13 px al lado (debajo en móvil) |
| Título de tarjeta (`h3`) | 24–38 px según tarjeta (26 px móvil) | Cursiva 800, line-height .92, máx. 2 líneas en rivalidades/campeones |
| Cifra grande | 52–64 px | Cursiva 800 (presupuesto, rating) |
| Kicker (`.kick`) | 13 px 700 | `--accent-text`, letter-spacing .04em (p. ej. "Season 1 · Week 7") |
| Etiqueta de dato | 10–11 px | MAYÚSCULAS, letter-spacing .08–.1em, `--muted` |
| Cuerpo | 14 px, line-height 1.5 | `--muted` |

Al implementar: autoalojar las fuentes (p. ej. `@fontsource`) para que la PWA no dependa de Google Fonts.

---

## 4. Forma y espaciado

- **Radio:** 4 px en tarjetas y filas; 6 px en modales; 14 px solo en la parte superior de los bottom sheets; `999px` en pills, chips y filtros; 50 % en botones circulares.
- **Esquinas cortadas** (`.cut-s`, 10 px) en botones principales y en el CTA del header — rasgo de menú de juego.
- **Inclinación** `skewX(-20deg)` en barras de nivel, medidores y el subrayado activo del menú.
- **Breakpoints (decisión del propietario, 7 dic 2026):** solo los de `_tokens.scss`: `$screen-xs-min` 320, `$screen-sm-min` 576, `$screen-md-min` 768, `$screen-lg-min` 960, `$screen-xl-min` 1200, `$screen-c-min` 1530 y `$screen-f-min` 1800. No usar valores sueltos (760, 860, 1000, 1280…).
- **Contenedor (decisión del propietario, 7 dic 2026):** el mixin `t.container` de `_tokens.scss` (90 % en móvil; 940 / 1140 / 1380 px desde `lg` / `xl` / `c`) para el contenido de cada sección, de modo que todos los márgenes coincidan. **No** lo usan las piezas que abarcan toda la pantalla (banners, hero shots, barras de navegación, fondos de escenario); su contenido interior sí. En la carrera lo aplica `.mygm-layout__container` alrededor de cada pantalla.
- **Navegación por tamaño:** barra superior de menú desde `$screen-xl-min`; por debajo, barra inferior + "More". El nombre de la carrera y Fans aparecen en la barra superior desde `$screen-c-min`.
- **Espaciado:** 40 px entre secciones; 14 px entre tarjetas; padding de tarjeta 22 px (16 px móvil).

---

## 5. Texturas (assets del propietario)

Repositorio: `eldeiivid/wwe-mymg-assets`, carpeta `wwe-logo/` (fijar commit, hoy `60a70c8407b19fe178e7b4661c17ec1fdd5a1607`). Son imágenes en escala de grises que se **tiñen con el color del show**:

```css
.tex {
  background-color: var(--card);
  background-image: linear-gradient(var(--accent-tint), var(--accent-tint)), var(--tex);
  background-size: cover; background-position: center;
  background-blend-mode: color, normal;
}
```

| Uso | Textura |
| --- | --- |
| Noticias (carrusel) | `sp-match-3.webp` |
| Cabecera del último show | `sp-match-2.webp` |
| Combates del último show | `sp-match-1.webp` |
| Rivalidades (tarjeta y modal) | `rivalry-bg-3.webp` |
| Campeonatos (widget del dashboard, vitrina del perfil) | `chp-bg-1.webp` (posición `center top`) |
| Pantalla Titles (cabecera, títulos, vitrinas y maletines) | `champions-bg.webp`, local en `src/assets/backgrounds/` (generado con IA, en gris, trae su propio foco: no añadir el haz CSS encima) |
| Presupuesto y Fans | `stk-bg-1.webp` |
| Accesos directos, Record Book | `wwe_mask-3.jpg` |
| "VS" | `sp-match-vs.webp` (brocha, nunca texto tecleado) |

Fondos de escenario por marca: `backgrounds/{marca}-background.jpg`. Logos: `brand-logo/{marca}.png`.

Reglas:
- Encima de la textura siempre hay un degradado oscuro (`::before`, opacidad .5–.72) para que el texto se lea.
- Descartados: `match-card-left/rigth.png` (las fotos los tapan) y `mask-bg*.jpg` (~1 MB, demasiado pesados).
- Para pantallas sin marca (login/lobby), usar las mismas texturas teñidas con el dorado (§2.3).

---

## 6. Fotos de luchadores

Las fotos del roster son PNG/WebP recortados (1000×707). **Nunca debe verse el borde inferior ni los laterales del recorte.**

- `object-fit: cover; object-position: top center`.
- Máscara de **fundido inferior + lateral combinadas con `intersect`** (sin `intersect` las capas se suman y el fundido no funciona):

```css
img {
  -webkit-mask-image: linear-gradient(to top, transparent 0, #000 38%),
                      linear-gradient(to right, transparent 0, #000 14%, #000 86%, transparent 100%);
  -webkit-mask-composite: source-in;
  mask-image: linear-gradient(to top, transparent 0, #000 38%),
              linear-gradient(to right, transparent 0, #000 14%, #000 86%, transparent 100%);
  mask-composite: intersect;
}
```

- En huecos anchos y bajos (rivalidades y combates en móvil, modal de rivalidad) usar fundido inferior **+ elipse** alrededor del luchador: `radial-gradient(ellipse 62% 90% at 50% 30%, #000 55%, transparent 100%)`.
- En filas horizontales (Record Book en móvil) la foto se funde hacia la derecha y hacia abajo.
- Dentro de tarjetas con textura, el hueco de la foto es **transparente** (`.scene.tex .photos .ph { background: none }`) para que se vea la textura detrás.
- **Parejas / tag teams:** cada bando es un grupo; los integrantes se solapan (~32–36 %) y se muestran todos. El "VS" va **entre los bandos**, nunca encima del texto.
- Legibilidad de nombres sobre fotos: placa oscura inferior (`::after`, 55 % de alto) + `text-shadow: 0 2px 12px rgba(0,0,0,.85), 0 1px 2px rgba(0,0,0,.9)`.

---

## 7. Componentes

### 7.1 Scene card (la tarjeta base)

```
┌──────────────────────────────────────────┐
│  texto (abajo-izq.)      │  foto(s)      │  ← foto a la derecha (escritorio)
│  pill · kicker · h3      │  con fundido   │    o arriba (móvil y tarjetas verticales)
│  meta · acción           │               │
└──────────────────────────────────────────┘
```

- `position: relative; overflow: hidden; isolation: isolate; border-radius: 4px; padding: 22px`.
- Capas: textura → fotos (`z-index: -1`) → degradado oscuro `::before` → placa `::after` → contenido.
- Contenido alineado abajo (`justify-content: flex-end`).
- Hover (solo `(hover: hover)`): `translateY(-4/-6px)` y la foto hace `scale(1.04)`.

Variantes del dashboard (alturas de escritorio / móvil):

| Variante | Altura | Fotos |
| --- | --- | --- |
| Noticia (`.story`) | 400 / 500 px | Derecha desde 36 % (42 % si es VS) / arriba 58 % |
| Combate (`.match`) | 230 / 300 px | Derecha desde 42 % / arriba |
| Rivalidad (`.rival`) | 340 / 320 px | Arriba, 74 %; la principal ocupa más columnas |
| Campeón (`.champ`) | 350×230 / 320×180 px | Arriba; cinturón + nombre + semanas/defensas |
| Título vacante / MITB (`.champ.open`) | igual | Sin foto: cinturón en gris + pill "Book a title match" |
| Podio Record Book | 320–370 px / filas de 170 px | Arriba / izquierda en móvil, rango grande `#1` |

### 7.2 Hero "Stage"

Fondo de escenario de la marca (oscurecido, deriva lenta), halo del acento, dos luchadores grandes con corte diagonal entre ellos y "VS" de brocha, eyebrow sólido del acento ("Up next · Season 1 · Week 8"), título enorme, medidores inclinados y dos botones (principal acento + secundario fantasma). Píldora del GM arriba a la derecha.

### 7.3 Pills, chips, filtros, tabs

- Pill: 12 px display 700, `rgba(255,255,255,.1)`; `.hot` = acento sólido.
- Filtros y tabs: pills de 13–15 px; activo = acento sólido con `--accent-on`.
- Chips del header móvil: `rgba(255,255,255,.06)`, cifras en display 700.

### 7.4 Botones

- Principal: `--accent` / `--accent-on`, display 800 en mayúsculas, `.cut-s`.
- Secundario: `rgba(255,255,255,.08–.1)`.
- Enlaces de sección ("All rivalries ›"): display 700 en `--accent-text`, con `›`.
- Hover `translateY(-2px)` + brillo; active `scale(.98)`. Foco: contorno de 2 px en `--accent-text`.

### 7.5 Nivel / medidores

Cuatro segmentos inclinados de 6 px (4 px en miniatura). Encendido = acento; nivel máximo = todos en blanco.

### 7.6 Fichas de datos

`rgba(255,255,255,.04)`, radio 4, etiqueta pequeña en mayúsculas + cifra en display cursiva 20–24 px. Se usan en "The story so far", estadísticas de campeón y el HUD del header.

### 7.7 Filas de historial (eventos)

Miniatura cuadrada (64 / 52 px) con fundido inferior, kicker con semana y segmento, nombre en display, detalle en `--muted`, mini medidor de nivel y rating grande a la derecha. Si no hay luchador (promo), icono en `--accent-text`.


### 7.8 Emblema y objetos bajo un foco (pantallas sin carrera)

Fuera de una carrera **no se usan fotos de luchadores ni de GMs** (decisión del propietario, 7 dic 2026): son portadas del producto y no deben parecer de un roster concreto. En su lugar:

- **Emblema** (`symbol-satin-gold.svg`) grande, con sombra y halo dorado, un reflejo de suelo elíptico debajo y un **brillo que lo recorre** cada 6 s, recortado con la propia forma del emblema (`mask` con el mismo SVG).
- **Foco**: cono de luz cálida desde arriba (`clip-path` trapezoidal, `blur(6px)`, `rgba(255,236,190,.22)` → transparente).
- **Objetos del juego**: cinturones de campeonato sobre la textura del ring, con flotación lenta (8 px, 6 s). Desactivada en móvil.
- Sin animaciones con `prefers-reduced-motion`; respetan el botón de pausar efectos.
- Dentro de una carrera siguen mandando las fotos de luchadores (§6).

**Fondo de arena (aprobado por el propietario, 7 dic 2026).** Login, create account y la bienvenida del lobby usan la foto del ring con un cinturón bajo un foco dorado: `src/assets/backgrounds/news-arena-destkop.webp` en escritorio y `news-arena-mobile.webp` en móvil (≤ 860 px en auth, ≤ 760 px en lobby). Como la foto ya trae el foco y el cinturón, **no se dibuja encima el emblema ni el cono CSS**. Encuadre: auth `78% 62%` con `brightness(.85)`; lobby `center`; en móvil, `center top`. El emblema con foco CSS queda solo como respaldo.

---

## 8. Navegación

### 8.1 Escritorio — barra superior tipo menú

- 68 px de alto, sticky, `rgba(7,8,11,.9)` + `blur(10px)`, halo radial del acento detrás del logo, sombra inferior suave (sin línea).
- Izquierda: símbolo de Wrestling Book + logo de la marca (36 px) + nombre de la carrera y semana.
- Centro: secciones en display cursiva 800 de 18 px, `--muted`; activa en `--text` con **franja inclinada de 4 px del acento pegada al borde inferior**. En hover aparece la misma franja en blanco al 30 %.
- Derecha: HUD (Budget, Fans con delta), icono de ajustes y CTA "Book show ›" en acento.
- Menos de 1280 px: se ocultan el nombre de la carrera y Fans.

### 8.2 Móvil — tab bar inferior

- Fija abajo, respeta `env(safe-area-inset-bottom)`: Home · Roster · **Book** (botón circular elevado de 54 px en acento) · Titles · More.
- Activo = `--accent-text`.
- Cabecera superior mínima: logo + chips (presupuesto, semana).

### 8.3 Menú "More" (móvil)

Bottom sheet con: logo + carrera + semana + GM y "Switch ›"; grupo **Run the show** (Market, Rivalries, News, History) y **Resources** (Budget, Fans con cifra y delta y textura; Record Book a lo ancho). Al pie, Settings y Lobby. Cada ficha muestra un dato vivo corto (p. ej. "3 active").

---

## 9. Modales y sheets

Un solo componente (`<dialog>` nativo con `showModal()`):

- Escritorio: centrado, `min(760px, 100% - 32px)`, radio 6, `max-height: min(88dvh, 860px)`, sombra `0 30px 80px rgba(0,0,0,.7)`, backdrop `rgba(4,5,8,.72)` + `blur(6px)`.
- Móvil (≤ 760 px): **bottom sheet** a ancho completo, radio 14 px arriba, `max-height: 92dvh`, asa de arrastre, sin blur en el backdrop.
- Cierre: X circular (38 px), `Esc` y clic en el backdrop. Animación de entrada .28 s / salida .18 s (en móvil sube y baja desde el borde). Sin animación con `prefers-reduced-motion`.
- El contenido desplazable va en un contenedor interno con `overscroll-behavior: contain`.
- Cabecera de modal de entidad (p. ej. rivalidad): mismo lenguaje que su tarjeta (textura + fotos con fundido + VS + pills + título + nivel), luego el cuerpo con fichas de datos y filas.
- Accesibilidad: `aria-labelledby` al título, el disparador con `aria-haspopup="dialog"`; el botón "More" refleja `aria-expanded`.

---

## 10. Movimiento

| Efecto | Dónde | Detalle |
| --- | --- | --- |
| Deriva del escenario | Fondo del hero | `scale(1.05→1.12)` 18 s alterno. **Desactivado en móvil** |
| Ken Burns | Fotos del carrusel | `scale(1.08→1)` 7 s |
| Entrada de texto | Carrusel | `translateX(18px)` + fade .45 s |
| Elevación | Tarjetas | `translateY(-4/-6px)` .25 s `cubic-bezier(.2,.8,.2,1)`, solo con `(hover: hover)` |
| Pulso | Punto del eyebrow "Up next" | 1.6 s |
| Subrayado | Menú escritorio | `scaleX(0→1)` .2 s |

Carrusel de noticias: 7 s por historia, **sin barra de progreso**; se pausa con hover, foco o mantener pulsado; swipe en móvil; filtros All / Titles / Rivalries; contador `‹ 7 / 9 ›`; se detiene fuera de pantalla (IntersectionObserver) y con la pestaña oculta.

### 10.1 Entrada, carga y scroll

- **Entrada de pantalla:** `@include t.enter-children($count, $delay, $step)` en el contenedor de cada pantalla o paso (fade + `translateY(12px)` .4 s, escalonado 45 ms por hijo, máximo 8 escalones). Para un bloque suelto, `@include t.enter($delay)`. Ambas usan `fill-mode: backwards` para no bloquear las transiciones de hover. Los `<dialog>` quedan fuera: tienen su propia apertura.
- **Listas que llegan después:** el mismo mixin en la rejilla (p. ej. `enter-children(12, 0ms, 30ms)`), así el contenido que sustituye al skeleton entra con suavidad.
- **Skeletons:** `@include t.skeleton` con la **forma del contenido real** (título, líneas, campos, tarjetas del mismo alto). Nunca un spinner a pantalla completa para cargar datos; el spinner solo para acciones (p. ej. "Creating career…").
- **Scroll:** `ScrollToTop` (src/app) lleva al inicio en cada cambio de ruta, y `history.scrollRestoration = "manual"` hace lo mismo al recargar.

Siempre respetar `prefers-reduced-motion: reduce` (sin animaciones ni autoplay).

---

## 11. Rendimiento (móvil primero)

- Imágenes con `loading="lazy"` y `decoding="async"` fuera de la primera pantalla. **Excepción:** imágenes que se insertan en un modal ya abierto → sin `decoding="async"` (si no, Chrome a veces no las pinta).
- Secciones con `content-visibility: auto; contain-intrinsic-size`.
- En móvil: sin `backdrop-filter`, sin deriva del escenario, sin brillo animado, sin hover de elevación.
- Texturas en WebP; evitar los JPG de ~1 MB.
- Recomendado (pendiente en el repo de assets): miniaturas del roster (~300 px) para colas, filas y fichas.

---

## 12. Accesibilidad

- Contraste: texto sobre acento con `--accent-on`; texto de acento con `--accent-text`; nombres sobre fotos con placa + sombra.
- Todo lo interactivo es `<a>` o `<button>`, con foco visible (2 px `--accent-text`).
- Imágenes decorativas `alt=""`; el nombre del luchador siempre está en texto.
- El carrusel tiene `aria-roledescription="carousel"`, región `aria-live="polite"` y controles etiquetados.
- Objetivos táctiles ≥ 38 px; tab bar con `safe-area`.
- Campos de texto (`input`, `select`, `textarea`): **16 px mínimo** de tamaño de letra, también en escritorio. Por debajo, Safari en iOS hace zoom a la pantalla al enfocarlos (decisión del propietario, 7 dic 2026).

---

## 13. Cómo aplicarlo a otras pantallas

| Pantalla | Pauta |
| --- | --- |
| **Login / Create account** | Ver `c-auth.html`. Escenario a pantalla completa con la **foto de la arena** (§7.8), con el cinturón a la izquierda del formulario; titular grande a la izquierda y formulario en una tarjeta `--card` sin bordes. Campos sin contorno con franja dorada inclinada al enfocar; registro en bloques numerados `01` / `02`; botón principal `--accent-fill` con `.cut-s`. En móvil, el ring arriba y el formulario sube como panel. |
| **Lobby** | Ver `c-lobby.html`. Header tipo menú de juego, bienvenida con la foto de la arena (§7.8), y una *scene card* por modo. MyGM: foto del escritorio del GM bajo una lámpara (`backgrounds/lobby-mygm-dekstop.webp`, `right 45%`; en móvil `lobby-mygm-mobile.webp` a lo ancho, arriba, tarjeta de 640 px). Universe: ring flotante en blanco y negro (`lobby-universe-dekstop.webp`, la misma en móvil al 150 % de ancho, arriba). Sustituyen a la textura del ring con el cinturón flotante y al globo, descartados el 7 dic 2026. Universe ("Coming soon"): en escala de grises, sin hover. |
| **Biblioteca de carreras** | Una *scene card* por carrera con logo y fondo de su marca, tintada con su propio color. |
| **Pantallas de carrera** (Roster, Market, Titles, Rivalries, History, Records, Budget, Fans, Booking) | Header/tab bar de §8, encabezados de sección de §3, *scene cards* para entidades con foto, fichas de datos (§7.6) y filas (§7.7) para listas; modales de §9. |

Al implementar en la app: reutilizar los tokens SCSS existentes donde coincidan (`$text`, `$text-muted`, `$success`) y añadir los nuevos (`--card`, derivados del acento, display font) en `src/styles/_tokens.scss`, sin mantener dos sistemas visuales en paralelo.
