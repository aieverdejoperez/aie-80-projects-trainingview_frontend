'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Logo } from '@/components/ui/logo';

// CMP-R001.C001-LND-TopBar — sticky public-pages nav.
// Layout: logo · primary nav · lang picker · auth CTAs.

const NAV_LINKS = [
  { label: 'Producto', href: '/#producto' },
  { label: 'Pricing', href: '/pricing' },
  { label: 'Deportes', href: '/#deportes' },
  { label: 'Empresa', href: '/empresa' },
  { label: 'Blog', href: '/blog' },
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
      className="sticky top-0 z-40 border-b border-[color:var(--color-border)] bg-[color:var(--color-surface)]/95 backdrop-blur-sm"
      data-component-id="CMP-R001.C001-LND-TopBar"
    >
      <div className="mx-auto flex h-[68px] max-w-[1280px] items-center gap-8 px-14">
        <Link
          href="/"
          className="flex items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]/40 focus-visible:ring-offset-2"
          aria-label="TrainingView, ir a inicio"
        >
          <Logo variant="horizontal" size={26} />
        </Link>

        <nav className="flex items-center gap-7" aria-label="Principal">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="text-[13.5px] font-medium text-[color:var(--color-text-muted)] transition-colors duration-150 ease-out hover:text-[color:var(--color-text-strong)]"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              onBlur={() => setTimeout(() => setOpen(false), 120)}
              className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[12.5px] font-medium text-[color:var(--color-text-muted)] transition-colors duration-150 ease-out hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]/40"
              aria-label={`Idioma actual ${lang}, cambiar idioma`}
              aria-expanded={open}
              aria-haspopup="listbox"
            >
              <Icon name="globe" size={14} />
              {lang}
              <Icon name="chevron-right" size={12} className={`transition-transform duration-150 ${open ? 'rotate-90' : ''}`} />
            </button>
            {open && (
              <ul
                role="listbox"
                className="absolute right-0 top-[calc(100%+6px)] flex min-w-[140px] flex-col overflow-hidden rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-[var(--shadow-md)]"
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
                      className={`flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-[13px] transition-colors duration-150 ease-out hover:bg-[color:var(--color-surface-muted)] ${
                        l.code === lang
                          ? 'font-semibold text-[color:var(--color-primary)]'
                          : 'text-[color:var(--color-text)]'
                      }`}
                    >
                      <span>{l.label}</span>
                      <span className="font-mono text-[10.5px] text-[color:var(--color-text-faint)]">
                        {l.code}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <Link href="/login">
            <Button variant="secondary" size="sm">
              Iniciar sesión
            </Button>
          </Link>
          <Link href="/register">
            <Button size="sm">Empieza gratis</Button>
          </Link>
        </div>
      </div>
    </header>
  );
}
