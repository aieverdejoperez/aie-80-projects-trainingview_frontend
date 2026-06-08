// CMP-R001.C001-LND-HowItWorks — réplica fiel del Figma "Sec-Como" (node 11241:289).
// figma-frame: 11241:289
// Layout Figma: section px-48 py-80, gap-40, fondo bg. Header centrado (eyebrow 13px/track-2px +
// H2 display 38px/track--0.76). Fila de 3 pasos (flex-1, gap-24). Cada paso: border-top 2px,
// pt-22, gap-14; fila número 30px gris claro + chip lima 40×40 radius-10 con icono 20; título 19px
// semibold; desc 15px line-1.55. Solo tokens de marca; el lima translúcido (rgba(204,255,0,.18))
// se reproduce con color-mix sobre --color-primary.

import { Icon, type IconName, SectionHeader, SectionShell } from '@/shared/ui';

const STEPS: { number: string; icon: IconName; title: string; desc: string }[] = [
  {
    number: '01',
    icon: 'link',
    title: 'Conecta',
    desc: 'Vincula Garmin, Strava y tus dispositivos en segundos. Importamos todo tu historial.',
  },
  {
    number: '02',
    icon: 'zap',
    title: 'Planifica',
    desc: 'SIKU AI crea tu plan y lo ajusta a tu calendario, tu nivel y tus objetivos.',
  },
  {
    number: '03',
    icon: 'trending',
    title: 'Mejora',
    desc: 'Analiza cada sesión con métricas reales y progresa semana a semana.',
  },
];

export function HowItWorks() {
  return (
    <SectionShell
      className="bg-[var(--color-bg)]"
      id="como-funciona"
      data-component-id="CMP-R001.C001-LND-HowItWorks"
      data-figma-node="11241:289"
    >
      <SectionHeader eyebrow="Cómo funciona" title="Empieza en tres pasos." />

      <div className="grid w-full grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {STEPS.map((step, idx) => (
          <article
            key={step.number}
            className="flex flex-col gap-3.5 border-t-2 border-[var(--color-border)] pt-[22px] motion-safe:tv-fade-up"
            style={{ animationDelay: `${idx * 60}ms` }}
          >
            <div className="flex items-center justify-between gap-4">
              <span
                className="font-[family-name:var(--font-display)] text-[30px] font-extrabold leading-none tracking-[-0.6px] text-[color:var(--color-text-faint)]"
                aria-hidden="true"
              >
                {step.number}
              </span>
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[color-mix(in_oklch,var(--color-primary)_18%,transparent)]"
                aria-hidden="true"
              >
                <Icon
                  name={step.icon}
                  size={20}
                  className="text-[color:var(--color-text-strong)]"
                />
              </span>
            </div>
            <h3 className="text-[19px] font-semibold text-[color:var(--color-text-strong)]">
              {step.title}
            </h3>
            <p className="text-[15px] leading-[1.55] text-[var(--color-text-muted)]">{step.desc}</p>
          </article>
        ))}
      </div>
    </SectionShell>
  );
}
