# Sistema de diseño · Expediente Digital

Guía de clases Tailwind CSS v4. Las recetas viven en `apps/web/src/lib/ui.ts` (objeto `ui`) y los tokens en `apps/web/src/app/globals.css`. Ningún componente debe inventar variantes propias de tarjeta, campo o botón: debe componer estas.

## 1. Principios

1. **Una superficie, un borde.** Todo bloque de contenido es una tarjeta blanca con `border-slate-200` y `shadow-sm` sobre fondo `bg-slate-100`. Sin vidrio; los degradados se reservan para los banners de página y la cabecera del expediente.
2. **El color significa algo.** Neutros para la estructura, verde esmeralda institucional (`sello`) para acciones y navegación, verde/ámbar/azul/rojo para estados, violeta/índigo solo para la IA.
3. **Jerarquía por tamaño y peso, no por color.** Título → negro bold; subtítulo → `slate-500`; etiqueta → `text-xs slate-500`; dato → `text-sm font-semibold slate-900`.
4. **Espacio generoso.** Gaps de 24 px (`gap-6`) entre bloques, 20–24 px (`p-5 sm:p-6`) dentro de tarjetas.

## 2. Tokens de color

| Rol | Token | Uso |
|---|---|---|
| Fondo de aplicación | `bg-slate-100` | `body` |
| Superficie | `bg-white` | tarjetas, tablas, sidebar, header |
| Superficie hundida | `bg-slate-50` | detalle expandido, panel de filtros, pie de tarjeta |
| Borde | `border-slate-200` (controles: `border-slate-300`) | |
| Texto principal / secundario / terciario | `text-slate-900` / `text-slate-600` / `text-slate-500` | |
| Primario (esmeralda institucional) | `sello-700` `#047857` · hover `sello-800` · marca `sello-950` `#062c26` | botones, tab activa, enlaces, sidebar |
| Primario suave | `bg-sello-50 text-sello-800` | ítem de navegación activo, chip activo |
| IA (JusticiaBot) | `violet-600` · `indigo-*` | solo asistente y botones «Resumir» |

## 3. Estados del expediente

Badge redondeado, fondo suave, texto oscuro, anillo sutil e icono (`<EstadoBadge>`, valores en `ESTADO_META` de `lib/constants.ts`):

| Estado | Clases | Icono |
|---|---|---|
| 🟢 En trámite | `bg-emerald-100 text-emerald-900 ring-1 ring-inset ring-emerald-300` | `FileText` |
| 🟡 Observado | `bg-amber-100 text-amber-900 ring-1 ring-inset ring-amber-300` | `AlertTriangle` |
| 🔵 Concluido | `bg-blue-100 text-blue-900 ring-1 ring-inset ring-blue-300` | `CircleCheck` |
| 🔴 Archivado | `bg-red-100 text-red-900 ring-1 ring-inset ring-red-300` | `Archive` |

Base del badge: `inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold`.

## 4. Tipografía

| Nivel | Clases |
|---|---|
| Título de página | `font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900` |
| Subtítulo de página | `text-sm sm:text-base text-slate-500` |
| Título de tarjeta | `text-base font-semibold text-slate-900` |
| Rótulo de sección | `text-xs font-semibold uppercase tracking-wider text-slate-500` |
| Etiqueta de campo | `text-xs font-medium text-slate-500` |
| Valor de campo | `text-sm font-semibold text-slate-900` |
| Código / DNI / RUC | `font-mono text-[13px] font-medium text-slate-700` |

Familias: IBM Plex Sans Condensed (solo títulos de página), Public Sans (texto), IBM Plex Mono (códigos y números de documento).

## 5. Superficies

| Pieza | Clases |
|---|---|
| Tarjeta | `rounded-xl border border-slate-200 bg-white shadow-sm` |
| Cabecera de tarjeta | `flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 sm:px-6` |
| Cuerpo | `p-5 sm:p-6` |
| Pie | `border-t border-slate-200 bg-slate-50/60 px-5 py-3 sm:px-6` |
| Ficha técnica (celdas) | `dl.grid.grid-cols-2.lg:grid-cols-4.gap-px.bg-slate-200` + celdas `bg-white px-6 py-4` |

