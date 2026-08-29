'use client';

import { Link } from '@/lib/i18n/link';
import { EXTERNAL, ROUTES } from '@/lib/routes/gen';
import { BrandLockup } from '@/shared/ui';
import { usePathname } from 'next/navigation';

// CMP-R001.C001-LND-Footer — réplica fiel del Figma 15748:9893 (Footer).
// bg-[var(--color-surface-muted)] (#fafaf9) · border-t · gap-32 · pt-48 pb-36 px-48 (responsive).
// ftop: brand (wordmark + tagline w-300) + 4 cols de links (Producto, Empresa, Legal, Soporte).
// divider 1px + legal row: copyright izquierda + selector idioma "ES | EN | CA" derecha.
// Footer CLARO → BrandLockup tone="brand" (inverse es solo para footers oscuros).
// Responsive §5.1: cols de links grid-cols-2 → md:grid-cols-4; brand encima en mobile.
// Mapeo color: #ececea (border-top) / #e2e8d9 (divider) → --color-border;
// títulos #1a1c1d → --color-text-strong; links/tagline #6b6e73 → --color-text-muted;
// legal #6b6e73 → --color-text-muted.

type FooterLink = { label: string; href: string; external?: boolean };

const COLS: { title: string; links: FooterLink[] }[] = [
  {
    title: 'Producto',
    links: [
      { label: 'Funcionalidades', href: ROUTES.landing.features() },
      { label: 'Precios', href: ROUTES.landing.pricing() },
      { label: 'Integraciones', href: '/#deportes' },
      { label: 'SIKU AI', href: `${ROUTES.landing.features()}#siku` },
      { label: 'Casos de éxito', href: ROUTES.landing.cases() },
      {
        label: 'Alternativas',
        href: ROUTES.landing.trainingpeaksAlternative(),
      },
    ],
  },
  {
    title: 'Empresa',
    links: [
      { label: 'Sobre nosotros', href: ROUTES.landing.company() },
      { label: 'Blog', href: ROUTES.landing.blog() },
      { label: 'Carreras', href: ROUTES.landing.careers() },
      { label: 'Sala de prensa', href: ROUTES.landing.press() },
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
      { label: 'Preguntas frecuentes', href: ROUTES.landing.faq() },
      { label: 'Contacto', href: ROUTES.landing.contact() },
      { label: 'Estado', href: EXTERNAL.status, external: true },
      { label: 'Comunidad', href: `${ROUTES.landing.features()}#social` },
    ],
  },
];

const LOCALE_PREFIX = /^\/(?:es|en|ca|fr|de|it|pt)(?=\/|$)/;

export function Footer() {
  const rawPath = usePathname() ?? '/';
  const path = rawPath.replace(LOCALE_PREFIX, '') || '/';
  // La landing de monitorización es oscura y el pie la acompaña. Ruta desde el registro
  // (SSoT, routing-002): el guard B9 no admite el literal, y con razón.
  const isMonitoring = path === ROUTES.landing.monitoringLanding();

  const linkClass = `text-sm transition-colors duration-150 ease-out focus-visible:underline focus-visible:outline-none ${
    isMonitoring
      ? 'text-neutral-400 hover:text-white'
      : 'text-[var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]'
  }`;

  return (
    <footer
      className={`flex w-full flex-col items-center gap-8 border-t px-6 pb-9 pt-12 md:px-12 lg:px-20 ${
        isMonitoring
          ? 'bg-[#171717] border-white/10'
          : 'bg-[var(--color-surface-muted)] border-[var(--color-border)]'
      }`}
      data-component-id="CMP-R001.C001-LND-Footer"
      data-figma-node="15748:9893"
    >
      <div className="flex w-full max-w-[1184px] flex-col gap-10 md:flex-row md:items-start md:justify-between">
        <div className="flex w-full max-w-[300px] flex-col gap-3">
          <Link
            href="/"
            aria-label="TrainingView, ir a inicio"
            className="inline-flex w-fit rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary-deep)] focus-visible:ring-offset-2"
          >
            <BrandLockup tone={isMonitoring ? 'inverse' : 'brand'} />
          </Link>
          <p
            className={`w-full text-sm leading-[1.6] ${isMonitoring ? 'text-neutral-400' : 'text-[var(--color-text-muted)]'}`}
          >
            Planificación, análisis, comunidad y marketplace para 8 deportes.
          </p>
        </div>

        <div className="grid w-full grid-cols-2 gap-x-8 gap-y-10 md:w-auto md:grid-cols-4 md:gap-x-16">
          {COLS.map((col) => (
            <nav key={col.title} aria-label={col.title} className="flex w-full flex-col gap-3">
              <p
                className={`text-sm font-semibold ${isMonitoring ? 'text-white' : 'text-[color:var(--color-text-strong)]'}`}
              >
                {col.title}
              </p>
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
      </div>

      <div
        className={`h-px w-full max-w-[1184px] ${isMonitoring ? 'bg-white/10' : 'bg-[var(--color-border)]'}`}
      />

      <div className="flex w-full max-w-[1184px] flex-col items-start justify-between gap-3 text-xs sm:flex-row sm:items-center sm:gap-0">
        <p className={isMonitoring ? 'text-neutral-500' : 'text-[var(--color-text-muted)]'}>
          © 2026 TrainingView · VERDEJO PEREZ AIE
        </p>
        <p className={isMonitoring ? 'text-neutral-500' : 'text-[var(--color-text-muted)]'}>
          ES | EN | CA
        </p>
      </div>
    </footer>
  );
}
