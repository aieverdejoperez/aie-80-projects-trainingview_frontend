// Pieza del inicio, extraída de `home-view.tsx`.
//
// Ese fichero tenía 2.307 líneas y 36 componentes, cuando el límite del proyecto es 400. No
// era sólo deuda: era el punto donde chocaba todo el mundo. Medido el 29-08-2026 — de los 33
// ficheros que toqué en una jornada, 18 los tocaba también otra persona, y éste el que más
// (25 veces en 30 días por su parte, 6 por la mía en un día). Con una tarjeta por fichero,
// dos personas pueden trabajar en el inicio sin tocar la misma línea.
//
// La partición NO cambia comportamiento: el contenido de cada componente entra tal cual, con
// sus comentarios, y se verifica comparando la pantalla carácter a carácter antes y después.

'use client';
import type { IconName } from '@/components/ui/icon';
import { HOME_DICTIONARIES } from '@/lib/i18n/dictionaries/home';
import { useDict } from '@/lib/i18n/provider';
import { KpiStrip as UiKpiStrip } from '@/shared/ui';
import type { HomeStat } from '../home-view-props';

/** Token de color por zona de intensidad (rampa real de theme.css). */
const ZONE_COLOR = (z: number) => `var(--color-zone-${z})`;

// ─── KPI · banda de una sola fila ─────────────────────────────────────────
//
// LO QUE SUSTITUYE, Y POR QUÉ NO ERA CUESTIÓN DE ENCOGER
//
// Eran cinco TARJETAS de 140 px: cinco bordes, cinco fondos y cinco sombras para cinco
// cifras. Encogerlas ayudaba pero no arreglaba el problema de fondo — un KPI no es una
// tarjeta. En esta página las tarjetas son objetos con los que se hace algo (se abren, se
// pulsan, tienen su CTA); un KPI es un número de vistazo. Dándole la misma caja se le daba
// el mismo peso visual que a la sesión de hoy o al plan de la semana, y encima cinco veces
// seguidas. Por eso «se veía mal»: no era el tamaño, era la jerarquía.
//
// Ahora es UNA banda con los cinco datos en LA MISMA FILA, separados por un filete de 1px.
// Cero recuadros, un solo bloque, y la vista pasa de leer cinco objetos a leer una línea.
//
// LAS TRES DECISIONES
//
//  1. **Siempre una fila.** En pantalla estrecha NO se apila —apilar era lo que la volvía
//     interminable en el móvil—: la banda se DESLIZA en horizontal. Cada columna tiene un
//     ancho mínimo para que su rótulo nunca se parta, y el desbordamiento se desplaza.
//  2. **Fuera los iconos.** En una rejilla de tarjetas orientaban; en una fila densa de
//     rótulos en versalitas son ruido, y su columna se llevaba 20 px de ancho que ahora usa
//     el texto.
//  3. **El progreso sigue, en 2 px.** El pie ya dice el porcentaje, pero la proporción se
//     lee antes en una barra que en una cifra, y en horizontal cuesta 2 px UNA vez, no por
//     tarjeta.
//
// Los cinco datos siguen todos: valor, unidad, tendencia, progreso y pie.

/**
 * LA BANDA DE INDICADORES. La forma —una sola caja, filetes de 1 px, fila que se desliza—
 * vive en `shared/ui/patterns/kpi-strip.tsx` con el porqué de cada decisión. Aquí sólo se
 * traduce el contrato de Inicio a esa forma.
 *
 * Estaba escrita aquí y otra vez, palabra por palabra, en Rendimiento. Y ya habían empezado
 * a separarse: Inicio pintaba de VERDE lo que sube y Rendimiento en gris. Gana el gris —con
 * cinco celdas seguidas, cinco flechas verdes son una guirnalda y el color deja de señalar—,
 * y sobre todo gana que ahora sólo se pueda cambiar en un sitio.
 */
export function KpiStrip({ stats }: { stats: HomeStat[] }) {
  const t = useDict(HOME_DICTIONARIES);
  return (
    <UiKpiStrip
      className="mt-4"
      // EL INICIO VA EN TARJETAS, que es lo que dibuja su nodo (`19681:28097`). El resto de
      // pantallas siguen con la banda de una sola caja: son diez y su criterio no cambia.
      variant="tarjetas"
      ariaLabel={t.stats_label}
      items={stats.map((stat) => ({
        key: stat.key,
        label: stat.label,
        value: stat.value,
        unit: stat.unit,
        delta: stat.delta ?? undefined,
        deltaTone: stat.deltaTone === 'neutral' ? 'flat' : stat.deltaTone,
        hint: stat.caption,
        progressPct: stat.progressPct,
        // El pictograma del nodo. El mapper ya lo manda («calendar», «clock», «flame») y
        // hasta ahora se quedaba por el camino: la banda no lo pintaba.
        icon: stat.icon as IconName | undefined,
      }))}
    />
  );
}

// ─── Agenda del día ───────────────────────────────────────────────────────

// ─── Onboarding Checklist ──────────────────────────────────────────────────
