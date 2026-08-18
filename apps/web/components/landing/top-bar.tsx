'use client';

import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { BrandLockup } from '@/shared/ui';
import { usePathname } from 'next/navigation';

// CMP-R001.C001-LND-TopBar — réplica fiel del frame Figma Navbar (15740:9399).
// Figma: px-48 py-20 · bg surface · border-b (#e6e5e3 → --color-border).
// Left: BrandLockup (wordmark 19px ExtraBold) · Center nav gap-30: Producto (activo, subrayado lima w20 h2)
//   / Funciones / Precios / Recursos (15px, activo semibold / resto medium muted).
// Right gap-18: Iniciar sesión (14px semibold) + Empieza gratis (pill lima px-18 py-11, 14px).

const HOME_HREF = ROUTES.landing.home();

const NAV_LINKS = [
  { label: 'Producto', href: HOME_HREF },
  { label: 'Funciones', href: ROUTES.landing.features() },
  { label: 'Precios', href: ROUTES.landing.pricing() },
  { label: 'Recursos', href: ROUTES.landing.blog() },
];

// Quita el prefijo de locale (/es, /en…) para comparar con los hrefs sin locale.
const LOCALE_PREFIX = /^\/(?:es|en|ca|fr|de|it|pt)(?=\/|$)/;

export function TopBar() {
  const rawPath = usePathname() ?? '/';
  const path = rawPath.replace(LOCALE_PREFIX, '') || '/';
  // Activo = la ruta actual coincide con el link. "Producto" (home) SÍ se subraya en el
  // landing root, como en el Figma (subrayado lima bajo "Producto").
  const isActive = (href: string) =>
    href === HOME_HREF ? path === HOME_HREF : path === href || path.startsWith(`${href}/`);

  // La landing de monitorización va en oscuro y la barra tiene que acompañarla. La ruta
  // sale del registro, no escrita a mano: es el SSoT (routing-002) y el guard B9 la exige.
  const isMonitoring = path === ROUTES.landing.monitoringLanding();

  return (
    <header
      className={`sticky top-0 z-40 flex min-h-[63px] items-center justify-between border-b px-6 py-5 md:px-12 lg:px-12 ${
        isMonitoring
          ? 'bg-[#171717] border-white/10'
          : 'bg-[var(--color-surface)] border-[var(--color-border)]'
      }`}
      data-component-id="CMP-R001.C001-LND-TopBar"
      data-figma-node="15740:9399"
    >
      <Link
        href="/"
        className="flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 focus-visible:ring-offset-2"
        aria-label="TrainingView, ir a inicio"
      >
        <BrandLockup tone={isMonitoring ? 'inverse' : undefined} />
      </Link>

      <nav
        className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-[30px] lg:flex"
        aria-label="Principal"
      >
        {NAV_LINKS.map((l) => {
          const active = isActive(l.href);

          let linkColorClass = '';
          if (isMonitoring) {
            linkColorClass = active
              ? 'font-semibold text-white'
              : 'font-medium text-neutral-400 hover:text-white';
          } else {
            linkColorClass = active
              ? 'font-semibold text-[color:var(--color-text-strong)]'
              : 'font-medium text-[var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]';
          }

          return (
            <Link
              key={l.href}
              href={l.href}
              aria-current={active ? 'page' : undefined}
              className={`relative text-md transition-colors duration-150 ease-out ${linkColorClass}`}
            >
              {l.label}
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute -bottom-1.5 left-1/2 h-[2px] w-5 -translate-x-1/2 rounded-full bg-[var(--color-primary)]"
                />
              )}
            </Link>
          );
        })}
      </nav>

      <div className="flex items-center gap-4 md:gap-[18px]">
        <Link
          href={ROUTES.auth.login()}
          className={`hidden text-sm font-semibold transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 sm:inline-flex ${
            isMonitoring
              ? 'text-white hover:text-gray-300'
              : 'text-[color:var(--color-text-strong)] hover:text-[var(--color-primary-deep)]'
          }`}
        >
          Iniciar sesión
        </Link>
        <Link
          href={ROUTES.auth.signUp()}
          className="inline-flex items-center justify-center rounded-full bg-[var(--color-primary)] px-[18px] py-[11px] text-sm font-bold uppercase text-[var(--color-on-primary)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
        >
          Empieza gratis
        </Link>
      </div>
    </header>
  );
}
