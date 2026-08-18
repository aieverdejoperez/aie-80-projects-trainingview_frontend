# Revisión de diseño — pestaña Performance del detalle de sesión

`apps/web/features/planning/calendar/components/session-detail-tabs/session-detail-performance-tab.tsx`

Revisado el 2026-08-01 sobre el render real. **No se ha corregido todavía**: el fichero
tiene cambios sin commitear de otra tanda de trabajo y editarlo ahora mezclaría trabajo
ajeno a medio hacer. Esta es la lista para arreglarlo de una pasada cuando esté libre.

## A. Está diseñado para un panel OSCURO y se pinta sobre claro ⬅️ la causa de casi todo

El contenedor es `bg-[color:var(--color-surface-inset)]` (#f5f3f3, gris **claro**) pero el
componente escribe en blanco: **9 usos de `text-white`**, más `shadow-2xl`, que es una
sombra de panel flotante oscuro.

Salen en blanco sobre gris claro —es decir, ilegibles—:

- "POTENCIA RELATIVA · 3,4 W/kg", "CARGA · TSS · 158", "INTENSIDAD · IF · 0,77"
- Las duraciones de la tabla de la curva de potencia (`text-white font-black`: 1 s, 5 s,
  15 s, 1 min, 5 min, 20 min, 60 min)
- Los tiempos por zona (0:29, 0:54, 0:43, 0:24, 0:10)
- Los textos de los chips de récord

**Arreglo:** `text-white` → `text-[color:var(--color-text-strong)]` en todo lo que va sobre
superficie clara (los chips Z1-Z5 sí se quedan en blanco: van sobre el color de zona).
`stroke="var(--color-surface-inset)"` de los puntos del SVG → `var(--color-surface)`.
`shadow-2xl` → `shadow-xs`, que es lo que usan las demás tarjetas.

## B. El SVG deforma el texto

`<svg viewBox="0 0 800 170" preserveAspectRatio="none">` dentro de un contenedor `h-64`.
Con `none`, el navegador **estira** el dibujo hasta llenar la caja: la curva se deforma y,
sobre todo, **las etiquetas de texto salen aplastadas** ("842 W", "1 s", "20 min").

**Arreglo:** quitar `preserveAspectRatio="none"` (el valor por defecto ya conserva la
proporción). Si se necesita que llene el ancho, ajustar el `viewBox` a la relación real de
la caja en vez de deformar.

## C. Rejillas de ancho fijo → revienta en la tarjeta del editor

Cabecera y las 7 filas usan `grid-cols-[110px_150px_130px_1fr]`: 390 px fijos antes de la
barra de progreso. Ese diseño nació para un modal de 1140 px; en el editor de sesión, con
el chat de SIKU abierto, la tarjeta se queda en ~60 % del ancho y la tabla desborda.

**Arreglo:** columnas flexibles (`grid-cols-[minmax(64px,auto)_1fr_1fr_minmax(120px,2fr)]`)
o envolver la tabla en un contenedor con `overflow-x-auto`.

## D. `select-none` en todo el panel

No se puede seleccionar ni copiar un solo número de una pantalla que es **toda** números.
`select-none` tiene sentido en un control, no en datos.

**Arreglo:** quitarlo del contenedor raíz; dejarlo solo en los chips de zona.

## E. La leyenda se solapa con el título

`CURVA DE POTENCIA` va centrado y la leyenda ("esta sesión · mejora", "histórico 90 días")
en `absolute right-0 top-0`. En cuanto se estrecha, se montan.

**Arreglo:** fila flex con `flex-wrap` y `justify-between`, sin posicionamiento absoluto.

## F. La tarjeta interior no se distingue del fondo

El bloque de la tabla usa `bg-[color:var(--color-surface-inset)]`, **el mismo color que su
contenedor**. No hay separación visual.

**Arreglo:** raíz en `--color-surface` (blanco) y la tabla en `--color-surface-inset`.

## G. Los datos son inventados y encima de otro deporte

FTP 245 W, 3,4 W/kg, TSS 158, IF 0,77, desacople PW:FC +4,2, la curva de potencia entera,
los récords ("Nuevo récord de 20 min · 262 W") y hasta el pie ("sincronizado con Garmin
Edge 530") están escritos a mano en el componente.

En una sesión de **natación** se está enseñando **potencia de ciclismo**. Es el mismo
problema que ya se limpió en la semana del planificador, y aquí es más grave porque son
métricas que un atleta puede creerse.

**Arreglo:** nada de esto existe en el contrato (ver `docs/BACKEND_GAPS.md`). Hasta que
haya telemetría real, la pestaña debe enseñar un vacío honesto o solo lo que se pueda
derivar de la sesión. La misma revisión hace falta en el resto de pestañas reutilizadas:
la tarjeta de zonas de `session-detail-social-tab.tsx` (líneas ~81-100) tiene los
porcentajes y tiempos escritos a mano.
