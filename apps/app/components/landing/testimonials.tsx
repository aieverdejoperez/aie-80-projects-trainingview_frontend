// CMP-R001.C001-LND-Testimonials — réplica fiel del Figma 8454:6 / 8458:193.
// h=520 · bg-[var(--color-surface)] · py-96 px-80 · gap-48.
// H2 32px bold navy centered + 3 cards 410×260 bg #fbfbf9 rounded-16 p-28: 5★ amber 14px + quote 14px + autor (avatar navy 40 + name 13px bold + role 12px #737373).

const QUOTES = [
  {
    quote:
      '"SIKU AI me ahorra literalmente horas cada semana generando sesiones para mis atletas. La integración con Garmin es impecable."',
    author: 'Carlos M.',
    role: 'Entrenador de Triatlón',
  },
  {
    quote:
      '"Por fin no tengo que saltar entre tres apps. Calendario, datos y chat con mi fisio en un mismo sitio."',
    author: 'Laura S.',
    role: 'Nadadora máster',
  },
  {
    quote:
      '"Hemos pasado de Excel + WhatsApp + Calendar a una sola herramienta. Reporting agregado, comunicación clara."',
    author: 'Club Náutico Levante',
    role: 'Gestor multi-equipo',
  },
];

export function Testimonials() {
  return (
    <section
      className="flex min-h-[520px] flex-col items-center gap-12 bg-[var(--color-surface)] px-6 py-24 md:px-12 lg:px-20"
      data-component-id="CMP-R001.C001-LND-Testimonials"
      data-figma-node="8458:193"
    >
      <h2 className="text-center text-4xl font-bold text-[color:var(--color-text-strong)]">
        Lo que dicen los pioneros de la beta
      </h2>

      <div className="grid w-full max-w-[1280px] grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {QUOTES.map((q) => (
          <figure
            key={q.author}
            className="flex min-h-[260px] w-full flex-col gap-4 rounded-[var(--radius-xl)] bg-[var(--color-bg)] p-7"
          >
            <span
              className="text-base font-bold text-[var(--color-warn)]"
              aria-label="5 de 5 estrellas"
            >
              ★ ★ ★ ★ ★
            </span>
            <blockquote className="w-full text-base leading-normal text-[var(--color-text-strong)]">
              {q.quote}
            </blockquote>
            <figcaption className="flex items-center gap-3">
              <span
                className="h-[40px] w-[40px] rounded-xl bg-[var(--color-primary)]"
                aria-hidden="true"
              />
              <span className="flex flex-col">
                <span className="text-sm font-bold text-[color:var(--color-text-strong)]">
                  {q.author}
                </span>
                <span className="text-xs text-[var(--color-text-muted)]">{q.role}</span>
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
