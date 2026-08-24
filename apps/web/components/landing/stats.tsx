import { DEPORTISTAS_BETA } from '@/lib/data/company';
// CMP-R001.C001-LND-Stats — Figma 13960:8424 (Sec-Stats).
// Actualizado: métricas más técnicas y con contexto.

import { SectionShell } from '@/shared/ui';

const STATS = [
  { value: DEPORTISTAS_BETA, label: 'Atletas activos en beta', accent: false },
  { value: '2,4M', label: 'Sesiones analizadas por SIKU', accent: true },
  { value: '8', label: 'Disciplinas integradas', accent: false },
  { value: '99,9%', label: 'Uptime garantizado SLA', accent: false },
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
                    ? 'text-[var(--color-olive)]'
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
