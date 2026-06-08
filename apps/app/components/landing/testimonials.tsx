// CMP-R001.C001-LND-Testimonials — réplica fiel del Figma 11145:289 (Sec-Testimonios).
// h=651 · bg-[var(--color-bg)] · py-80 px-80 · centered.
// head: eyecatch "TESTIMONIOS" 12px tracking uppercase muted + H2 36px bold.
// body: 2 cols (lg) — featured card (Carlos López, con métrica −6 h/semana) + col derecha
// con 2 cards apiladas (María García, Laura Martínez). Estrellas en lima-deep.

const STARS = '★★★★★';

const FEATURED = {
  quote:
    'Gestionar 30 atletas nunca fue tan fácil. El dashboard de coach y la planificación con SIKU me ahorran horas cada semana — ahora dedico ese tiempo a entrenar mejor a mi gente.',
  author: 'Carlos López',
  role: 'Coach Profesional · 30 atletas',
  initials: 'CL',
  metricValue: '−6 h',
  metricUnit: '/ semana',
};

const SECONDARY = [
  {
    quote:
      '“Natación, ciclismo y running por fin en un solo lugar. La IA de SIKU es de otro nivel.”',
    author: 'María García',
    role: 'Triatleta Amateur',
    initials: 'MG',
  },
  {
    quote: '“La sincronización con Garmin es perfecta. Mis zonas y potencia, al instante.”',
    author: 'Laura Martínez',
    role: 'Ciclista de Ruta',
    initials: 'LM',
  },
];

function Stars() {
  return (
    <span
      className="text-base font-bold leading-none text-[var(--color-primary-deep)]"
      aria-label="5 de 5 estrellas"
    >
      {STARS}
    </span>
  );
}

function Avatar({ initials, size = 38 }: { initials: string; size?: 38 | 52 }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-deep)] font-bold text-[var(--color-on-primary)] ${
        size === 52 ? 'h-[52px] w-[52px] text-sm' : 'h-[38px] w-[38px] text-xs'
      }`}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

export function Testimonials() {
  return (
    <section
      className="flex w-full flex-col items-center gap-12 bg-[var(--color-bg)] px-6 py-20 md:px-12 lg:px-20"
      data-component-id="CMP-R001.C001-LND-Testimonials"
      data-figma-node="11145:289"
    >
      <header className="flex w-full max-w-[1184px] flex-col items-center gap-3 text-center">
        <span className="text-2xs font-bold uppercase tracking-[0.18em] text-[var(--color-text-faint)]">
          Testimonios
        </span>
        <h2 className="w-full font-[family-name:var(--font-display)] text-4xl font-bold leading-tight text-[color:var(--color-text-strong)]">
          Lo que dicen quienes ya entrenan.
        </h2>
      </header>

      <div className="grid w-full max-w-[1184px] grid-cols-1 gap-6 lg:grid-cols-[640px_1fr]">
        {/* Featured testimonial */}
        <figure className="flex w-full flex-col gap-6 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 sm:p-9">
          <span
            className="font-[family-name:var(--font-display)] text-4xl font-bold leading-none text-[var(--color-primary-deep)]"
            aria-hidden="true"
          >
            “
          </span>
          <blockquote className="w-full text-xl leading-relaxed text-[color:var(--color-text-strong)]">
            {FEATURED.quote}
          </blockquote>
          <Stars />
          <figcaption className="flex flex-wrap items-center justify-between gap-4">
            <span className="flex items-center gap-3.5">
              <Avatar initials={FEATURED.initials} size={52} />
              <span className="flex flex-col">
                <span className="text-base font-bold text-[color:var(--color-text-strong)]">
                  {FEATURED.author}
                </span>
                <span className="text-sm text-[var(--color-text-faint)]">{FEATURED.role}</span>
              </span>
            </span>
            <span className="flex flex-col items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary-soft)] px-4 py-2">
              <span className="text-base font-bold leading-tight text-[color:var(--color-text-strong)]">
                {FEATURED.metricValue}
              </span>
              <span className="text-2xs font-medium text-[var(--color-text-muted)]">
                {FEATURED.metricUnit}
              </span>
            </span>
          </figcaption>
        </figure>

        {/* Secondary testimonials */}
        <div className="flex w-full flex-col gap-6">
          {SECONDARY.map((t) => (
            <figure
              key={t.author}
              className="flex w-full flex-1 flex-col gap-3.5 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6"
            >
              <Stars />
              <blockquote className="w-full text-base leading-relaxed text-[color:var(--color-text-strong)]">
                {t.quote}
              </blockquote>
              <figcaption className="flex items-center gap-3">
                <Avatar initials={t.initials} />
                <span className="flex flex-col">
                  <span className="text-sm font-bold text-[color:var(--color-text-strong)]">
                    {t.author}
                  </span>
                  <span className="text-xs text-[var(--color-text-faint)]">{t.role}</span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
