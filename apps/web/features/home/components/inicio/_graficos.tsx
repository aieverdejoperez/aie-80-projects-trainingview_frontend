// Las piezas del inicio que DIBUJAN, separadas de las que maquetan.
//
// Salen de `_piezas.tsx`, que con las quince juntas se iba a 490 líneas — por encima del
// límite de 400 del proyecto, que es justo lo que este refactor venía a arreglar. Y la
// separación no es sólo por tamaño: una barra o un anillo se tocan por motivos distintos
// que una tarjeta o un rótulo.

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
import { cn } from '@/lib/utils/cn';

/** CTA lima (acción principal) y CTA de contorno (secundaria). */
const CTA =
  'inline-flex h-[35px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 text-xs font-bold transition-opacity';
export const CTA_PRIMARY = `${CTA} bg-[color:var(--color-primary)] text-[var(--color-on-primary)] hover:opacity-90`;
export const CTA_GHOST = `${CTA} border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)]`;

/**
 * El siku-service devuelve a veces una frase entera como `ctaWhy` en vez de una
 * etiqueta ("Tu Readiness está en -13, zona de fatiga moderada — …"). Metida en un botón
 * revienta la barra, así que por encima de este largo el botón usa la etiqueta corta
 * del diseño y la frase baja al detalle desplegable, donde sí se lee.
 */
export const LONG_CTA = 22;

/** Token de color por zona de intensidad (rampa real de theme.css). */
const ZONE_COLOR = (z: number) => `var(--color-zone-${z})`;

// ─── Piezas compartidas ───────────────────────────────────────────────────

/** Tarjeta base: blanca, radio 16, borde divisor, padding 18. */
/**
 * Tarjeta de un widget que todavia no tiene datos.
 *
 * Usa el MISMO `Card` y la MISMA `CardHeader` que la version llena, asi que cuando llega
 * el primer dato la tarjeta no salta de sitio ni cambia de ancho: solo se le cae el
 * interior. Sin esto, el home se reorganizaria entero en cuanto el usuario registra su
 * primera sesion.
 */

/** Barra de progreso de 4px. La lima aquí SÍ: es avance hacia un objetivo. */

/** Barra de progreso de 4px. La lima aquí SÍ: es avance hacia un objetivo. */
export function Bar({ pct, className }: { pct: number; className?: string }) {
  return (
    <span
      className={cn(
        'block h-1 w-full overflow-hidden rounded-full bg-[color:var(--color-surface-inset)]',
        className,
      )}
    >
      <span
        className="block h-full rounded-full bg-[color:var(--color-primary)]"
        style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
      />
    </span>
  );
}

/** Mini-onda de barras (4px de ancho, como en el Figma). */

/** Mini-onda de barras (4px de ancho, como en el Figma). */
export function Sparkbars({ values, className }: { values: number[]; className?: string }) {
  const max = Math.max(...values, 1);
  return (
    <span className={cn('items-end justify-between gap-[3px]', className)} aria-hidden="true">
      {values.map((v, i) => (
        <span
          key={String(i)}
          className="w-[4px] rounded-full bg-[color:var(--color-border)]"
          style={{ height: `${Math.max(15, (v / max) * 100)}%` }}
        />
      ))}
    </span>
  );
}

// ─── Esta semana (446×419) ────────────────────────────────────────────────

/**
 * «Esta semana» — nodo 19681:28506.
 *
 * Se EXPORTA sólo para poder probarla. Es la pieza que más veces ha vuelto por estar mal, y
 * sin exportarla la única forma de comprobarla era montar el home entero con sus consultas:
 * una prueba que se rompe por cosas que no son esta tarjeta no protege esta tarjeta. No se
 * usa desde ningún otro sitio.
 */

// ─── Banda inferior ───────────────────────────────────────────────────────

// ─── Gráficos ─────────────────────────────────────────────────────────────

export function ProgressRing({ pct, size = 30 }: { pct: number; size?: number }) {
  const stroke = 4.5;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="var(--color-surface-inset)"
        strokeWidth={stroke}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="var(--color-text-strong)"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={`${(c * Math.min(100, Math.max(0, pct))) / 100} ${c}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
    </svg>
  );
}

export function TridimensionalLoadChart({
  neuromuscular,
  cardiovascular,
  metabolic,
}: {
  neuromuscular: number[];
  cardiovascular: number[];
  metabolic: number[];
}) {
  const all = [...neuromuscular, ...cardiovascular, ...metabolic];
  const min = Math.min(...all);
  const max = Math.max(...all, min + 1);
  const map = (vals: number[]) =>
    vals
      .map((v, i) => {
        const x = (i / Math.max(1, vals.length - 1)) * 100;
        const y = 92 - ((v - min) / (max - min)) * 84;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  return (
    <svg
      className="h-[110px] w-full"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <polyline
        points={map(neuromuscular)}
        fill="none"
        stroke="var(--color-lime-500)"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <polyline
        points={map(cardiovascular)}
        fill="none"
        stroke="var(--color-amber-600)"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <polyline
        points={map(metabolic)}
        fill="none"
        stroke="var(--color-blue-500)"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────
