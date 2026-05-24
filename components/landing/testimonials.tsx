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
      className="flex h-[520px] flex-col items-center gap-[48px] bg-[var(--color-surface)] px-[80px] py-[96px]"
      data-component-id="CMP-R001.C001-LND-Testimonials"
      data-figma-node="8458:193"
    >
      <h2 className="text-[32px] font-bold text-[var(--color-primary)]">
        Lo que dicen los pioneros de la beta
      </h2>

      <div className="flex h-[260px] w-[1280px] gap-[24px]">
        {QUOTES.map((q) => (
          <figure
            key={q.author}
            className="flex h-[260px] w-[410px] flex-col gap-[16px] rounded-[var(--radius-xl)] bg-[var(--color-bg)] p-[28px]"
          >
            <span
              className="text-[14px] font-bold text-[var(--color-warn)]"
              aria-label="5 de 5 estrellas"
            >
              ★ ★ ★ ★ ★
            </span>
            <blockquote className="h-[84px] w-[354px] text-[14px] leading-[1.55] text-[var(--color-text-strong)]">
              {q.quote}
            </blockquote>
            <figcaption className="flex items-center gap-[12px]">
              <span
                className="h-[40px] w-[40px] rounded-[20px] bg-[var(--color-primary)]"
                aria-hidden="true"
              />
              <span className="flex flex-col">
                <span className="text-[13px] font-bold text-[var(--color-primary)]">
                  {q.author}
                </span>
                <span className="text-[12px] text-[var(--color-text-muted)]">{q.role}</span>
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
