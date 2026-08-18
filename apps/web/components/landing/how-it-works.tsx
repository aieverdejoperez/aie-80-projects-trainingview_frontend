// CMP-R001.C001-LND-HowItWorks — Figma "Sec-Como" (node 13960:8467).
// Actualizado: descripciones más específicas, tiempo de setup explícito.

import { Icon, type IconName, SectionHeader, SectionShell } from '@/shared/ui';

const STEPS: {
  number: string;
  icon: IconName;
  title: string;
  desc: string;
  time: string;
}[] = [
  {
    number: '01',
    icon: 'link',
    title: 'Conecta tus dispositivos',
    desc: 'Vincula Garmin, Strava, Apple Health o Polar en segundos. Importamos tu historial completo — sin exportaciones manuales, sin configurar nada.',
    time: '2 min',
  },
  {
    number: '02',
    icon: 'bot',
    title: 'SIKU analiza tu historial',
    desc: 'SIKU AI lee tus últimos 90 días de entrenamiento, sueño y recuperación. Genera tu plan base ajustado a tu nivel, objetivos y disponibilidad real.',
    time: '1 min',
  },
  {
    number: '03',
    icon: 'trending',
    title: 'Entrena. SIKU ajusta.',
    desc: 'Cada mañana recibes la sesión del día, recalculada según cómo dormiste y cuánta carga llevas. Tu plan nunca envejece — se actualiza contigo.',
    time: 'Cada día',
  },
];

export function HowItWorks() {
  return (
    <SectionShell
      className="bg-[var(--color-surface)]"
      id="como-funciona"
      data-component-id="CMP-R001.C001-LND-HowItWorks"
      data-figma-node="13960:8467"
    >
      <SectionHeader
        eyebrow="Cómo funciona"
        title="De cero a tu primer plan en 5 minutos."
        subtitle="Sin configuración técnica. Sin importar archivos. Solo conecta y entrena."
      />

      <div className="grid w-full grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {STEPS.map((step, idx) => (
          <article
            key={step.number}
            className="flex flex-col gap-3.5 border-t-2 border-[var(--color-border)] pt-[22px] motion-safe:tv-fade-up"
            style={{ animationDelay: `${idx * 60}ms` }}
          >
            <div className="flex w-full items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[var(--color-surface-muted)]"
                  aria-hidden="true"
                >
                  <Icon
                    name={step.icon}
                    size={20}
                    className="text-[color:var(--color-text-strong)]"
                  />
                </span>
                <span className="inline-flex items-center rounded-full bg-[var(--color-primary-soft)] px-2 py-0.5 text-2xs font-semibold text-[var(--color-primary-deep)]">
                  {step.time}
                </span>
              </div>
              <span
                className="font-[family-name:var(--font-display)] text-[30px] font-extrabold leading-none tracking-[-0.6px] text-[color:var(--color-border)]"
                aria-hidden="true"
              >
                {step.number}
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
