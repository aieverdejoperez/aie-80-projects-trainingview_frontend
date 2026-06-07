import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { BrandLockup } from '@/shared/ui';

// CMP-R001.C001-LND-Footer — réplica fiel del Figma 8454:6 / 8458:228.
// h=460 · bg deep navy #142452 · pt-64 pb-32 px-80.
// Cols (1280×260, gap 80): C1 brand (280) + 3 link cols (200 each).
// Bot (1280×40): copyright + lang switcher.

const COLS = [
  {
    title: 'PRODUCTO',
    links: [
      { label: 'Funcionalidades', href: ROUTES.landing.features() },
      { label: 'Pricing', href: ROUTES.landing.pricing() },
      { label: 'Para deportistas', href: `${ROUTES.auth.signUp()}?intent=athlete` },
      { label: 'Para entrenadores', href: `${ROUTES.auth.signUp()}?intent=coach` },
      { label: 'Para clubs', href: `${ROUTES.landing.contact()}?intent=club` },
      { label: 'Integraciones', href: '/#deportes' },
    ],
  },
  {
    title: 'EMPRESA',
    links: [
      { label: 'Sobre nosotros', href: ROUTES.landing.company() },
      { label: 'Equipo', href: `${ROUTES.landing.company()}#equipo` },
      { label: 'Carreras', href: ROUTES.landing.careers() },
      { label: 'Casos de éxito', href: ROUTES.landing.cases() },
      { label: 'Press kit', href: ROUTES.landing.press() },
      { label: 'Contacto', href: ROUTES.landing.contact() },
    ],
  },
  {
    title: 'LEGAL & SOPORTE',
    links: [
      { label: 'Centro de ayuda', href: ROUTES.landing.support() },
      { label: 'Blog', href: ROUTES.landing.blog() },
      { label: 'Términos', href: ROUTES.landing.legal.terms() },
      { label: 'Privacidad', href: ROUTES.landing.legal.privacy() },
      { label: 'Cookies', href: ROUTES.landing.legal.cookies() },
      { label: 'Aviso legal', href: ROUTES.landing.legal.notice() },
    ],
  },
];

const SOCIALS = [
  { code: 'IG', label: 'Instagram', href: 'https://instagram.com/trainingview' },
  { code: 'X', label: 'X / Twitter', href: 'https://x.com/trainingview' },
  { code: 'LI', label: 'LinkedIn', href: 'https://linkedin.com/company/trainingview' },
  { code: 'YT', label: 'YouTube', href: 'https://youtube.com/@trainingview' },
];

export function Footer() {
  return (
    <footer
      className="mx-auto flex min-h-[460px] w-full max-w-[1280px] flex-col bg-[var(--color-primary-deep)] px-6 pb-8 pt-16 text-[var(--color-on-primary)] md:px-12 lg:px-20"
      data-component-id="CMP-R001.C001-LND-Footer"
      data-figma-node="8458:228"
    >
      <div className="grid w-full grid-cols-2 gap-10 md:grid-cols-4 lg:gap-20">
        <div className="col-span-2 flex flex-col gap-4 md:col-span-1">
          <Link
            href="/"
            aria-label="TrainingView, ir a inicio"
            className="inline-flex w-fit rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-on-primary)]/40 focus-visible:ring-offset-2"
          >
            <BrandLockup tone="inverse" />
          </Link>
          <p className="w-full max-w-[280px] text-sm text-white/70">
            Tu entrenamiento deportivo, inteligente y conectado. Planifica, registra, analiza y
            conecta.
          </p>
          <div className="flex items-start gap-3">
            {SOCIALS.map((s) => (
              <a
                key={s.code}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={s.label}
                className="relative flex h-[44px] w-[44px] items-center justify-center rounded-[var(--radius-sm)] bg-white/15 text-2xs font-bold text-white transition-colors duration-150 ease-out hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                {s.code}
              </a>
            ))}
          </div>
        </div>

        {COLS.map((col) => (
          <nav key={col.title} aria-label={col.title} className="flex w-full flex-col gap-3.5">
            <p className="text-sm font-bold text-white">{col.title}</p>
            {col.links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="text-sm text-white/75 transition-colors duration-150 ease-out hover:text-white focus-visible:underline focus-visible:outline-none"
              >
                {l.label}
              </Link>
            ))}
          </nav>
        ))}
      </div>

      <div className="mt-16 h-px w-full bg-white/10" />

      <div className="flex w-full flex-col items-start justify-between gap-3 pt-6 text-xs sm:flex-row sm:items-center sm:gap-0">
        <p className="text-white/60">
          © 2026 VERDEJO PEREZ AIE · CIF [TBD] · Todos los derechos reservados
        </p>
        <p className="font-medium text-white/70">
          🌐&nbsp;&nbsp;ES&nbsp;&nbsp;·&nbsp;&nbsp;EN&nbsp;&nbsp;·&nbsp;&nbsp;CA
        </p>
      </div>
    </footer>
  );
}
