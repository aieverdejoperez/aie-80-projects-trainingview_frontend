// CMP-R001.C001-LND-SportsStrip — réplica fiel del Figma 13724:6174 (Sec-Deportes).
// Banda-card (1184×188) sobre fondo de superficie: a la izquierda intro (title 2 líneas
// 28px bold navy + sub 15px muted), a la derecha tira de 8 tiles cuadradas (84×84):
// icono de línea 28px + nombre 12px semibold navy. Responsive: en móvil la card apila
// intro arriba y los tiles en grid auto-fit; en lg+ intro | tiles en fila.

import {
  Activity,
  Bike,
  Dumbbell,
  Flower2,
  Footprints,
  type LucideIcon,
  Mountain,
  Snowflake,
  Waves,
} from 'lucide-react';

const SPORTS: ReadonlyArray<{ icon: LucideIcon; name: string }> = [
  { icon: Footprints, name: 'Running' },
  { icon: Bike, name: 'Ciclismo' },
  { icon: Waves, name: 'Natación' },
  { icon: Dumbbell, name: 'Fuerza' },
  { icon: Mountain, name: 'Trail' },
  { icon: Flower2, name: 'Yoga' },
  { icon: Activity, name: 'CrossFit' },
  { icon: Snowflake, name: 'Esquí' },
];

export function SportsStrip() {
  return (
    <section
      className="flex flex-col items-center bg-[var(--color-surface)] px-6 py-8 md:px-12 lg:px-20"
      id="deportes"
      data-component-id="CMP-R001.C001-LND-SportsStrip"
      data-figma-node="13724:6174"
      aria-label="Deportes soportados"
    >
      <div className="flex w-full max-w-[1280px] flex-col items-start gap-8 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-bg)] p-8 md:p-12 lg:flex-row lg:items-center lg:justify-between lg:gap-12">
        <div className="flex w-full max-w-[300px] flex-col gap-3">
          <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold leading-tight text-[color:var(--color-text-strong)]">
            8 disciplinas,
            <br />
            un mismo lenguaje
          </h2>
          <p className="text-md leading-normal text-[var(--color-text-muted)]">
            Iconografía y métricas consistentes para cada deporte.
          </p>
        </div>

        <ul className="flex flex-wrap items-center justify-center gap-2.5 lg:flex-nowrap">
          {SPORTS.map((sport) => {
            const SportIcon = sport.icon;
            return (
              <li
                key={sport.name}
                className="flex h-[84px] w-[84px] shrink-0 flex-col items-center justify-center gap-2.5 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)]"
              >
                <SportIcon
                  size={28}
                  strokeWidth={1.75}
                  className="text-[color:var(--color-text-strong)]"
                  aria-hidden="true"
                />
                <span className="text-xs font-semibold text-[color:var(--color-text-strong)]">
                  {sport.name}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
