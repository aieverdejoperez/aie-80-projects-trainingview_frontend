// CMP-R001.C001-LND-Stats — réplica fiel del Figma 13960:8424 (Sec-Stats).
// Banda horizontal FINA de 4 KPIs (1280×141, py-36) con borde superior e inferior sobre superficie.
// 4 columnas separadas por divisores verticales. Cada KPI: número display 34px extrabold
// (tracking -0.68px; el 2.º en primary-deep) + label 13px text-muted, centrados.
// Responsive: 2×2 en móvil, 4 en md+.
//
// Mapeo hex → token (Figma generado por AI tiene drift):
//   #ffffff (bg)        → var(--color-surface)
//   #ececea (borders)   → var(--color-border)
//   #1a1c1d (número)    → var(--color-text-strong)
//   #7d9f00 (oliva 2,4M)→ var(--color-primary-deep)  ← DRIFT AI: oliva ilegible → verde de marca
//   #5b5d62 (label)     → var(--color-text-muted)

import { SectionShell } from '@/shared/ui';

const STATS = [
  { value: '+12.000', label: 'Atletas activos', accent: false },
  { value: '2,4M', label: 'Sesiones al mes', accent: true },
  { value: '8', label: 'Deportes', accent: false },
  { value: '99,9%', label: 'Uptime', accent: false },
] as const;

export function Stats() {
  return (
    <SectionShell
      className="border-[var(--color-border)] border-t border-b bg-[var(--color-surface)] py-9"
      innerClassName="grid grid-cols-2 gap-x-0 gap-y-10 md:grid-cols-4 md:gap-y-0"
      data-component-id="CMP-R001.C001-LND-Stats"
      data-figma-node="13960:8424"
    >
      <dl className="contents">
        {STATS.map((stat, idx) => (
          <div
            key={stat.label}
            className={`flex flex-col items-center gap-1 px-6 py-1 text-center ${
              idx > 0 ? 'md:border-l md:border-[var(--color-border)]' : ''
            }`}
          >
            <dt className="sr-only">{stat.label}</dt>
            <dd className="flex flex-col items-center gap-1">
              <span
                className={`font-[family-name:var(--font-display)] text-[34px] font-extrabold leading-none tracking-[-0.68px] ${
                  stat.accent
                    ? 'text-[color:var(--color-primary-deep)]'
                    : 'text-[color:var(--color-text-strong)]'
                }`}
              >
                {stat.value}
              </span>
              <span className="font-[family-name:var(--font-body)] text-[13px] font-medium text-[var(--color-text-muted)]">
                {stat.label}
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </SectionShell>
  );
}
