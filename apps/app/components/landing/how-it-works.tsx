// CMP-R001.C001-LND-HowItWorks — mismo lenguaje visual que features.tsx.
// Sección "Cómo funciona": chip + H2 display + subhead, grid de 3 pasos.
// Card: bg-[var(--color-surface)] border var(--color-border) rounded-xl p-8.
// Número grande en font-display acentuado con var(--color-primary).

const STEPS = [
  {
    number: '01',
    title: 'Conecta',
    desc: 'Vincula Garmin, Strava y tus dispositivos. Importamos tu historial automáticamente.',
  },
  {
    number: '02',
    title: 'Planifica',
    desc: 'SIKU AI crea tu plan personalizado según tu deporte, nivel y objetivos.',
  },
  {
    number: '03',
    title: 'Mejora',
    desc: 'Analiza cada sesión y ajusta con datos: carga, zonas, progreso.',
  },
];

export function HowItWorks() {
  return (
    <section
      className="flex flex-col items-center gap-16 bg-[var(--color-bg)] px-6 py-[120px] md:px-12 lg:px-20"
      id="como-funciona"
      data-component-id="CMP-R001.C001-LND-HowItWorks"
    >
      <header className="flex max-w-[880px] flex-col items-center gap-4">
        <span className="inline-flex items-center justify-center rounded-full bg-[var(--color-accent)] px-3 py-1 text-2xs font-bold text-[var(--color-primary-deep)]">
          CÓMO FUNCIONA
        </span>
        <h2 className="text-center font-[family-name:var(--font-display)] text-5xl font-bold leading-[52px] text-[color:var(--color-text-strong)]">
          Empieza en tres pasos.
        </h2>
      </header>

      <div className="flex w-full max-w-[1280px] flex-col gap-6 md:flex-row">
        {STEPS.map((step, idx) => (
          <article
            key={step.number}
            className="flex flex-1 flex-col gap-3 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 motion-safe:tv-fade-up"
            style={{ animationDelay: `${idx * 60}ms` }}
          >
            <span
              className="font-[family-name:var(--font-display)] text-6xl font-bold leading-none text-[color:var(--color-primary)]"
              aria-hidden="true"
            >
              {step.number}
            </span>
            <h3 className="text-xl font-bold text-[color:var(--color-text-strong)]">
              {step.title}
            </h3>
            <p className="text-base leading-normal text-[var(--color-text)]">{step.desc}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
