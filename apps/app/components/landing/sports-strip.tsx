// CMP-R001.C001-LND-SportsStrip — réplica fiel del Figma 13724:6174 (Sec-Deportes).
// Banda-card sobre superficie: a la izquierda intro (title 2 líneas 27px extrabold +
// sub 14.5px muted, ancho 300px), a la derecha tira de 8 tiles cuadradas (84×84):
// icono de línea 28px + nombre 12px semibold. Responsive: en móvil la card apila intro
// arriba y los tiles en grid flex-wrap; en lg+ intro | tiles en fila.
//
// Mapeo hex → token (Figma generado por AI tiene drift):
//   #fbfbfc (band bg)       → var(--color-bg)
//   #ededee / #e6e6e8 (bord)→ var(--color-border)
//   #1a1c1d (título/nombre) → var(--color-text-strong)
//   #6b6f76 (subtítulo)     → var(--color-text-muted)
//   #ffffff (tile bg)       → var(--color-surface)
//   rounded 28px / 16px     → var(--radius-xl)  (no existe token de 28px → se usa el mayor)
//   shadow 0 6px 20px /.05  → var(--shadow-md)  (sombra suave de marca, nunca hardcode)
//   iconos de deporte (img Figma) → lucide-react (assets del repo, no se inventan)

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

// Orden EXACTO del Figma: Running · Ciclismo · Natación · Fuerza · Trail · Yoga · CrossFit · Esquí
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
      className="flex flex-col items-center bg-[var(--color-surface)] px-6 py-12 md:px-12 md:py-16 lg:px-20"
      id="deportes"
      data-component-id="CMP-R001.C001-LND-SportsStrip"
      data-figma-node="13724:6174"
      aria-label="Deportes soportados"
    >
      <div className="flex w-full max-w-[1280px] flex-col items-start gap-8 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-bg)] p-8 shadow-[var(--shadow-md)] md:p-10 lg:flex-row lg:items-center lg:justify-between lg:gap-12">
        <div className="flex w-full flex-col gap-3 lg:w-[300px] lg:shrink-0">
          <h2 className="font-[family-name:var(--font-display)] text-[27px] font-extrabold leading-[1.12] text-[color:var(--color-text-strong)]">
            8 disciplinas,
            <br />
            un mismo lenguaje
          </h2>
          <p className="font-[family-name:var(--font-body)] text-[14.5px] leading-normal text-[var(--color-text-muted)]">
            Iconografía y métricas consistentes para cada deporte.
          </p>
        </div>

        <ul className="flex flex-wrap items-center justify-center gap-2.5 lg:flex-nowrap">
          {SPORTS.map((sport) => {
            const SportIcon = sport.icon;
            return (
              <li
                key={sport.name}
                className="flex h-[84px] w-[84px] shrink-0 flex-col items-center justify-center gap-2.5 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)]"
              >
                <SportIcon
                  size={28}
                  strokeWidth={1.75}
                  className="text-[color:var(--color-text-strong)]"
                  aria-hidden="true"
                />
                <span className="font-[family-name:var(--font-body)] text-xs font-semibold text-[color:var(--color-text-strong)]">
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
