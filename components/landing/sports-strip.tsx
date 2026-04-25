import type { CSSProperties } from 'react';
import type { IconName } from '@/components/ui/icon';
import { Icon } from '@/components/ui/icon';

// CMP-R001.C001-LND-SportsStrip — 8 deportes con sport tints invariantes (CSS vars).

const SPORTS: { name: string; icon: IconName | string; tone: string }[] = [
  { name: 'Natación', icon: 'stream', tone: 'var(--color-sport-swimming)' },
  { name: 'Ciclismo', icon: 'route', tone: 'var(--color-sport-cycling)' },
  { name: 'Running', icon: 'perf', tone: 'var(--color-sport-running)' },
  { name: 'Triatlón', icon: 'trophy', tone: 'var(--color-sport-triathlon)' },
  { name: 'Trail', icon: 'mountain', tone: 'var(--color-sport-trail)' },
  { name: 'Fuerza', icon: 'session', tone: 'var(--color-sport-strength)' },
  { name: 'Yoga', icon: 'leaf', tone: 'var(--color-sport-yoga)' },
  { name: 'Escalada', icon: 'mountain', tone: 'var(--color-sport-climbing)' },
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
        <div className="mb-8 flex flex-col items-center gap-2 text-center">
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

        <ul className="grid grid-cols-8 gap-3">
          {SPORTS.map((s) => (
            <li
              key={s.name}
              className="group flex flex-col items-center gap-2 rounded-[var(--radius-lg)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-3 py-4 transition-[transform,border-color] duration-200 ease-out hover:-translate-y-0.5 hover:border-[color:var(--color-border)]"
              style={{ ['--sport-tone' as string]: s.tone } as CSSProperties}
            >
              <span
                className="flex h-10 w-10 items-center justify-center rounded-full"
                style={{
                  background: `color-mix(in oklch, ${s.tone} 14%, transparent)`,
                  color: s.tone,
                }}
              >
                <Icon name={s.icon} size={18} />
              </span>
              <span className="text-[12.5px] font-semibold text-[color:var(--color-text-strong)]">
                {s.name}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
