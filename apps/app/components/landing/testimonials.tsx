// CMP-R001.C001-LND-Testimonials — réplica fiel del Figma 11145:289 (Sec-Testimonios).
// bg-[var(--color-bg)] · gap-36 · py-80 px-48 (responsive) · centered.
// head: eyecatch "TESTIMONIOS" 13px tracking-2px faint + H2 38px extrabold tracking-tight.
// body Figma: 2 cols — featured card (w-640, Carlos López, métrica −6 h/semana) +
// col derecha con 2 cards apiladas (María García, Laura Martínez).
// Responsive §5.1: 1 col → 3 cols en lg (featured ocupa la 1ª columna ancha).
// Mapeo color: lima #cf0 (comilla) → --color-primary; olive #7d9f00/#5c7300 (estrellas/unit)
// → --color-primary-deep; badge #f7ffd5 → --color-primary-soft; avatares neutros #26292d/#454a52
// → --color-text-strong (no son verdes, son carbón) sobre --color-surface.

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

function Stars({ size = 'base' }: { size?: 'base' | 'sm' }) {
  return (
    <span
      className={`font-semibold leading-none tracking-[1px] text-[var(--color-primary-deep)] ${
        size === 'base' ? 'text-base' : 'text-sm'
      }`}
      aria-label="5 de 5 estrellas"
    >
      {STARS}
    </span>
  );
}

function Avatar({ initials, size = 38 }: { initials: string; size?: 38 | 52 }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full bg-[var(--color-text-strong)] font-[family-name:var(--font-display)] font-semibold text-[var(--color-surface)] ${
        size === 52 ? 'h-[52px] w-[52px] text-base' : 'h-[38px] w-[38px] text-sm'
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
      className="flex w-full flex-col items-center gap-9 bg-[var(--color-bg)] px-6 py-20 md:px-12 lg:px-20"
      data-component-id="CMP-R001.C001-LND-Testimonials"
      data-figma-node="11145:289"
    >
      <header className="flex w-full max-w-[1184px] flex-col items-center gap-3 text-center">
        <span className="text-sm font-semibold uppercase tracking-[2px] text-[var(--color-text-faint)]">
          Testimonios
        </span>
        <h2 className="w-full font-[family-name:var(--font-display)] text-4xl font-extrabold leading-tight tracking-[-0.02em] text-[color:var(--color-text-strong)]">
          Lo que dicen quienes ya entrenan.
        </h2>
      </header>

      <div className="grid w-full max-w-[1184px] grid-cols-1 items-start gap-6 lg:grid-cols-3">
        {/* Featured testimonial — ocupa 2 columnas en lg para replicar w-640 del Figma */}
        <figure className="flex w-full flex-col gap-[18px] rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-7 shadow-[var(--shadow-md)] sm:p-9 lg:col-span-2">
          <span
            className="font-[family-name:var(--font-display)] text-6xl font-extrabold leading-none text-[var(--color-primary)]"
            aria-hidden="true"
          >
            “
          </span>
          <blockquote className="w-full text-2xl font-medium leading-[1.45] text-[color:var(--color-text-strong)]">
            {FEATURED.quote}
          </blockquote>
          <Stars />
          <figcaption className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <span className="flex items-center gap-3.5">
              <Avatar initials={FEATURED.initials} size={52} />
              <span className="flex flex-col gap-0.5">
                <span className="font-[family-name:var(--font-display)] text-lg font-semibold text-[color:var(--color-text-strong)]">
                  {FEATURED.author}
                </span>
                <span className="text-base text-[var(--color-text-muted)]">{FEATURED.role}</span>
              </span>
            </span>
            <span className="flex flex-col items-center justify-center rounded-[var(--radius-lg)] bg-[var(--color-primary-soft)] px-3.5 py-2">
              <span className="font-[family-name:var(--font-display)] text-lg font-extrabold leading-tight text-[color:var(--color-text-strong)]">
                {FEATURED.metricValue}
              </span>
              <span className="text-2xs font-semibold text-[var(--color-primary-deep)]">
                {FEATURED.metricUnit}
              </span>
            </span>
          </figcaption>
        </figure>

        {/* Secondary testimonials — columna derecha apilada */}
        <div className="flex w-full flex-col gap-5">
          {SECONDARY.map((t) => (
            <figure
              key={t.author}
              className="flex w-full flex-1 flex-col gap-3 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-[22px]"
            >
              <Stars size="sm" />
              <blockquote className="w-full text-md leading-[1.55] text-[color:var(--color-text)]">
                {t.quote}
              </blockquote>
              <figcaption className="flex items-center gap-2.5">
                <Avatar initials={t.initials} />
                <span className="flex flex-col">
                  <span className="font-[family-name:var(--font-display)] text-base font-semibold text-[color:var(--color-text-strong)]">
                    {t.author}
                  </span>
                  <span className="text-xs text-[var(--color-text-muted)]">{t.role}</span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
