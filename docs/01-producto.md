# Producto, visión y decisiones

## Identidad y público

**Wrestling Book** es el nombre visible de la PWA; **Wrestling Companion** es el nombre conservado en el workspace. `package.json` identifica el paquete como `wr-companion`.

El público inicial son jugadores de **WWE 2K26** que quieren organizar las partidas de **MyGM** y **My Universe**. El jugador usa el videojuego para desarrollar su partida y el companion para planificar, registrar y consultar su historia.

La web indicada por el propietario es <https://wrestlingbook.vercel.app/>. Su contenido no debe asumirse idéntico al checkout local.

## Problema que resuelve

Una carrera acumula shows, cambios de campeones, rivalidades, contrataciones y movimientos económicos. El companion reúne esa información y permite seguirla a través del tiempo sin depender de notas desconectadas.

Ejemplo de valor: registrar el ganador y la calificación de un combate titular debe alimentar la consulta del show, del luchador y del título. El usuario no debería tener que volver a registrar la misma defensa en cada pantalla.

## Acuerdos confirmados

| Decisión | Consecuencia para el desarrollo |
| --- | --- |
| Es una PWA de apoyo a WWE 2K26 | Las funciones deben ayudar a organizar y mejorar la experiencia de la partida. |
| Se enfoca en MyGM y My Universe | MyGM es el modo desarrollado primero; Universe forma parte de la visión. |
| No existe conexión real con el juego | No suponer APIs del videojuego, importaciones o lectura de partidas guardadas. |
| Los datos de la partida se capturan a mano | Diseñar formularios claros y minimizar repetición; distinguir entrada del usuario de cálculo derivado. |
| El objetivo amplio es ser el companion de wrestling | Conservar una visión de producto unificada sin dar por aprobadas expansiones concretas. |
| Se trabaja por áreas en distintos chats | Compartir contratos y decisiones mediante archivos del repositorio. |

La UI existente está en inglés y la colaboración con el propietario es en español. El contrato económico existente también pide conservar los textos de UI en inglés. No introducir traducciones parciales sin una decisión explícita de producto.

## Alcance de los modos

### MyGM

El foco es una carrera asociada a una marca y un general manager, con roster, contratos, shows, campeonatos, rivalidades y temporadas. Finances y Fans son opciones de seguimiento de esa carrera. Money in the Bank se configura en el paso de campeonatos.

La cobertura actual se describe en [Flujos MyGM](03-flujos-mygm.md). No hay un porcentaje objetivo medido de finalización. La percepción de que MyGM está cerca de terminar no equivale a una certificación de todos los flujos.

### My Universe

En `LobbyScreen.tsx` aparece como `Coming soon`. No hay rutas funcionales de Universe en `App.tsx`. La presentación del lobby menciona marcas, rivalidades y libertad creativa, pero aún no hay una especificación aprobada de sus entidades, reglas o pantallas.

Antes de implementarlo habrá que decidir qué reutiliza de MyGM y qué requiere un modelo propio. No copiar restricciones de dificultad, calendario o economía de MyGM por defecto.

## Principios de producto derivados de la visión

Estos criterios orientan propuestas; no agregan funciones comprometidas al backlog:

- La partida real es la referencia para los datos introducidos por el usuario.
- La app puede automatizar organización y cálculos a partir del registro, sin inventar resultados del videojuego.
- Priorizar continuidad de la historia y coherencia entre vistas.
- Hacer comprensibles los importes: ingreso bruto, costo, cambio neto y saldo son conceptos diferentes.
- Poder usar la PWA desde móvil y escritorio con poco esfuerzo de captura.
- Las correcciones deben preservar la trazabilidad cuando afectan datos históricos.

## Organización de colaboración

| Área | Responsabilidad |
| --- | --- |
| Producto/contexto general | Visión, alcance, prioridades, decisiones compartidas. |
| UX/UI | Jerarquía, navegación, formularios, estilo visual, accesibilidad. |
| Backend | Servicios del cliente, contratos, coordinación de reglas con Supabase. |
| BD | Tablas, relaciones, funciones SQL, permisos y RLS, instalación y verificación. |

En este repositorio, backend no significa necesariamente un servidor Node independiente: gran parte del comportamiento persistente está detrás de RPC de Supabase. Cambios de contrato requieren revisar tanto SQL como consumidores frontend.

## Decisiones aún abiertas

- Alcance exacto y prioridad de My Universe.
- Política de corrección de resultados ya cerrados y atributos de luchadores fuera de los flujos existentes.
- Alcance deseado de funcionamiento offline y sincronización de borradores entre dispositivos.
- Idiomas adicionales, versiones futuras del videojuego y otros tipos de partida.
- Criterios de lanzamiento, público objetivo cuantificado, monetización y métricas de éxito.

No hay decisiones confirmadas sobre estas cuestiones en el contexto disponible. Resolverlas con el propietario cuando sean necesarias para una tarea, no inventarlas como parte del diseño.
