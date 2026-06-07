import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';

// CMP-R001.C001-LND-Audiences — réplica fiel del Figma 8454:6 / 8458:164 Segments.
// h=640 · bg #fbfbf9 · py-120 px-80 · gap-48.
// SGH (880×80): H2 36px bold navy + subhead 16px centered.
// SGG (1280×332): 3 cards 410×332 bg-[var(--color-surface)] rounded-20 p-32. Card: icon navy 64×64 + emoji blanco 32px,
// title 24px bold navy, body 14px #404040 (h=84), CTA 346×48 navy text white.

const AUDIENCES = [
  {
    icon: '🏃',
    title: 'Para Deportistas',
    desc: 'Planifica, registra y analiza con SIKU AI. Conecta con entrenadores y comunidad. Multi-deporte.',
    cta: 'Crea tu cuenta gratis  →',
    href: `${ROUTES.auth.signUp()}?intent=athlete`,
  },
  {
    icon: '🎯',
    title: 'Para Entrenadores',
    desc: 'Gestiona tu cartera de atletas, asistido por SIKU. Monetiza tus servicios en Train-Link.',
    cta: 'Prueba 14 días gratis  →',
    href: `${ROUTES.auth.signUp()}?intent=coach`,
  },
  {
    icon: '🏛️',
    title: 'Para Clubs y Centros',
    desc: 'Equipos, temporadas, cuotas, comunicación. Reporting agregado multi-equipo.',
    cta: 'Solicita una demo  →',
    href: `${ROUTES.landing.contact()}?intent=demo`,
  },
];

export function Audiences() {
  return (
    <section
      className="flex min-h-[640px] flex-col items-center gap-12 bg-[var(--color-bg)] px-6 py-[120px] md:px-12 lg:px-20"
      data-component-id="CMP-R001.C001-LND-Audiences"
      data-figma-node="8458:164"
    >
      <header className="flex w-full max-w-[880px] flex-col items-center gap-3">
        <h2 className="text-center text-4xl font-bold text-[color:var(--color-text-strong)]">
          Hecho para cada actor del ecosistema
        </h2>
        <p className="w-full text-center text-md text-[var(--color-text)]">
          Una plataforma, múltiples roles. Cada uno con su flujo, sus métricas, su valor.
        </p>
      </header>

      <div className="grid w-full max-w-[1280px] grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {AUDIENCES.map((a) => (
          <article
            key={a.title}
            className="flex min-h-[332px] w-full flex-col gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-8"
          >
            <span
              className="flex h-[64px] w-[64px] items-center justify-center rounded-[var(--radius-xl)] bg-[var(--color-primary)] text-4xl text-[var(--color-on-primary)]"
              aria-hidden="true"
            >
              {a.icon}
            </span>
            <h3 className="text-2xl font-bold text-[color:var(--color-text-strong)]">{a.title}</h3>
            <p className="min-h-[84px] w-full text-base leading-normal text-[var(--color-text)]">
              {a.desc}
            </p>
            <div className="mt-auto h-[8px] w-px" />
            <Link
              href={a.href}
              className="flex h-[48px] w-full items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-6 text-md font-semibold text-[var(--color-on-primary)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
            >
              {a.cta}
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
