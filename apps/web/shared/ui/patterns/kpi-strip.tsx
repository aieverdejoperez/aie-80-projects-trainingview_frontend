'use client';

// KpiStrip — LA banda de indicadores de la app. Una sola.
//
// POR QUÉ ESTA PIEZA EXISTE. Se contaron ~20 bandas de cifras escritas a mano, en cuatro
// formas incompatibles: N tarjetas sueltas con borde y sombra cada una, celdas planas sin
// caja colgando de un `border-t`, rejilla con `gap-px` sobre un fondo que hace de filete, y
// filas de `flex` con icono. Inicio y Rendimiento enseñaban el mismo tipo de dato y se
// leían como dos productos distintos.
//
// POR QUÉ ESTA FORMA Y NO OTRA:
//
//  · **UNA caja, no N tarjetas.** Un KPI es un dato de vistazo, no un objeto con el que se
//    hace algo. Cinco tarjetas con borde, fondo y sombra propios pesan visualmente lo mismo
//    que la sesión de hoy o el plan de la semana —que sí son objetos accionables— para
//    enseñar cinco números. Con un marco único y filetes de 1 px, la vista lee UNA LÍNEA en
//    vez de cinco objetos.
//  · **Una fila que se DESLIZA, no una rejilla que se apila.** Con `grid-cols-N` siempre
//    sobra una fila huérfana en cuanto el número de KPIs no es múltiplo de N —y cinco es
//    primo, así que ningún N entre 1 y 5 lo reparte—; las celdas de esa última fila se
//    estiran a su mitad de pantalla para enseñar un número de 28 px. Medido en Rendimiento
//    a 1100 px: dos KPIs ocupando 340 px cada uno. `min-w` + `flex-1` reparte cuando caben
//    y desliza cuando no.
//  · **El marco va en el elemento que NO se mueve.** Estaba al revés en Inicio: el borde
//    viajaba con el contenido al deslizar y las celdas quedaban cortadas contra el canto de
//    la pantalla, sin caja que las contuviera. `overflow-hidden` fuera para que las esquinas
//    redondas recorten; `overflow-x-auto` dentro.
//  · **La variación va PEGADA a su cifra** (`ml-auto` dentro de la misma línea). Suelta en
//    otra esquina de la celda había que emparejarla a ojo con el número al que se refiere.
//  · **Subir no se pinta de verde.** Con cinco KPIs a la vez, cinco flechas verdes son una
//    guirnalda: el color deja de señalar y pasa a decorar. Lo normal va en gris y sólo se
//    tiñe la mala noticia, que es lo único sobre lo que hay que actuar. (Inicio usaba verde
//    para subir; se unifica con el criterio de Rendimiento, que es el que sobrevive a
//    cinco celdas seguidas.)
//  · **Borde `--color-card-border`, no `--color-border`.** Es el token que `theme.css`
//    documenta como el borde que el diseño pide para las cajas de contenido; `--color-border`
//    es un paso más oscuro y hacía que la banda pesara más que las tarjetas de al lado.

import type * as React from 'react';

import { cn } from '@/shared/utils/cn';

import { Icon, type IconName } from '@/components/ui/icon';

export interface KpiItem {
  key: string;
  /** Rótulo micro, en versalitas. Se trunca: un rótulo de dos líneas descuadra la fila. */
  label: string;
  value: React.ReactNode;
  /** Unidad, en pequeño y junto a la cifra («km», «%», «h»). */
  unit?: string;
  /** Variación YA FORMATEADA («+12 %», «−3»). La banda no calcula, sólo pinta. */
  delta?: string;
  /** Sólo `down` se tiñe. Ver la nota de arriba sobre la guirnalda de flechas verdes. */
  deltaTone?: 'up' | 'down' | 'flat';
  /** Pie de celda, una línea. Se trunca. */
  hint?: string;
  /** 0–100. Filete bajo la cifra. */
  progressPct?: number;
  /** Pictograma de la esquina, sólo en `variant="tarjetas"` (el nodo 19681:28100). */
  icon?: IconName;
}

