import { Link } from '@/lib/i18n/link';
import { EXTERNAL, ROUTES } from '@/lib/routes/gen';
import { BrandLockup } from '@/shared/ui';

// CMP-R001.C001-LND-Footer — réplica fiel del Figma 11148:298 (Footer).
// h=302 · bg-[var(--color-bg)] (CLARO) · pt-48 pb-... px-80.
// ftop: brand (wordmark + tagline) + 4 cols de links (Producto, Empresa, Legal, Soporte).
// divider 1px + legal row: copyright izquierda + selector idioma "ES | EN | CA" derecha.
// Footer CLARO → BrandLockup tone="brand" (inverse es solo para footers oscuros).

type FooterLink = { label: string; href: string; external?: boolean };

const COLS: { title: string; links: FooterLink[] }[] = [
  {
    title: 'Producto',
    links: [
      { label: 'Funcionalidades', href: ROUTES.landing.features() },
      { label: 'Precios', href: ROUTES.landing.pricing() },
      { label: 'Integraciones', href: '/#deportes' },
      { label: 'SIKU AI', href: `${ROUTES.landing.features()}#siku` },
    ],
  },
  {
    title: 'Empresa',
    links: [
      { label: 'Sobre nosotros', href: ROUTES.landing.company() },
      { label: 'Blog', href: ROUTES.landing.blog() },
      { label: 'Carreras', href: ROUTES.landing.careers() },
      { label: 'Partners', href: `${ROUTES.landing.contact()}?intent=partner` },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Términos', href: ROUTES.landing.legal.terms() },
      { label: 'Privacidad', href: ROUTES.landing.legal.privacy() },
      { label: 'Cookies', href: ROUTES.landing.legal.cookies() },
      { label: 'RGPD', href: ROUTES.landing.legal.notice() },
    ],
  },
  {
    title: 'Soporte',
    links: [
      { label: 'Centro de ayuda', href: ROUTES.landing.support() },
      { label: 'Contacto', href: ROUTES.landing.contact() },
      { label: 'Estado', href: EXTERNAL.status, external: true },
      { label: 'Comunidad', href: '/#comunidad' },
    ],
  },
];

const linkClass =
  'text-base text-[var(--color-text-muted)] transition-colors duration-150 ease-out hover:text-[var(--color-text-strong)] focus-visible:underline focus-visible:outline-none';

export function Footer() {
  return (
    <footer
      className="flex w-full flex-col items-center bg-[var(--color-bg)] px-6 pb-12 pt-12 md:px-12 lg:px-20"
      data-component-id="CMP-R001.C001-LND-Footer"
      data-figma-node="11148:298"
    >
      <div className="grid w-full max-w-[1184px] grid-cols-2 gap-x-8 gap-y-10 md:grid-cols-[2fr_1fr_1fr_1fr_1fr]">
        <div className="col-span-2 flex flex-col gap-4 md:col-span-1">
          <Link
            href="/"
            aria-label="TrainingView, ir a inicio"
            className="inline-flex w-fit rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary-deep)] focus-visible:ring-offset-2"
          >
            <BrandLockup tone="brand" />
          </Link>
          <p className="w-full max-w-[280px] text-base text-[var(--color-text-muted)]">
            Planificación, análisis, comunidad y marketplace para 8 deportes.
          </p>
        </div>

        {COLS.map((col) => (
          <nav key={col.title} aria-label={col.title} className="flex w-full flex-col gap-[14px]">
            <p className="text-base font-bold text-[color:var(--color-text-strong)]">{col.title}</p>
            {col.links.map((l) =>
              l.external ? (
                <a
                  key={l.label}
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  {l.label}
                </a>
              ) : (
                <Link key={l.label} href={l.href} className={linkClass}>
                  {l.label}
                </Link>
              ),
            )}
          </nav>
        ))}
      </div>

      <div className="mt-12 h-px w-full max-w-[1184px] bg-[var(--color-border)]" />

      <div className="flex w-full max-w-[1184px] flex-col items-start justify-between gap-3 pt-6 text-sm sm:flex-row sm:items-center sm:gap-0">
        <p className="text-[var(--color-text-faint)]">© 2026 TrainingView · VERDEJO PEREZ AIE</p>
        <p className="font-medium text-[var(--color-text-faint)]">ES | EN | CA</p>
      </div>
    </footer>
  );
}
