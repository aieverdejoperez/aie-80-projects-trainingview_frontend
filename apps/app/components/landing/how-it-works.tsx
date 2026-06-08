// CMP-R001.C001-LND-HowItWorks — réplica fiel del Figma "Sec-Como" (node 11241:289).
// h=433 · 3 pasos en fila (1184px / 3 cols, gap 24). Cada paso: regla superior (divider),
// fila con número grande gris (font-display) + chip lima 40×40 con icono, título 20px, desc 16px.
// Header centrado: eyebrow chip lima + H2 display. Solo tokens.

import { Icon, type IconName } from '@/shared/ui';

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
    <section
      className="flex flex-col items-center gap-16 bg-[var(--color-bg)] px-6 py-[120px] md:px-12 lg:px-20"
      id="como-funciona"
      data-component-id="CMP-R001.C001-LND-HowItWorks"
      data-figma-node="11241:289"
    >
      <header className="flex w-full max-w-[1184px] flex-col items-center gap-3 text-center">
        <span className="text-2xs font-bold uppercase tracking-[0.12em] text-[var(--color-text-faint)]">
          Cómo funciona
        </span>
        <h2 className="w-full font-[family-name:var(--font-display)] text-5xl font-bold leading-[46px] text-[color:var(--color-text-strong)]">
          Empieza en tres pasos.
        </h2>
      </header>

      <div className="grid w-full max-w-[1184px] grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {STEPS.map((step, idx) => (
          <article
            key={step.number}
            className="flex flex-col gap-4 border-t border-[var(--color-border)] pt-6 motion-safe:tv-fade-up"
            style={{ animationDelay: `${idx * 60}ms` }}
          >
            <div className="flex items-center justify-between gap-4">
              <span
                className="font-[family-name:var(--font-display)] text-4xl font-bold leading-none text-[color:var(--color-text-faint)]"
                aria-hidden="true"
              >
                {step.number}
              </span>
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-accent-soft)]"
                aria-hidden="true"
              >
                <Icon
                  name={step.icon}
                  size={20}
                  className="text-[color:var(--color-text-strong)]"
                />
              </span>
            </div>
            <h3 className="text-xl font-bold text-[color:var(--color-text-strong)]">
              {step.title}
            </h3>
            <p className="text-base leading-normal text-[var(--color-text-muted)]">{step.desc}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
