import { Icon } from '@/components/ui/icon';

// CMP-R001.C001-LND-Testimonials — pioneers de la beta. 1 destacado + 2 estándar (asimetría intencional).

const QUOTES = [
  {
    quote:
      'SIKU AI me ahorra literalmente horas cada semana generando sesiones para mis 23 atletas. La integración con Garmin es impecable y los contratos en Train-Link cierran el círculo.',
    author: 'Sergi M.',
    role: 'Coach de running',
    detail: '23 atletas activos · 6 meses en beta',
    featured: true,
  },
  {
    quote:
      'Por fin no tengo que saltar entre tres apps. Calendario, datos y chat con mi fisio en un mismo sitio.',
    author: 'Laura S.',
    role: 'Nadadora máster',
    detail: 'Club BCN',
  },
  {
    quote:
      'Hemos pasado de Excel + WhatsApp + Calendar a una sola herramienta. Reporting agregado real.',
    author: 'Club Náutico Levante',
    role: 'Gestor multi-equipo',
    detail: '4 equipos · 87 deportistas',
  },
];

export function Testimonials() {
  return (
    <section
      className="bg-[color:var(--color-surface-muted)] py-28"
      data-component-id="CMP-R001.C001-LND-Testimonials"
    >
      <div className="mx-auto max-w-[1280px] px-14">
        <div className="mb-14 flex items-end justify-between gap-6">
          <div className="flex flex-col gap-3">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-primary)]">
              Pioneros de la beta
            </span>
            <h2
              className="max-w-[28ch] font-[family-name:var(--font-display)] text-[44px] font-bold leading-[1.05] tracking-[-0.025em] text-[color:var(--color-text-strong)]"
              style={{ textTransform: 'var(--display-transform)' as 'none' }}
            >
              Lo que dicen quienes ya entrenan con TrainingView.
            </h2>
          </div>
          <div className="flex shrink-0 items-center gap-3 rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-5 py-3">
            <span className="flex items-center gap-0.5 text-[color:var(--color-warn)]">
              {Array.from({ length: 5 }).map((_, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: static rating
                <span key={i} aria-hidden="true">
                  ★
                </span>
              ))}
            </span>
            <span className="flex flex-col">
              <span className="font-[family-name:var(--font-display)] text-[16px] font-bold leading-none text-[color:var(--color-text-strong)]">
                4,8 / 5
              </span>
              <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[color:var(--color-text-faint)]">
                +1.200 pioneros
              </span>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-12 gap-5">
          {QUOTES.map((q) => (
            <figure
              key={q.author}
              className={`${q.featured ? 'col-span-6' : 'col-span-3'} flex flex-col gap-5 rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] ${q.featured ? 'p-8' : 'p-6'}`}
            >
              <Icon
                name="quote"
                size={22}
                className="text-[color:var(--color-primary)]/70"
              />
              <blockquote
                className={`${q.featured ? 'text-[18px] leading-[1.5]' : 'text-[14.5px] leading-[1.6]'} max-w-[68ch] text-[color:var(--color-text)]`}
              >
                {q.quote}
              </blockquote>
              <figcaption className="mt-auto flex items-center gap-3 border-t border-[color:var(--color-border-soft)] pt-4">
                <span
                  className="flex h-10 w-10 items-center justify-center rounded-full text-[12px] font-bold text-white"
                  style={{ background: 'linear-gradient(135deg, var(--color-primary), var(--color-primary-deep))' }}
                  aria-hidden="true"
                >
                  {q.author
                    .split(' ')
                    .map((w) => w[0])
                    .join('')
                    .slice(0, 2)}
                </span>
                <span className="flex flex-col">
                  <span className="text-[13.5px] font-semibold text-[color:var(--color-text-strong)]">
                    {q.author}
                  </span>
                  <span className="text-[12px] text-[color:var(--color-text-muted)]">
                    {q.role} · {q.detail}
                  </span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