## 6. Controles

| Pieza | Clases |
|---|---|
| Campo | `h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm shadow-xs focus:border-sello-600 focus:ring-4 focus:ring-sello-600/15` |
| Botón base | `inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold` |
| Primario | `bg-sello-700 text-white shadow-sm hover:bg-sello-800` |
| Secundario | `border border-slate-300 bg-white text-slate-700 hover:bg-slate-50` |
| Fantasma | `text-slate-600 hover:bg-slate-100` |
| IA | `border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100` |
| Chip de filtro | `rounded-full border border-slate-300 bg-white px-3 py-1 text-xs` · activo `border-sello-700 bg-sello-700 text-white` |
| Foco (global) | `outline-2 outline-sello-600 outline-offset-2` |

## 7. Layout

```
┌──────────┬────────────────────────────────────────────┐
│ Sidebar  │ Header (h-16): ruta · Buscar expediente ⌘K │
│ 256/76px ├────────────────────────────────────────────┤
│ colapsa- │ main max-w-7xl px-4 sm:px-6 lg:px-8 py-8   │
│ ble      │  Título de página                          │
│          │  Tarjetas…  (space-y-6)                    │
└──────────┴────────────────────────────────────────────┘
```

* Vista del expediente: `grid lg:grid-cols-[minmax(0,1fr)_340px] gap-6` (contenido + interoperabilidad fija).
* Móvil: la sidebar pasa a panel deslizable; la tabla de resultados, a lista.

## 8. Línea de tiempo

Rejilla de tres columnas `sm:grid-cols-[84px_40px_minmax(0,1fr)]`: fecha · nodo sobre el riel · tarjeta.

* Riel: `border-l-2 border-slate-300` atraviesa cada fila; en móvil la rejilla pasa a `grid-cols-[40px_minmax(0,1fr)]`.
* Nodo: `size-10 rounded-full shadow-md ring-4 ring-white` con el color del tipo de actuación (sección 11).
* Nodo hito: `bg-indigo-600 ring-indigo-100`; nodo de observación: `bg-amber-500`.
* Nodo programado: `border-2 border-dashed border-amber-500 bg-amber-50 text-amber-600`.
* Tarjeta: `rounded-lg border border-slate-200 bg-white shadow-sm`; abierta: `border-sello-300 ring-1 ring-sello-200`; el detalle se despliega en `bg-slate-50`.

## 9. JusticiaBot

Drawer lateral `sm:w-[440px]` con la utilidad `bot-surface` (micro-gradiente índigo + retícula de puntos), cabecera `bg-slate-900` con `border-b-2 border-violet-500`, borde `border-violet-100` y la etiqueta «Asistente IA». El violeta/índigo solo aparece en el asistente y en los botones «Resumir».

## 10. Capa de color

Para evitar una interfaz plana, los bloques se separan por contraste:

| Bloque | Clases |
|---|---|
| Fondo de la app | `bg-slate-100` |
| Sidebar | `bg-sello-950 text-slate-300` · ítem activo `bg-sello-600 text-white` · hover `hover:bg-white/10 hover:text-white` · iconos `group-hover:text-sello-300` |
| Hero del expediente y banners | `bg-linear-to-br from-sello-950 via-sello-900 to-teal-800 text-white` · subtítulo `text-sello-100/90` · eyebrow `text-sello-300` |
| Ficha técnica | celdas `bg-white` sobre `bg-slate-200` (`gap-px`), etiquetas `uppercase text-slate-500` |
| Etapa procesal | barra `h-3`; completada `bg-sello-600`; en curso `bg-emerald-500 ring-4 ring-emerald-200` (observado: ámbar); pendiente `bg-slate-200 border border-slate-300` |
| Días de proceso | `bg-blue-50/80 border-blue-200`, valor `text-blue-950` |
| Actuaciones | `bg-indigo-50/80 border-indigo-200`, valor `text-indigo-950` |
| Documentos | `bg-emerald-50/80 border-emerald-200`, valor `text-emerald-950` |
| Próxima diligencia | `bg-amber-50/80 border-amber-200`, valor `text-amber-950` |
| Interoperabilidad | `bg-slate-200/60 border-slate-300/70`; pestañas sobre `bg-slate-300/60`, activa `bg-white shadow-md` |
| JusticiaBot | botón `bg-violet-600 hover:bg-violet-500`; encabezado del drawer `bg-slate-900 border-b-2 border-violet-500 text-white` |

