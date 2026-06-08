'use client';

import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { BrandLockup } from '@/shared/ui';

// CMP-R001.C001-LND-TopBar — réplica fiel del frame Figma Navbar (11117:313).
// h=79px · bg-[var(--color-surface)] · border-b · px responsive.
// Left: BrandLockup (wordmark) · Center nav: Producto (activo, subrayado) / Funciones / Precios / Recursos.
// Right: Iniciar sesión (link) + Empieza gratis (pill primario).

const NAV_LINKS = [
  { label: 'Producto', href: ROUTES.landing.features(), active: true },
  { label: 'Funciones', href: ROUTES.landing.siku(), active: false },
  { label: 'Precios', href: ROUTES.landing.pricing(), active: false },
  { label: 'Recursos', href: ROUTES.landing.blog(), active: false },
];

export function TopBar() {
  return (
    <header
      className="sticky top-0 z-40 flex h-[79px] items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-surface)] px-6 md:px-12 lg:px-12"
      data-component-id="CMP-R001.C001-LND-TopBar"
      data-figma-node="11117:313"
    >
      <Link
        href="/"
        className="flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 focus-visible:ring-offset-2"
        aria-label="TrainingView, ir a inicio"
      >
        <BrandLockup />
      </Link>

      <nav
        className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-8 lg:flex"
        aria-label="Principal"
      >
        {NAV_LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            aria-current={l.active ? 'page' : undefined}
            className={`relative text-base font-medium transition-colors duration-150 ease-out ${
              l.active
                ? 'text-[color:var(--color-text-strong)]'
                : 'text-[var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]'
            }`}
          >
            {l.label}
            {l.active && (
              <span
                aria-hidden="true"
                className="absolute -bottom-1.5 left-1/2 h-[2px] w-5 -translate-x-1/2 rounded-full bg-[var(--color-primary)]"
              />
            )}
          </Link>
        ))}
      </nav>

      <div className="flex items-center gap-4 md:gap-6">
        <Link
          href={ROUTES.auth.login()}
          className="hidden text-base font-medium text-[color:var(--color-text-strong)] transition-colors duration-150 ease-out hover:text-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 sm:inline-flex"
        >
          Iniciar sesión
        </Link>
        <Link
          href={ROUTES.auth.signUp()}
          className="inline-flex h-[39px] items-center justify-center rounded-full bg-[var(--color-primary)] px-5 text-sm font-semibold text-[var(--color-on-primary)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
        >
          Empieza gratis
        </Link>
      </div>
    </header>
  );
}
