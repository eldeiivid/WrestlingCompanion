# My Universe: alcance y decisiones de producto

Revisado el **18 de diciembre de 2026**, a partir de dos rondas de planificación con el propietario.

**Estado de la evidencia:** este documento recoge **acuerdos de producto**. No hay implementación, rutas, diseño aprobado ni contratos de datos de My Universe. Las secciones marcadas como *pendiente* o *propuesta* no son requisitos aprobados.

## Qué es el modo

WWE 2K26 ofrece en Universe dos variantes: jugar como un luchador o dirigir los shows. **Wrestling Book solo soporta la variante de dirigir los shows.** El jugador es el booker de todo el universo: varias marcas, sus rosters, campeonatos y PLEs.

Igual que en MyGM, la app acompaña la partida y no se conecta con el juego. El usuario registra manualmente lo que ocurre en su partida.

Diferencias principales con MyGM:

- Maneja **varios shows** a la vez, cada uno con su propio dashboard.
- **No hay presupuesto ni fans.**
- Permite **contenido custom**: luchadores, campeonatos y shows que no están en la base de datos.
- Añade funciones que el juego no registra bien: **torneos, historias y stables/facciones**.

## Flujo principal

1. **Crear el universo** y elegir los shows de la semana.
2. **Configurar cada show:**
   - nombre;
   - día de la semana;
   - roster;
   - campeonatos;
   - división de cada campeonato;
   - logo;
   - ring.
3. **Revisar el calendario de PLEs del año.** El usuario puede agregar, editar o quitar PLEs.
   - Los PLEs de los shows "mayores" suelen ser en sábado, a veces sábado y domingo.
   - Los PLEs de los shows "menores" suelen ser en sábado.
   - Un mismo día puede tener dos shows.
4. **Abrir el dashboard del show más próximo.** Por ejemplo, con RAW, SmackDown y NXT, el primero es RAW.
5. **Desde cada show:** dashboard, roster, títulos, divisiones, booking, resultados e historial.
6. **Desde el universo:** calendario editable, luchadores, títulos, historias, stables, torneos, Record Book e historial de PLEs.

## Decisiones acordadas

### Tiempo y calendario

- Un año tiene **12 meses de 4 semanas**. Cada semana va de lunes a domingo: **48 semanas por año**. MyGM usa 50.
- El universo avanza **por años sin límite** (Año 1, Año 2…).
- Al terminar cada año hay una **pantalla de cierre de temporada** con:
  - resumen del año;
  - premios del año;
  - revisión del calendario siguiente.
- El usuario puede editar el calendario.
- Al crear un universo se propone **el calendario de PLEs de WWE 2K26**, con fechas aproximadas y asignado a los shows elegidos. El usuario lo edita, quita o agrega PLEs. *Pendiente:* confirmar la lista exacta de PLEs y fechas del juego.

### Fecha actual y avance

- El universo tiene una **fecha actual**. La app abre el show más próximo a esa fecha.
- Un show se puede **marcar como omitido**. Queda en el calendario sin segmentos y la fecha avanza al siguiente show. Se puede registrar después.

### Shows y roster

- Cada luchador pertenece a **un solo show** o queda **sin asignar**.
- Los **cambios de show quedan en el historial** del luchador.
- El **ring** del show es texto libre e informativo.

### PLEs

- Un PLE pertenece a **uno o varios shows**, por ejemplo WrestleMania con RAW y SmackDown.
- Su roster disponible es la unión de los rosters de esos shows.
- Aparece en el dashboard y en el historial de cada show participante.

### Campeonatos y divisiones

- Cada campeonato pertenece a un show y **se puede mover a otro**. El cambio queda registrado y los reinados se conservan.
- La división de un campeonato se define por **género + tipo**:
  - género: masculino o femenino;
  - tipo: singles, tag u otro, por ejemplo Cruiserweight.
- La división determina quién puede optar al título y alimenta los rankings y filtros.
- Se pueden crear **campeonatos custom**.

### Tag teams y stables

- Los **tag teams son entidades independientes**, con nombre, miembros, foto opcional, historial y reinados propios.
- Un tag team puede pertenecer o no a un stable.
- Un **stable/facción** puede incluir tag teams y **se puede disolver**. Al disolverlo se conserva su historial.
- Un luchador está como máximo en **un stable activo**.
- Las entradas, las salidas y el líder (opcional) quedan en el historial con fecha.

