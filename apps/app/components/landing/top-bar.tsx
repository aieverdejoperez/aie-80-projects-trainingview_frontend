'use client';

import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { BrandLockup } from '@/shared/ui';
import { useState } from 'react';

// CMP-R001.C001-LND-TopBar — réplica fiel del frame Figma 8454:6 / 8458:2 LandingHeader.
// h=72px · bg-[var(--color-surface)] · border-b #e5e5e5 · px-80 · justify-between.
// Left: logo mark + wordmark · Nav: Producto/Pricing/Empresa/Soporte/Blog · Right: ES ▾ + 2 CTAs (140×48 + 160×48).

const NAV_LINKS = [
  { label: 'Producto', href: ROUTES.landing.features() },
  { label: 'Pricing', href: ROUTES.landing.pricing() },
  { label: 'Empresa', href: ROUTES.landing.company() },
  { label: 'Soporte', href: ROUTES.landing.support() },
  { label: 'Blog', href: ROUTES.landing.blog() },
];

const LANGS = [
  { code: 'ES', label: 'Español' },
  { code: 'EN', label: 'English' },
  { code: 'CA', label: 'Català' },
];

export function TopBar() {
  const [lang, setLang] = useState('ES');
  const [open, setOpen] = useState(false);

  return (
    <header
      className="sticky top-0 z-40 flex h-[72px] items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-surface)] px-6 md:px-12 lg:px-20"
      data-component-id="CMP-R001.C001-LND-TopBar"
      data-figma-node="8458:2"
    >
      <Link
        href="/"
        className="flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 focus-visible:ring-offset-2"
        aria-label="TrainingView, ir a inicio"
      >
        <BrandLockup />
      </Link>

      <nav className="hidden items-center gap-8 lg:flex" aria-label="Principal">
        {NAV_LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className="text-base font-medium text-[var(--color-text)] transition-colors duration-150 ease-out hover:text-[color:var(--color-text-strong)]"
          >
            {l.label}
          </Link>
        ))}
      </nav>

      <div className="flex items-center gap-3">
        <div className="relative hidden lg:block">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            onBlur={() => setTimeout(() => setOpen(false), 120)}
            className="flex items-center gap-1 rounded-md px-2 py-1.5 text-sm font-medium text-[var(--color-text-muted)] transition-colors duration-150 ease-out hover:text-[color:var(--color-text-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
            aria-label={`Idioma actual ${lang}, cambiar idioma`}
            aria-expanded={open}
            aria-haspopup="listbox"
          >
            {lang} <span aria-hidden="true">▾</span>
          </button>
          {open && (
            <ul
              role="listbox"
              className="absolute right-0 top-[calc(100%+4px)] flex min-w-[140px] flex-col overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-lg"
            >
              {LANGS.map((l) => (
                <li key={l.code}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={l.code === lang}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setLang(l.code);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm transition-colors duration-150 ease-out hover:bg-[var(--color-bg)] ${
                      l.code === lang
                        ? 'font-semibold text-[color:var(--color-text-strong)]'
                        : 'text-[var(--color-text)]'
                    }`}
                  >
                    <span>{l.label}</span>
                    <span className="font-mono text-2xs text-[var(--color-text-faint)]">
                      {l.code}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <Link
          href={ROUTES.auth.login()}
          className="hidden h-[48px] w-[140px] items-center justify-center rounded-[var(--radius-md)] border-[1.5px] border-[var(--color-primary)] bg-[var(--color-surface)] px-6 text-md font-semibold text-[color:var(--color-text-strong)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary)]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 sm:flex"
        >
          Iniciar sesión
        </Link>
        <Link
          href={ROUTES.auth.signUp()}
          className="flex h-[48px] w-[160px] max-w-full items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-6 text-md font-semibold text-[var(--color-on-primary)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
        >
          Empieza gratis
        </Link>
      </div>
    </header>
  );
}
