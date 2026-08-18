'use client';

import { Icon } from '@/components/ui/icon';
import { Link } from '@/lib/i18n/link';
import { SETTINGS_NAV } from '@/lib/nav/config';
import { isRouteActive } from '@/lib/nav/top-nav-config';
import { cn } from '@/lib/utils/cn';
import { usePathname } from 'next/navigation';

// CMP-R24-SHELL-SettingsShell — sub-nav HORIZONTAL de tabs bajo el top-menu + content.
// Figma R24 (node 16884-10673): barra de tabs, píldora verde lima para el activo.

export function SettingsShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="-mx-4 -my-5 flex min-h-[calc(100vh-64px)] flex-col lg:-mx-6">
      <SettingsTabs pathname={pathname} />
      {/* `<div>` (no `<main>`): el layout (app) ya provee el <main id="main">;
          anidar otro <main> es HTML inválido y rompe selectores/a11y. */}
      <div
        className="min-w-0 flex-1 px-4 py-6 lg:px-6 lg:py-8"
        data-component-id="CMP-R24-SHELL-Content"
      >
        <div className="mx-auto w-full max-w-[820px]">{children}</div>
      </div>
    </div>
  );
}

function SettingsTabs({ pathname }: { pathname: string }) {
  return (
    <nav
      className="sticky top-0 z-10 flex items-center gap-1.5 overflow-x-auto border-b border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-4 py-2.5 lg:justify-center lg:px-6"
      data-component-id="CMP-R24-SHELL-Tabs"
      aria-label="Configuración"
    >
      {SETTINGS_NAV.map((item) => {
        const active = isRouteActive(pathname, item.route);
        return (
          <Link
            key={item.id}
            href={item.route}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition',
              active
                ? 'border-[color:var(--color-primary)] bg-[color:var(--color-accent-soft)] font-semibold text-[color:var(--color-text-strong)]'
                : 'border-transparent text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)]',
            )}
            data-component-id={`CMP-R24-NAV-${item.id}`}
            data-figma-frame={item.rId}
          >
            <Icon name={item.icon} size={16} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

// CMP-R24-SECTION-Header — cabecera reutilizable por cada página de settings.
export function SettingsSectionHeader({
  title,
  description,
  frameId,
  actions,
}: {
  title: string;
  description?: string;
  frameId?: string;
  actions?: React.ReactNode;
}) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-3 border-b border-[color:var(--color-border)] pb-5">
      <div className="min-w-0">
        <div className="mb-1 flex items-center gap-2">
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold leading-none tracking-tight text-[color:var(--color-text-strong)]">
            {title}
          </h1>
          {frameId && (
            <span className="rounded bg-[color:var(--color-surface-muted)] px-1.5 py-0.5 font-mono text-2xs font-medium text-[color:var(--color-text-muted)]">
              {frameId}
            </span>
          )}
        </div>
        {description && (
          <p className="max-w-[600px] text-sm leading-normal text-[color:var(--color-text-muted)]">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </header>
  );
}

// CMP-R24-SECTION-Card — sub-bloque visual reutilizable.
export function SettingsCard({
  title,
  description,
  children,
  tone = 'default',
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  tone?: 'default' | 'danger';
}) {
  return (
    <section
      className={cn(
        'mb-6 rounded-xl border bg-[color:var(--color-surface)] p-6',
        tone === 'danger'
          ? 'border-[color:var(--color-danger)] bg-[rgb(254,242,242)]'
          : 'border-[color:var(--color-border)]',
      )}
    >
      <div className="mb-4">
        <h2
          className={cn(
            'mb-1 text-md font-semibold tracking-normal',
            tone === 'danger'
              ? 'text-[color:var(--color-danger)]'
              : 'text-[color:var(--color-text-strong)]',
          )}
        >
          {title}
        </h2>
        {description && (
          <p className="text-sm leading-normal text-[color:var(--color-text-muted)]">
            {description}
          </p>
        )}
      </div>
      {children}
    </section>
  );
}