### Contenido custom e imágenes

- El usuario puede crear **luchadores, campeonatos y shows custom**.
- Campos de un **luchador custom**:
  - nombre;
  - foto;
  - género;
  - alineación face/heel;
  - **clase** de WWE 2K26 (Giant, Bruiser, Fighter, Specialist, Cruiser…), que sirve para filtros y divisiones;
  - **overall**, escrito a mano y editable.

  No se guardan finisher ni nacionalidad.
- Las imágenes (foto o logo) **se suben desde el dispositivo**. La app las recorta y comprime.
- Sin imagen se muestra un placeholder con iniciales.

### Combates especiales

Royal Rumble, Elimination Chamber y Money in the Bank:

- **obligatorio:** participantes y ganador;
- **opcional:** orden de entrada, eliminaciones y quién eliminó a quién.

El Record Book usa los datos disponibles. Hay registro de ganadores de cada uno.

### Torneos

Tres formatos:

- grupos + eliminación;
- solo puntos;
- solo eliminación.

- **Registro:** los combates del torneo se **bookean en shows o PLEs normales**. Al cerrar el show, el resultado actualiza el bracket o la tabla sin captura doble. Un torneo puede abarcar varios shows.
- **Puntos configurables** al crear el torneo. Por defecto:
  - victoria: 2;
  - empate: 1;
  - derrota: 0.
- **Desempate:** primero el enfrentamiento directo; si sigue el empate, decide el usuario.
- **Grupos:** el usuario elige el número de grupos, los participantes por grupo y cuántos clasifican a la eliminación. Reparte a los luchadores a mano o con un sorteo aleatorio.

### Historias

Tipos:

- **Rivalidad.**
- **Redención:** de heel a face.
- **De abajo a la grandeza:** de jobber a main event.
- **Otra:** libre, definida por el usuario.

Una historia tiene **capítulos** y se puede **pausar, cerrar y reabrir**.

- **Contenido de un capítulo:**
  - título, fecha y texto libre;
  - opcionalmente, combates o promos ya registrados.

  La app **sugiere capítulos** cuando los protagonistas aparecen en un show.
- **Pausar:** la historia sale de "historias activas" en el dashboard y la app deja de sugerir capítulos. Se conserva y se puede reanudar en cualquier momento.

### Funciones extra aprobadas

- **Alineación face/heel** con historial de turns (fase 1).
- **Premios del año**, en el cierre de temporada.
- **Rankings por división:** la app los calcula de forma automática por resultados recientes (victorias, calidad del rival, racha). El usuario puede fijar o mover posiciones a mano.
- **Lesiones:** se registran con una duración estimada en semanas.
  - Al bookear, el luchador lesionado aparece marcado con un aviso, pero se puede usar igual.
  - Al terminar el plazo vuelve automáticamente.
- **Retiros:** estado del luchador que lo saca del roster activo y conserva su historial.

## Pantallas previstas

| Nivel | Pantallas |
| --- | --- |
| Universo | Calendario, luchadores (base y custom), perfil de luchador, campeonatos y detalle de campeonato, tag teams, stables, historias, torneos, Record Book, historial de PLEs, ganadores de Royal Rumble/Elimination Chamber/MITB, cierre de temporada |
| Show | Dashboard, roster, títulos y divisiones, booking, resultados, historial de shows, configuración del show |

## Fases

1. **Base:**
   - crear universo y shows;
   - roster, campeonatos, divisiones y tag teams;
   - alineación face/heel con historial de turns;
   - calendario con PLEs, fecha actual y shows omitidos;
   - booking, resultados, dashboards, perfiles e historial;
   - contenido custom con imágenes.
2. **Valor diferencial:**
   - stables;
   - historias;
   - torneos;
   - combates especiales y sus ganadores.
3. **Profundidad:**
   - Record Book completo;
   - premios del año y cierre de temporada completo;
   - rankings;
   - lesiones y retiros.

Face/heel se adelantó a la fase 1 para no perder historial de turns antes de que lleguen las historias de redención.

## Diseño

