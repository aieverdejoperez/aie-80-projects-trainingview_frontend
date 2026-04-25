'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Icon } from '@/components/ui/icon';
import { Logo } from '@/components/ui/logo';

// CMP-R001.C001-LND-Footer — 4 columns + brand col + lang switcher + status pulse.

const COLUMNS = [
  {
    title: 'Producto',
    links: [
      { label: 'Funcionalidades', href: '/#producto' },
      { label: 'Pricing', href: '/pricing' },
      { label: 'Deportes', href: '/#deportes' },
      { label: 'SIKU AI', href: '/siku' },
      { label: 'Train-Link', href: '/train-link' },
    ],
  },
  {
    title: 'Empresa',
    links: [
      { label: 'Sobre nosotros', href: '/empresa' },
      { label: 'Carreras', href: '/carreras' },
      { label: 'Casos de éxito', href: '/casos' },
      { label: 'Prensa', href: '/press' },
      { label: 'Blog', href: '/blog' },
    ],
  },
  {
    title: 'Soporte',
    links: [
      { label: 'Centro de ayuda', href: '/soporte' },
      { label: 'Contacto', href: '/contact' },
      { label: 'Estado del servicio', href: 'https://status.trainingview.dev' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Privacidad', href: '/legal/privacy' },
      { label: 'Términos', href: '/legal/terms' },
      { label: 'Cookies', href: '/legal/cookies' },
      { label: 'Aviso legal', href: '/legal/notice' },
    ],
  },
];

const SOCIALS = [
  { label: 'Instagram', code: 'IG', href: 'https://instagram.com/trainingview' },
  { label: 'X / Twitter', code: 'X', href: 'https://x.com/trainingview' },
  { label: 'LinkedIn', code: 'LI', href: 'https://linkedin.com/company/trainingview' },
  { label: 'YouTube', code: 'YT', href: 'https://youtube.com/@trainingview' },
];

const LANGS = ['ES', 'EN', 'CA'] as const;

export function Footer() {
  const [lang, setLang] = useState<(typeof LANGS)[number]>('ES');

  return (
    <footer
      className="relative overflow-hidden bg-[#0A0E1F] py-16 text-white"
      data-component-id="CMP-R001.C001-LND-Footer"
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-50"
        style={{
          backgroundImage:
            'radial-gradient(40% 60% at 12% 0%, color-mix(in oklch, var(--color-primary) 30%, transparent), transparent 60%)',
        }}
        aria-hidden="true"
      />
      <div className="relative mx-auto grid max-w-[1280px] grid-cols-[1.3fr_repeat(4,1fr)] gap-10 px-14">
        <div className="flex flex-col gap-5">
          <Logo variant="horizontal" size={26} tone="inverse" />
          <p className="max-w-[240px] text-[13px] leading-[1.55] text-white/65">
            Plataforma deportiva integral. Entrena, conecta y crece — todo en un mismo lugar.
          </p>
          <div className="flex gap-2">
            {SOCIALS.map((s) => (
              <a
                key={s.code}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={s.label}
                className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-white/8 text-[11px] font-semibold transition-colors duration-150 ease-out hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-accent)]/50"
              >
                {s.code}
              </a>
            ))}
          </div>
        </div>

        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h4 className="mb-4 font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-white/50">
              {col.title}
            </h4>
            <ul className="flex flex-col gap-2.5">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="text-[13px] text-white/75 transition-colors duration-150 ease-out hover:text-white focus-visible:outline-none focus-visible:underline"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="relative mx-auto mt-14 flex max-w-[1280px] flex-wrap items-center justify-between gap-4 border-t border-white/10 px-14 pt-7 text-[12px] text-white/55">
        <div className="flex items-center gap-3">
          <span>© 2026 VERDEJO PEREZ AIE · CIF [TBD]</span>
          <span className="hidden h-4 w-px bg-white/15 sm:inline-block" />
          <span className="flex items-center gap-1.5">
            <span className="relative flex h-2 w-2">
              <span className="absolute inset-0 rounded-full bg-[color:var(--color-accent)] opacity-50 motion-safe:animate-ping" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[color:var(--color-accent)]" />
            </span>
            Todos los servicios operativos
          </span>
        </div>
        <fieldset
          className="flex items-center gap-1 rounded-full border border-white/10 bg-white/5 p-1"
          aria-label="Idioma"
        >
          {LANGS.map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setLang(code)}
              aria-pressed={code === lang}
              className={`min-w-[36px] rounded-full px-2.5 py-1 font-mono text-[10.5px] uppercase tracking-[0.14em] transition-colors duration-150 ease-out ${
                code === lang
                  ? 'bg-white/15 text-white'
                  : 'text-white/55 hover:text-white'
              }`}
            >
              {code}
            </button>
          ))}
        </fieldset>
      </div>
    </footer>
  );
}
