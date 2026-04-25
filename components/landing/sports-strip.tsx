import type { CSSProperties } from 'react';
import type { IconName } from '@/components/ui/icon';
import { Icon } from '@/components/ui/icon';

// CMP-R001.C001-LND-SportsStrip — 8 deportes con sport tints invariantes.
// Layout asimétrico: 4 deportes primarios (cards altas) + 4 secundarios (chips compactos)
// para crear jerarquía y romper grid-cols-8 uniforme (anti identical-card-grid).

interface Sport {
  name: string;
  icon: IconName | string;
  tone: string;
  meta: string;
}

const PRIMARY: Sport[] = [
  { name: 'Running', icon: 'perf', tone: 'var(--color-sport-running)', meta: 'Pace · zonas FC · cadencia' },
  { name: 'Ciclismo', icon: 'route', tone: 'var(--color-sport-cycling)', meta: 'Power · NP · TSS · FTP' },
  { name: 'Natación', icon: 'stream', tone: 'var(--color-sport-swimming)', meta: 'Pace 100m · estilos · SWOLF' },
  { name: 'Triatlón', icon: 'trophy', tone: 'var(--color-sport-triathlon)', meta: 'Multi-disciplina · transiciones' },
];

const SECONDARY: Sport[] = [
  { name: 'Trail', icon: 'mountain', tone: 'var(--color-sport-trail)', meta: 'Desnivel · GAP' },
  { name: 'Fuerza', icon: 'session', tone: 'var(--color-sport-strength)', meta: 'RM · series · volumen' },
  { name: 'Yoga', icon: 'leaf', tone: 'var(--color-sport-yoga)', meta: 'Flow · respiración' },
  { name: 'Escalada', icon: 'mountain', tone: 'var(--color-sport-climbing)', meta: 'Grados · vías · top' },
];

export function SportsStrip() {
  return (
    <section
      className="border-b border-[color:var(--color-border)] bg-[color:var(--color-surface)] py-16"
      id="deportes"
      data-component-id="CMP-R001.C001-LND-SportsStrip"
      aria-label="Deportes soportados"
    >
      <div className="mx-auto max-w-[1280px] px-14">
        <div className="mb-10 flex items-end justify-between gap-6">
          <div className="flex flex-col gap-2">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-primary)]">
              8 deportes al lanzamiento
            </span>
            <h2
              className="max-w-[36ch] font-[family-name:var(--font-display)] text-[28px] font-bold leading-[1.15] tracking-[-0.02em] text-[color:var(--color-text-strong)]"
              style={{ textTransform: 'var(--display-transform)' as 'none' }}
            >
              Modelo de datos unificado, perfiles independientes por deporte.
            </h2>
          </div>
          <p className="hidden max-w-[28ch] text-right text-[13px] leading-[1.55] text-[color:var(--color-text-muted)] md:block">
            Cada disciplina con sus zonas, sus métricas y su lenguaje técnico. Cambia de deporte
            sin perder histórico.
          </p>
        </div>

        <ul className="grid grid-cols-4 gap-4">
          {PRIMARY.map((s) => (
            <li
              key={s.name}
              className="group flex flex-col gap-3 rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 transition-[transform,border-color] duration-200 ease-out hover:-translate-y-0.5 hover:border-[color:var(--color-border)]"
              style={{ ['--sport-tone' as string]: s.tone } as CSSProperties}
            >
              <span
                className="flex h-12 w-12 items-center justify-center rounded-[var(--radius-md)]"
                style={{
                  background: `color-mix(in oklch, ${s.tone} 16%, transparent)`,
                  color: s.tone,
                }}
              >
                <Icon name={s.icon} size={22} />
              </span>
              <div className="flex flex-col gap-1">
                <span className="text-[16px] font-semibold tracking-[-0.012em] text-[color:var(--color-text-strong)]">
                  {s.name}
                </span>
                <span className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-[color:var(--color-text-faint)]">
                  {s.meta}
                </span>
              </div>
            </li>
          ))}
        </ul>

        <ul className="mt-3 grid grid-cols-4 gap-3">
          {SECONDARY.map((s) => (
            <li
              key={s.name}
              className="group flex items-center gap-3 rounded-[var(--radius-md)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-4 py-3 transition-colors duration-150 ease-out hover:border-[color:var(--color-border)]"
            >
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)]"
                style={{
                  background: `color-mix(in oklch, ${s.tone} 14%, transparent)`,
                  color: s.tone,
                }}
              >
                <Icon name={s.icon} size={16} />
              </span>
              <span className="flex flex-col">
                <span className="text-[13.5px] font-semibold text-[color:var(--color-text-strong)]">
                  {s.name}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[color:var(--color-text-faint)]">
                  {s.meta}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