- Usa **la misma identidad visual que MyGM**: dirección C del rediseño, `design/redesign/STYLE-GUIDE.md`, tokens y componentes existentes.
- La navegación tiene **dos niveles, universo y show**, con un selector de show siempre visible.
- La interfaz toma **el color del show activo**. Las pantallas globales usan el dorado neutro del producto.
- El **calendario** es una pantalla central del modo.
- El dashboard de show sustituye los recursos por historias activas, torneos en curso, próximo PLE y campeones.

**Prototipos (23 de diciembre de 2026).** Aprobados por el propietario ese día: el inicio del universo (`u-universe.html`) y el dashboard de show, versión C (`u-dashboard-c.html`). El booking (`u-booking.html`) también quedó aprobado ese día. Sin aprobación expresa: calendario, configuración de show y resultados (`u-results.html`). En resultados son propuestas sin acordar: calificación del combate opcional, promos sin calificación, empate o sin decisión, victoria por descalificación o cuenta sin cambio de título, y no poder corregir un show ya cerrado. El propietario pidió que el booking sea similar al de My GM; el editor usa esa estructura (cabecera con fotos, pasos numerados y selector de luchadores aparte), sin costos y con historias y torneos. Archivos en `design/redesign/`: `u-dashboard.html` (versión A, descartada), `u-dashboard-c.html` (versión C, pedida por el propietario el 23 de diciembre: la A con carruseles más la cartelera y los pendientes de la B), `u-dashboard-b.html` (versión B, descartada), `u-universe.html` (inicio del universo), `u-calendar.html` y `u-show-setup.html`, con `u-data.js`, `u-chrome.js` y `u-shared.css` compartidos. Los datos son inventados, las fechas de los PLEs son provisionales y los cambios se guardan solo en el navegador.

Propuestas que aparecen en ellos y no estaban acordadas:

- cada show tiene un **color** propio, necesario para que la interfaz tome el color de un show custom;
- el nivel universo tiene su propio **inicio**, separado del calendario, con la semana como carteles de cada show. El propietario pidió no repetir la semana: el header solo navega entre shows, sin días, y el dashboard del show (versión C) ya no la incluye;
- el dashboard del show incluye un resumen del **roster**;
- el calendario tiene vista de **mes y de año**;
- un campeonato puede quedar **inactivo**, sin show;
- el booking no tiene límites ni paso de confirmación: avisa si alguien lucha más de una vez, si no hay título en juego o si el show cierra con una promo;
- el booking propone combates a partir de historias, torneos y títulos sin defensa, y sugiere solo la historia o el torneo para el que cuenta cada segmento;
- los formatos y estipulaciones del booking se tomaron de MyGM; falta confirmar la lista de Universe.

## Reutilización de MyGM

Se espera reutilizar la lógica y los componentes de:

- booking y resultados, sin dinero ni fans;
- reinados y defensas;
- noticias;
- Record Book;
- perfiles.

**Decisión técnica abierta, para backend y BD:** hay dos opciones.

- Generalizar un núcleo compartido (segmentos, combates, reinados) con datos separados por modo.
- Crear tablas propias de Universe.

MyGM está ligado a una sola marca y a la economía, así que no se pueden reutilizar sus contratos sin revisarlos.

En la BD remota ya existen tablas de Universe: `wc_universe_settings`, `wc_stories`, `wc_story_members` y `wc_story_chapters`. Están vacías y sin flujo (ver [Estado y pendientes](10-estado-pendientes.md)). Hay que tenerlas en cuenta, sin tratarlas como un diseño aprobado.

## Pendiente de definir

- **Lista exacta de PLEs de WWE 2K26** y sus fechas para el calendario por defecto.
- **Fórmula concreta de los rankings:** pesos de victorias, calidad del rival y racha, y cuántas semanas cuentan como "recientes".
- **Retiros:** si se pueden revertir, por ejemplo con un regreso.
- **Premios del año:** categorías definitivas y si los elige el usuario o la app los sugiere.
- **Rutas, entidades, contratos y RLS** del modo. Incluye la decisión entre núcleo compartido o tablas propias, y qué hacer con las tablas de Universe que ya existen.
- **Aprobar o corregir los prototipos de diseño.**