export interface KpiStripProps {
  items: readonly KpiItem[];
  /**
   * Cómo se dibuja la banda.
   *
   * `"banda"` (por defecto) es UNA caja con filetes: el criterio razonado arriba, y el que
   * usan Negocio, Monitorización y Rendimiento — diez pantallas.
   *
   * `"tarjetas"` es lo que dibuja el nodo del inicio (`19681:28097`): cada indicador en su
   * propia caja de 260×140, con el pictograma arriba a la izquierda y la variación arriba a
   * la derecha. Se añade como VARIANTE y no se cambia la forma por defecto porque el
   * criterio de la banda sigue valiendo donde se aplicó; lo que no vale es imponérselo al
   * inicio, que tiene su diseño hecho.
   */
  variant?: 'banda' | 'tarjetas';
  /**
   * Rótulo del GRUPO para lector de pantalla («Resumen de la semana»). Se llama
   * `ariaLabel` y no `label` porque no es copy visible —aterriza en el `aria-label` de la
   * banda— y `KpiItem.label`, que sí lo es, ya ocupa ese nombre. Dos props llamadas igual,
   * una visible y otra no, es lo que un guard de i18n no puede distinguir.
   */
  ariaLabel: string;
  className?: string;
}

export function KpiStrip({ items, ariaLabel, className, variant = 'banda' }: KpiStripProps) {
  if (items.length === 0) return null;
  return variant === 'tarjetas' ? (
    <section
      aria-label={ariaLabel}
      // UNA TARJETA POR INDICADOR, como el nodo. Mínimo de 260 px —lo que mide la tarjeta
      // en el nodo `19681:28098`—, y bajan solas al estrechar sin dejar la fila huérfana
      // que dejaría un `grid-cols-5` fijo.
      //
      // `auto-FILL`, no `auto-fit`, y la diferencia es la que se ve. `auto-fit` COLAPSA
      // las pistas vacías, así que el ancho sobrante se lo reparten las tarjetas que hay:
      // con los TRES indicadores del atleta (el nodo dibuja cinco porque es la home del
      // entrenador, y dos son suyos) cada tarjeta medía 448 px para enseñar un número de
      // 28 — medido a 1440, contra los 260 del nodo. Se veían vacías. `auto-fill` deja
      // puestas las pistas vacías, así que la tarjeta conserva su tamaño y el hueco se
      // queda a la derecha, que es donde el nodo lo tiene.
      className={cn(
        'grid grid-cols-[repeat(auto-fill,minmax(min(100%,260px),1fr))] gap-3',
        className,
      )}
    >
      {items.map((item) => (
        <KpiTarjeta key={item.key} item={item} />
      ))}
    </section>
  ) : (
    <section
      aria-label={ariaLabel}
      className={cn(
        'overflow-hidden rounded-[var(--radius-lg)] border border-[color:var(--color-card-border)] bg-[color:var(--color-surface)]',
        className,
      )}
    >
      <div className="scrollbar-none flex min-w-full overflow-x-auto">
        {items.map((item, i) => (
          <KpiCell
            key={item.key}
            item={item}
            first={i === 0}
            // EL CARRIL DE LA BARRA LO DECIDE LA BANDA, no la celda.
            //
            // Una celda no sabe si sus hermanas llevan filete, así que las que no lo
            // llevaban subían su pie 3 px y la fila de pies quedaba en zigzag. Medido
            // en el inicio: «Periodo actual» —el único indicador sin objetivo contra el
            // que medir— quedaba más alto que «Cumplimiento · 78 %» y «Récord 34 días».
            //
            // Se reserva el hueco, no se pinta una barra a cero: un filete vacío diría
            // «vas por cero», que es justo lo contrario de «aquí no hay meta».
            reservaCarril={items.some((x) => typeof x.progressPct === 'number')}
          />
        ))}
      </div>
    </section>
  );
}

/**
 * UN indicador en su propia tarjeta — el nodo `19681:28098`, 260×140.
 *
 * De arriba abajo, con las medidas del nodo: fila de 16 px con el pictograma a la izquierda,
 * un filete que ocupa el hueco y la variación a la derecha; el rótulo; la cifra a 30 px; y
 * abajo la barra de 4 px con su pie.
 *
 * Lo que NO cambia respecto a la banda, porque son arreglos que costaron medirlos:
 *   · la variación sólo se tiñe cuando BAJA — cinco flechas verdes seguidas son una
 *     guirnalda y el color deja de señalar;
 *   · la barra sólo aparece si hay meta contra la que medir. Un filete a cero no dice «no
 *     hay objetivo», dice «vas por cero»;
 *   · y si algún indicador de la banda lleva barra, los que no la llevan RESERVAN su carril,
 *     para que la fila de pies no quede en zigzag.
 */
