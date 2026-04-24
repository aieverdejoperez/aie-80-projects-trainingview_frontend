'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';

// CMP-R001.C001-LND-TopBar — sticky top nav for public pages.

const NAV_LINKS = [
  { label: 'Producto', href: '/#producto' },
  { label: 'Pricing', href: '/pricing' },
  { label: 'Deportes', href: '/#deportes' },
  { label: 'Empresa', href: '/empresa' },
  { label: 'Blog', href: '/blog' },
];

export function TopBar() {
  return (
    <header
      className="sticky top-0 z-40 border-b border-[color:var(--color-border)] bg-white/90 backdrop-blur"
      data-component-id="CMP-R001.C001-LND-TopBar"
    >
      <div className="mx-auto flex h-20 max-w-[1280px] items-center gap-8 px-14">
        <Link href="/" className="flex items-center gap-2" aria-label="TrainingView inicio">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[rgb(79,99,245)] to-[rgb(56,89,247)] text-[12px] font-bold text-white">
            TV
          </span>
          <span className="flex items-baseline gap-1">
            <span
              className="font-[family-name:var(--font-display)] text-[18px] leading-none text-[color:var(--color-text-strong)]"
              style={{ textTransform: 'var(--display-transform)' as 'none' }}
            >
              Training
            </span>
            <span className="font-[family-name:var(--font-display)] text-[18px] leading-none text-[color:var(--color-primary)]">
              View
            </span>
          </span>
        </Link>

        <nav className="flex items-center gap-6">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="text-[13.5px] font-medium text-[color:var(--color-text-muted)] transition hover:text-[color:var(--color-text)]"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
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
