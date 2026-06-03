'use client';

import { Icon } from '@/components/ui/icon';
import { Link } from '@/lib/i18n/link';
import { SETTINGS_NAV } from '@/lib/nav/config';
import { cn } from '@/lib/utils/cn';
import { usePathname } from 'next/navigation';

// CMP-R24-SHELL-SettingsShell — sidebar interno + content area.
// Spec UIUX Master R24: nav vertical lateral fija con todas las secciones de Settings.
// Mobile: nav colapsada arriba como ListView (≤768px).

export function SettingsShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="-mx-6 -my-8 flex min-h-[calc(100vh-64px)] flex-col gap-0 lg:mx-0 lg:my-0 lg:flex-row">
      <SettingsSidebar pathname={pathname} />
      <main
        className="min-w-0 flex-1 px-6 py-8 lg:px-10 lg:py-10"
        data-component-id="CMP-R24-SHELL-Content"
      >
        <div className="mx-auto w-full max-w-[820px]">{children}</div>
      </main>
    </div>
  );
}

function SettingsSidebar({ pathname }: { pathname: string }) {
  return (
    <aside
      className="shrink-0 border-b border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-4 py-4 lg:w-[260px] lg:border-b-0 lg:border-r lg:px-3 lg:py-8"
      data-component-id="CMP-R24-SHELL-Sidebar"
    >
      <div className="mb-3 px-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)] hidden lg:block">
        Configuración
      </div>
      <nav>
        <ul className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:pb-0">
          {SETTINGS_NAV.map((item) => {
            const active = pathname === item.route || pathname.startsWith(item.route + '/');
            return (
              <li key={item.id} className="shrink-0 lg:shrink lg:w-full">
                <Link
                  href={item.route}
                  className={cn(
                    'flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-[13.5px] font-medium transition',
                    active
                      ? 'bg-[color:var(--color-primary-soft)] text-[color:var(--color-primary)]'
                      : 'text-[color:var(--color-text)] hover:bg-[color:var(--color-surface)]',
                  )}
                  data-component-id={`CMP-R24-NAV-${item.id}`}
                  data-figma-frame={item.rId}
                >
                  <Icon name={item.icon} size={16} />
                  <span>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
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
          <h1 className="font-[family-name:var(--font-display)] text-[28px] font-bold leading-[1.1] tracking-[-0.02em] text-[color:var(--color-text-strong)]">
            {title}
          </h1>
          {frameId && (
            <span className="rounded bg-[color:var(--color-surface-muted)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[color:var(--color-text-muted)]">
              {frameId}
            </span>
          )}
        </div>
        {description && (
          <p className="max-w-[600px] text-[13.5px] leading-[1.55] text-[color:var(--color-text-muted)]">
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
            'mb-1 text-[16px] font-semibold tracking-[-0.01em]',
            tone === 'danger'
              ? 'text-[color:var(--color-danger)]'
              : 'text-[color:var(--color-text-strong)]',
          )}
        >
          {title}
        </h2>
        {description && (
          <p className="text-[13px] leading-[1.5] text-[color:var(--color-text-muted)]">
            {description}
          </p>
        )}
      </div>
      {children}
    </section>
  );
}