## 11. Codificación semántica

| Significado | Badge | Nodo en la cronología | Tarjeta |
|---|---|---|---|
| ⚠️ Observación / alerta / pendiente | `bg-amber-100 text-amber-900 border-amber-300` | `bg-amber-500` + icono blanco | `bg-amber-50/60 border-amber-200` |
| 🚩 Hito, resolución, sentencia | `bg-indigo-100 text-indigo-900 border-indigo-300` | `bg-indigo-600` / `bg-indigo-700` | blanca, `border-slate-200 shadow-sm` |
| 📄 Escrito / trámite regular | `bg-slate-100 text-slate-800 border-slate-300` (notificación: `bg-emerald-50`, decreto: `bg-blue-50`) | `bg-slate-800` / `bg-blue-600` / `bg-emerald-600` | blanca |
| 📅 Programada | `bg-amber-100 text-amber-900` | borde punteado `border-amber-500` | punteada `border-amber-300 bg-amber-50/60` |

* Estados: ver la sección 3 (En trámite verde · Observado ámbar · Concluido azul · Archivado rojo).
* Riel: `border-l-2 border-slate-300`; encabezado de mes `bg-slate-900 text-white`.
* Ver / Descargar: `border border-slate-300 bg-white text-slate-700 hover:bg-slate-100`. Resumir: `bg-violet-100 text-violet-800 border-violet-300 hover:bg-violet-200`. PDF: `text-red-600`.
* Partes: persona natural `bg-blue-100 text-blue-700` (UserRound), persona jurídica `bg-emerald-100 text-emerald-700` (Building2). Anexos: `bg-orange-100 text-orange-600`.
* JusticiaBot: botón `bg-violet-600`; cabecera `bg-slate-900` con línea `border-violet-500`.

## 12. Tema esmeralda institucional

* La escala `sello` pasa a esmeralda (`sello-700` = `#047857`, `sello-950` = `#062c26`). Sidebar `bg-sello-950`, banners `from-sello-950 via-sello-900 to-teal-800`, acciones principales `bg-sello-700` / Buscar `bg-emerald-700 hover:bg-emerald-800`.
* Estados: En trámite verde · Observado ámbar · Concluido azul · Archivado rojo.
* Cabecera: búsqueda global `Ctrl K`, notificaciones con contador `bg-red-500`, menú de perfil.
* Resultados: barra con contador, «Ordenar por», alternador Lista/Grilla; acciones `Ver` (`bg-sello-700`) + menú `⋯` (vista rápida, abrir en otra pestaña, copiar número); paginación numerada.

## 13. Módulos: Mis expedientes, Reportes y Configuración

| Ruta | Componente | Datos |
|---|---|---|
| `/mis-expedientes` | `components/modulos/mis-expedientes.tsx` | Cartera del usuario en `localStorage` (rol, prioridad, notas, favoritos); detalles vía `obtenerExpediente` |
| `/reportes` | `components/modulos/reportes.tsx` | `GET /api/v1/expedientes/reportes?desde&hasta` (o `mockReporte` en demo); exportación en `lib/exportar-reporte.ts` |
| `/configuracion` | `components/modulos/configuracion.tsx` | Perfil, preferencias de notificación y sistema en `localStorage` (`lib/preferencias.ts`) |

* Prioridad: Alta `border-red-300 bg-red-50 text-red-800` · Media ámbar · Baja esmeralda. Notas: `bg-amber-50/50 border-amber-200`.
* Banner común: `components/ui/page-hero.tsx`. Interruptores: `components/ui/switch.tsx`.
* Modo oscuro: `:root[data-theme="dark"]` reasigna las variables de color de Tailwind (bloque generado al final de `globals.css`); dentro de superficies oscuras (sidebar, banners) se restauran los valores originales. El tema se aplica antes de pintar con `lib/tema-script.ts`.
