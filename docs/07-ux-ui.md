# UX/UI e identidad visual

Este documento describe la base visual existente y criterios de continuidad. No reemplaza un design system formal ni certifica una auditoría completa de accesibilidad.

## Dirección de producto

La interfaz presenta una carrera como una historia de wrestling: shows, rivalidades, reinados y legado de la marca. La captura manual debe ser clara y ágil para alguien que tiene el videojuego abierto al mismo tiempo.

Mantener la separación entre planificar cartelera, confirmar y registrar resultados. Una noticia o estadística derivada se consulta; no debe pedir al usuario capturar otra vez el acontecimiento que la produjo.

La UI está en inglés. Nombres de luchadores, marcas y títulos pueden venir del catálogo o de snapshots históricos, incluso con capitalización diferente. No reescribir datos persistidos para resolver un problema puramente visual sin considerar su historia.

## Tokens actuales

Fuente: [src/styles/_tokens.scss](../src/styles/_tokens.scss).

| Token | Valor |
| --- | --- |
| Background | `#101216` |
| Surface | `#181b22` |
| Surface raised | `#222630` |
| Border / hover | `#303540` / `#505566` |
| Text / muted | `#f5f4fa` / `#adb2c2` |
| Brand / hover | `#c99a4e` / `#e7c583` |
| Brand ink / ivory / muted | `#101216` / `#f4eee3` / `#d1cabd` |
| Success / error | `#a0e0c0` / `#ffb4ab` |
| Radio normal / grande | `16px` / `24px` |
| Fuente | Stack de sistema: system-ui, Apple, BlinkMacSystemFont, Segoe UI, sans-serif. |

Los aliases `$accent` y `$accent-hover` parten del dorado global. Dentro de una carrera se utiliza también `--career-accent`, derivado de la marca. La creación tiene su tema/artwork propio en `careerSetupTheme.ts` y `CareerSetupTheme.scss`.

Breakpoints declarados: 320, 576, 768, 960, 1200, 1530 y 1800 px. El body tiene mínimo de 320 px. Verificar el comportamiento del componente real: declarar un token no demuestra que todos los layouts lo usen de forma uniforme.

## Componentes y navegación

- `CareerHeader` mantiene identidad, calendario y recursos.
- `CareerNavigation` adapta el acceso a secciones y recibe flags de finanzas/fans. La versión móvil agrupa parte de las secciones en More.
- El dashboard se compone con widgets independientes; mantener jerarquía entre acción principal, resumen y consulta detallada.
- Los perfiles, listas, cards y modales reutilizan SCSS del área; la nomenclatura de clases sigue habitualmente bloques y elementos con `__` y modificadores con `--`.
- Recursos usa una pantalla compartida para dinero/fans y gráficas propias; no introducir otra librería de gráficas sin valorar la implementación existente.
- Lucide React es el sistema de iconos instalado. Las imágenes proceden de assets locales y URLs de catálogo.

No asumir que skills locales que mencionan Tailwind o shadcn describen la tecnología instalada: el stack real usa SCSS. Hay skills en `.agents/skills/`, pero son herramientas opcionales y no cambian por sí solas el sistema visual del proyecto.

## Estados y formularios

Cada flujo debe distinguir carga inicial, refresh, vacío real, falta de permisos/recurso ausente, error recuperable y mutación en curso. No presentar un array vacío por fallo de RPC como si no hubiera datos.

Desactivar envíos duplicados y conservar entradas ante errores recuperables. Las operaciones guardadas en servidor y las selecciones locales no tienen la misma garantía de recuperación.

Para dinero usar etiquetas inequívocas: `Opening budget`, `Card cost`, `Show income`, `Net change`, `Final budget`. Para fans distinguir variación firmada y total. Separar entrada de magnitud/dirección del ajuste y mostrar la vista previa del saldo.

La semana activa es provisional. Comparaciones de semanas terminadas deben comunicar que excluyen la semana en curso. Cuando un porcentaje no se puede calcular por base cero, mostrar que no está disponible en lugar de 0% inventado.

## Accesibilidad y responsive

El código contiene skip link, labels, mensajes con `role="status"`/`alert`, controles por teclado y manejo de foco en varios modales. Conservar esos comportamientos al rediseñar.

Verificar al menos:

- Foco visible y orden de tabulación, incluidos botones con solo icono.
- Que un modal tenga nombre accesible, cierre por teclado cuando corresponde, bloqueo de fondo y retorno de foco.
- Formularios con errores asociados al campo y posibilidad de reintentar sin perder el registro.
- Imágenes fallidas y nombres largos, equipos tag y campeonatos con distintos aspect ratios.
- Carruseles con controles accesibles, pausa de reproducción y respeto de movimiento reducido.
- Altura útil en móvil con navegación fija y teclado abierto; contenido al final de la pantalla no cubierto.
- Jerarquía de encabezados, contraste y uso de algo más que color para indicar estado.

Un punto concreto a revisar: `base.scss` declara `:focus-visible` con `outline: 0px solid ...`. No dar por garantizado el foco visible global; comprobar los estilos específicos y corregirlo como tarea de UI si se acuerda ese trabajo.

## Qué no está definido aún

No hay en este contexto una especificación formal de Figma, un catálogo aprobado de todas las variantes, un tema claro, internacionalización ni reglas visuales completas de Universe. La existencia de conectores de diseño no implica que ya haya un archivo Figma oficial del proyecto.