function KpiTarjeta({ item }: { item: KpiItem }) {
  const down = item.deltaTone === 'down';
  const trendIcon = item.deltaTone === 'up' ? 'trending' : down ? 'trending-down' : null;
  return (
    <div className="flex flex-col rounded-[var(--radius-lg)] border border-[color:var(--color-card-border)] bg-[color:var(--color-surface)] px-[18px] py-4">
      <div className="flex items-center gap-3">
        {item.icon ? (
          <Icon
            name={item.icon}
            size={16}
            className="shrink-0 text-[color:var(--color-label)]"
            aria-hidden
          />
        ) : null}
        <span
          className="h-px min-w-2 flex-1 bg-[color:var(--color-card-border)]"
          aria-hidden="true"
        />
        {item.delta ? (
          <span
            className={cn(
              'inline-flex shrink-0 items-center gap-0.5 text-2xs font-semibold',
              down ? 'text-[color:var(--color-danger)]' : 'text-[color:var(--color-label)]',
            )}
          >
            {trendIcon && <Icon name={trendIcon} size={9} aria-hidden />}
            {item.delta}
          </span>
        ) : null}
      </div>

      <span className="mt-[7px] truncate text-2xs font-medium uppercase tracking-[0.6px] text-[color:var(--color-label)]">
        {item.label}
      </span>

      <span className="mt-2 flex items-baseline gap-1">
        <span className="font-[family-name:var(--font-display)] text-[26px] font-bold leading-none tracking-[-0.5px] text-[color:var(--color-text-strong)]">
          {item.value}
        </span>
        {item.unit && (
          <span className="text-xs font-medium text-[color:var(--color-label)]">{item.unit}</span>
        )}
      </span>

      <div className="mt-auto flex flex-col gap-1.5 pt-4">
        {typeof item.progressPct === 'number' ? (
          <div
            aria-hidden
            className="h-1 w-full overflow-hidden rounded-full bg-[color:var(--color-surface-inset)]"
          >
            <div
              className="h-full rounded-full bg-[color:var(--color-primary)]"
              style={{
                width: `${Math.max(0, Math.min(100, item.progressPct))}%`,
              }}
            />
          </div>
        ) : (
          <div aria-hidden className="h-1 w-full" />
        )}
        {item.hint && (
          <span className="truncate text-2xs leading-[15px] text-[color:var(--color-label)]">
            {item.hint}
          </span>
        )}
      </div>
    </div>
  );
}

function KpiCell({
  item,
  first,
  reservaCarril,
}: {
  item: KpiItem;
  first: boolean;
  /** Alguna celda de la banda lleva filete: ésta guarda su sitio aunque no lo pinte. */
  reservaCarril: boolean;
}) {
  const down = item.deltaTone === 'down';
  const trendIcon = item.deltaTone === 'up' ? 'trending' : down ? 'trending-down' : null;
  return (
    <div
      className={cn(
        // `flex-1` reparte el ancho sobrante cuando caben todas; `min-w` es el suelo por
        // debajo del cual la banda prefiere deslizarse a estrujar un rótulo.
        'flex min-w-[148px] flex-1 flex-col gap-0.5 px-3 py-2',
        !first && 'border-[color:var(--color-card-border)] border-l',
      )}
    >
      <span className="truncate text-2xs font-medium uppercase tracking-[0.6px] text-[color:var(--color-label)]">
        {item.label}
      </span>

      <span className="flex items-baseline gap-1">
        <span className="font-[family-name:var(--font-display)] text-xl font-bold leading-none tracking-[-0.3px] text-[color:var(--color-text-strong)]">
          {item.value}
        </span>
        {item.unit && (
          <span className="text-xs font-medium text-[color:var(--color-label)]">{item.unit}</span>
        )}
        {item.delta && (
          <span
            className={cn(
              'ml-auto inline-flex shrink-0 items-center gap-0.5 text-2xs font-semibold',
              down ? 'text-[color:var(--color-danger)]' : 'text-[color:var(--color-label)]',
            )}
          >
            {trendIcon && <Icon name={trendIcon} size={10} aria-hidden />}
            {item.delta}
          </span>
        )}
      </span>

      {(typeof item.progressPct === 'number' || reservaCarril || item.hint) && (
        <div className="mt-0.5 flex flex-col gap-1">
          {typeof item.progressPct === 'number' ? (
            <div
              aria-hidden
              className="h-[2px] w-full overflow-hidden rounded-full bg-[color:var(--color-surface-inset)]"
            >
              <div
                className="h-full rounded-full bg-[color:var(--color-primary)]"
                style={{
                  width: `${Math.max(0, Math.min(100, item.progressPct))}%`,
                }}
              />
            </div>
          ) : (
            reservaCarril && <div aria-hidden className="h-[2px] w-full" />
          )}
          {item.hint && (
            <span className="truncate text-2xs leading-[13px] text-[color:var(--color-label)]">
              {item.hint}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
