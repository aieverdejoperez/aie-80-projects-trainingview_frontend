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

// figma-frame: /home
// home-view.tsx — visual PURO del dashboard de INICIO del entrenador.
// Figma 19681:28040 "INICIO · Entrenador (mix completo)".
//
// Medidas tomadas del frame, NO a ojo: contenido 1368 con padding 36 · KPIs 5×260
// con gap 16 · rejilla 898 + 24 + 446 · banda inferior 437 + 24 + 437 + 24 + 446 ·
// tarjetas con padding 18/20 y cabecera separada 16 del cuerpo.
//
// Reglas de color que respeta:
//   · La lima es marca y ACCIÓN (CTA principal, "hoy", progreso). Nunca dato suelto.
//   · Las variaciones al alza van en verde de éxito, no en lima.
//   · Las zonas usan su propia rampa `--color-zone-1…5` de theme.css.
//   · El color del deporte viene del catálogo y tiñe avatares y píldoras de deporte.
// NO importa api/ (guard B8): los tipos llegan por home-view-props (B10).

import { Icon } from '@/components/ui/icon';
import { HOME_DICTIONARIES } from '@/lib/i18n/dictionaries/home';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { Text } from '@/shared/ui';
import { useState } from 'react';
import type { HomeViewProps } from '../home-view-props';
import { CTA_GHOST, CTA_PRIMARY, LONG_CTA } from './_piezas';

/** Token de color por zona de intensidad (rampa real de theme.css). */
const ZONE_COLOR = (z: number) => `var(--color-zone-${z})`;

export function SikuBar({ dashboard, onSikuApply }: HomeViewProps) {
  const t = useDict(HOME_DICTIONARIES);
  const [open, setOpen] = useState(false);
  const siku = dashboard?.siku;
  if (!siku) return null;

  const whyIsSentence = siku.ctaWhy.length > LONG_CTA;
  const applyIsSentence = (siku.ctaApply ?? '').length > LONG_CTA;

  return (
    <section className="mt-4 rounded-[var(--radius-lg)] border border-[color:var(--color-card-border)] bg-[color:var(--color-surface)] px-4 py-3.5">
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex size-[26px] shrink-0 items-center justify-center rounded-full bg-[color:var(--color-surface-inset)] text-[color:var(--color-text-strong)]">
          <Icon name="sparkles" size={14} />
        </span>
        {/* `basis-64` y NO `min-w-0`: con base 0 el texto se encogía hasta una palabra por
            línea antes de que los botones se dieran por vencidos —a 390 px la frase salía
            en columna—. Con una base de 16rem, cuando no cabe junto a los botones, es la
            fila la que se parte. */}
        <Text as="p" size="sm" className="flex-1 basis-64 text-[color:var(--color-text)]">
          {siku.message}
        </Text>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            data-event-id="home.siku.why"
            title={whyIsSentence ? siku.ctaWhy : undefined}
            className={CTA_GHOST}
          >
            {whyIsSentence ? t.siku_why_short : siku.ctaWhy}
          </button>
          {siku.ctaApply && (
            <button
              type="button"
              onClick={onSikuApply}
              data-event-id="home.siku.apply"
              title={applyIsSentence ? siku.ctaApply : undefined}
              className={cn(CTA_PRIMARY, 'max-w-[13rem]')}
            >
              <span className="truncate">{siku.ctaApply}</span>
            </button>
          )}
        </div>
      </div>
      {open && (whyIsSentence || siku.basis) && (
        <div className="mt-3 flex flex-col gap-1 border-t border-[color:var(--color-card-border)] pt-3">
          {whyIsSentence && (
            <p className="text-xs text-[color:var(--color-text-muted)]">{siku.ctaWhy}</p>
          )}
          {siku.basis && (
            <p className="text-2xs text-[color:var(--color-label)]">
              {t.siku_basis_prefix} {siku.basis}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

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
