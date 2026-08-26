'use client';

import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { cn } from '@shared/utils/cn';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function SubscriptionsNavTabs() {
  const pathname = usePathname();

  const tabs = [
    {
      id: 'overview',
      label: 'Suscripciones y Cobros',
      href: ADMIN_ROUTES.suscripciones(),
      isExact: true,
    },
    {
      id: 'plans',
      label: 'Gestión de Planes y Tarifas',
      href: ADMIN_ROUTES.suscripciones.plans(),
      isExact: false,
    },
  ];

  return (
    <nav
      aria-label="Navegación de suscripciones"
      className="flex flex-wrap items-center gap-1 rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-1 shadow-[var(--shadow-sm)]"
      data-component-id="CMP-SubscriptionsNavTabs"
    >
      {tabs.map((tab) => {
        const active = tab.isExact
          ? pathname === tab.href
          : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
        return (
          <Link
            key={tab.id}
            href={tab.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'rounded-md px-3.5 py-1.5 font-mono text-[11.5px] font-semibold transition-colors',
              active
                ? 'bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)] shadow-xs'
                : 'text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)]',
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
