'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Logo } from '@/components/ui/logo';

// CMP-R001.C001-LND-TopBar — réplica fiel del frame Figma 8454:6 / 8458:2 LandingHeader.
// h=72px · bg-white · border-b #e5e5e5 · px-80 · justify-between.
// Left: logo mark + wordmark · Nav: Producto/Pricing/Empresa/Soporte/Blog · Right: ES ▾ + 2 CTAs (140×48 + 160×48).

const NAV_LINKS = [
  { label: 'Producto', href: '/#producto' },
  { label: 'Pricing', href: '/pricing' },
  { label: 'Empresa', href: '/empresa' },
  { label: 'Soporte', href: '/soporte' },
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
      className="sticky top-0 z-40 flex h-[72px] items-center justify-between border-b border-[#e5e5e5] bg-white px-[80px]"
      data-component-id="CMP-R001.C001-LND-TopBar"
      data-figma-node="8458:2"
    >
      <Link
        href="/"
        className="flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3575]/40 focus-visible:ring-offset-2"
        aria-label="TrainingView, ir a inicio"
      >
        <Logo variant="horizontal" size={26} />
      </Link>

      <nav className="flex items-center gap-[32px]" aria-label="Principal">
        {NAV_LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className="text-[14px] font-medium text-[#404040] transition-colors duration-150 ease-out hover:text-[#1e3575]"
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
            className="flex items-center gap-1 rounded-md px-2 py-1.5 text-[13px] font-medium text-[#737373] transition-colors duration-150 ease-out hover:text-[#1e3575] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3575]/40"
            aria-label={`Idioma actual ${lang}, cambiar idioma`}
            aria-expanded={open}
            aria-haspopup="listbox"
          >
            {lang} <span aria-hidden="true">▾</span>
          </button>
          {open && (
            <ul
              role="listbox"
              className="absolute right-0 top-[calc(100%+4px)] flex min-w-[140px] flex-col overflow-hidden rounded-[8px] border border-[#e5e5e5] bg-white shadow-lg"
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
                    className={`flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-[13px] transition-colors duration-150 ease-out hover:bg-[#fbfbf9] ${
                      l.code === lang
                        ? 'font-semibold text-[#1e3575]'
                        : 'text-[#404040]'
                    }`}
                  >
                    <span>{l.label}</span>
                    <span className="font-mono text-[11px] text-[#a3a3a3]">{l.code}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <Link
          href="/login"
          className="flex h-[48px] w-[140px] items-center justify-center rounded-[8px] border-[1.5px] border-[#1e3575] bg-white px-[24px] text-[15px] font-semibold text-[#1e3575] transition-colors duration-150 ease-out hover:bg-[#1e3575]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3575]/40"
        >
          Iniciar sesión
        </Link>
        <Link
          href="/register"
          className="flex h-[48px] w-[160px] items-center justify-center rounded-[8px] bg-[#1e3575] px-[24px] text-[15px] font-semibold text-white transition-colors duration-150 ease-out hover:bg-[#0F1E4D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3575]/40"
        >
          Empieza gratis
        </Link>
      </div>
    </header>
  );
}
