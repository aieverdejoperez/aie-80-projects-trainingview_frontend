import type { IconName } from '@/components/ui/icon';
import { Icon } from '@/components/ui/icon';

// CMP-R001.C001-LND-SportsStrip — 8 deportes soportados al lanzamiento.

const SPORTS: { name: string; icon: IconName | string; tint: string }[] = [
  { name: 'Running', icon: 'perf', tint: 'rgb(56,187,81)' },
  { name: 'Trail', icon: 'mountain', tint: 'rgb(139,92,246)' },
  { name: 'Ciclismo', icon: 'route', tint: 'rgb(249,115,22)' },
  { name: 'Natación', icon: 'stream', tint: 'rgb(59,130,246)' },
  { name: 'Fuerza', icon: 'session', tint: 'rgb(245,158,11)' },
  { name: 'Yoga', icon: 'leaf', tint: 'rgb(236,72,153)' },
  { name: 'Triatlón', icon: 'trophy', tint: 'rgb(6,182,212)' },
  { name: 'Escalada', icon: 'mountain', tint: 'rgb(20,184,166)' },
];

export function SportsStrip() {
  return (
    <section className="border-b border-[color:var(--color-border)] bg-white py-12" id="deportes">
      <div className="mx-auto max-w-[1280px] px-14">
        <div className="mb-6 text-center">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[color:var(--color-text-faint)]">
            8 deportes soportados al lanzamiento
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {SPORTS.map((s) => (
            <div
              key={s.name}
              className="flex items-center gap-2.5 rounded-full border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-4 py-2.5"
            >
              <span
                className="flex h-6 w-6 items-center justify-center rounded-md"
                style={{ background: `${s.tint}1A`, color: s.tint }}
              >
                <Icon name={s.icon} size={13} />
              </span>
              <span className="text-[13px] font-medium text-[color:var(--color-text)]">
                {s.name}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
