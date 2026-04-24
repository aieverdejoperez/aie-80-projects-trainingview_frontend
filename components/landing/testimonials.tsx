// CMP-R001.C001-LND-Testimonials — 3 testimonials beta.

const QUOTES = [
  {
    quote:
      'Llevo 15 años en triatlón y esta es la primera plataforma que de verdad entiende el multideporte. TSS por disciplina, zonas por deporte, integración sin fricción.',
    author: 'Marc R.',
    role: 'Triatleta amateur · 6 años de beta',
  },
  {
    quote:
      'Como entrenador, Train-Link me cambió el negocio. Contratos, pagos y reviews dentro de la misma app donde mis atletas entrenan. Antes eran 4 herramientas.',
    author: 'Sergi M.',
    role: 'Coach de running · 23 atletas activos',
  },
  {
    quote:
      'La IA SIKU ajusta mi plan cuando tengo una mala noche. No he visto nada igual. Y la comunidad del club se mueve mucho dentro de la app.',
    author: 'Laura P.',
    role: 'Corredora · Club BCN',
  },
];

export function Testimonials() {
  return (
    <section className="bg-[color:var(--color-surface-muted)] py-24">
      <div className="mx-auto max-w-[1280px] px-14">
        <div className="mb-14 flex flex-col items-center gap-3 text-center">
          <div className="flex items-center gap-1 text-[color:var(--color-warn)]">
            {Array.from({ length: 5 }).map((_, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: static star rating
              <span key={i} className="text-[18px]">
                ★
              </span>
            ))}
          </div>
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[color:var(--color-text-faint)]">
            Lo que dicen los pioneros de la beta
          </span>
        </div>

        <div className="grid grid-cols-3 gap-5">
          {QUOTES.map((q) => (
            <figure
              key={q.author}
              className="flex flex-col gap-5 rounded-2xl border border-[color:var(--color-border)] bg-white p-7"
            >
              <blockquote className="text-[14.5px] leading-[1.6] text-[color:var(--color-text)]">
                "{q.quote}"
              </blockquote>
              <figcaption className="mt-auto flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[rgb(79,99,245)] to-[rgb(56,89,247)] text-[13px] font-bold text-white">
                  {q.author.split(' ').map((w) => w[0]).join('')}
                </span>
                <span className="flex flex-col">
                  <span className="text-[13px] font-semibold text-[color:var(--color-text-strong)]">
                    {q.author}
                  </span>
                  <span className="text-[11.5px] text-[color:var(--color-text-muted)]">
                    {q.role}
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
