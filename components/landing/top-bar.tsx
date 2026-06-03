'use client';

import { Logo } from '@/components/ui/logo';
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { useState } from 'react';

// CMP-R001.C001-LND-TopBar — réplica fiel del frame Figma 8454:6 / 8458:2 LandingHeader.
// h=72px · bg-[var(--color-surface)] · border-b #e5e5e5 · px-80 · justify-between.
// Left: logo mark + wordmark · Nav: Producto/Pricing/Empresa/Soporte/Blog · Right: ES ▾ + 2 CTAs (140×48 + 160×48).

const NAV_LINKS = [
  { label: 'Producto', href: '/#producto' },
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
      className="sticky top-0 z-40 flex h-[72px] items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-surface)] px-[80px]"
      data-component-id="CMP-R001.C001-LND-TopBar"
      data-figma-node="8458:2"
    >
      <Link
        href="/"
        className="flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 focus-visible:ring-offset-2"
        aria-label="TrainingView, ir a inicio"
      >
        <Logo variant="horizontal" size={26} />
      </Link>

      <nav className="flex items-center gap-[32px]" aria-label="Principal">
        {NAV_LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className="text-[14px] font-medium text-[var(--color-text)] transition-colors duration-150 ease-out hover:text-[var(--color-primary)]"
          >
            {l.label}
          </Link>
        ))}
      </nav>

      <div className="flex items-center gap-[12px]">
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            onBlur={() => setTimeout(() => setOpen(false), 120)}
            className="flex items-center gap-1 rounded-md px-2 py-1.5 text-[13px] font-medium text-[var(--color-text-muted)] transition-colors duration-150 ease-out hover:text-[var(--color-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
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
                    className={`flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-[13px] transition-colors duration-150 ease-out hover:bg-[var(--color-bg)] ${
                      l.code === lang
                        ? 'font-semibold text-[var(--color-primary)]'
                        : 'text-[var(--color-text)]'
                    }`}
                  >
                    <span>{l.label}</span>
                    <span className="font-mono text-[11px] text-[var(--color-text-faint)]">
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
          className="flex h-[48px] w-[140px] items-center justify-center rounded-[var(--radius-md)] border-[1.5px] border-[var(--color-primary)] bg-[var(--color-surface)] px-[24px] text-[15px] font-semibold text-[var(--color-primary)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary)]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
        >
          Iniciar sesión
        </Link>
        <Link
          href={ROUTES.auth.signUp()}
          className="flex h-[48px] w-[160px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-[24px] text-[15px] font-semibold text-white transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
        >
          Empieza gratis
        </Link>
      </div>
    </header>
  );
}
