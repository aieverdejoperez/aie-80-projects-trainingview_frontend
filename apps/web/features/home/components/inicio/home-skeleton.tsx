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

/** Token de color por zona de intensidad (rampa real de theme.css). */
const ZONE_COLOR = (z: number) => `var(--color-zone-${z})`;

// ─── Skeleton ─────────────────────────────────────────────────────────────

export function HomeSkeleton() {
  const box =
    'animate-pulse rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]';
  return (
    <div className="flex w-full flex-col gap-5">
      <div className={cn(box, 'h-[47px]')} />
      <div className={cn(box, 'h-[55px]')} />
      {/* Mismo alto y misma forma que la banda de verdad —UN bloque, no cinco— porque un
          esqueleto de otra silueta provoca un salto de layout al resolver la query. */}
      <div className={cn(box, 'h-[66px] rounded-[var(--radius-lg)]')} />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,898fr)_446fr]">
        <div className="flex flex-col gap-5">
          {[248, 280, 192].map((h) => (
            <div key={h} className={box} style={{ height: h }} />
          ))}
        </div>
        <div className="flex flex-col gap-5">
          {[419, 203].map((h) => (
            <div key={h} className={box} style={{ height: h }} />
          ))}
        </div>
      </div>
    </div>
  );
}
