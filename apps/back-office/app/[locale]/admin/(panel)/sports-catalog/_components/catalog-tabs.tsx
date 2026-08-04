'use client';

import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { type SportsCatalogDict, sportsCatalogDict, useDict } from '@/lib/i18n-admin';
import { cn } from '@shared/utils/cn';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

// Nav de tabs del Catálogo de deportes. Antes eran Radix Tabs (estado client); ahora
// son <Link> a sub-rutas reales deep-linkables. El tab activo se deriva de la URL
// (usePathname): activo si la ruta de la sub-página es prefijo del pathname actual.

type TabId = 'sports' | 'disciplines' | 'exercises' | 'metrics' | 'factors' | 'categories' | 'pro';

const TABS: { id: TabId; href: string }[] = [
  { id: 'sports', href: ADMIN_ROUTES.sportsCatalog.sports() },
  { id: 'disciplines', href: ADMIN_ROUTES.sportsCatalog.disciplines() },
  { id: 'exercises', href: ADMIN_ROUTES.sportsCatalog.exercises() },
  { id: 'metrics', href: ADMIN_ROUTES.sportsCatalog.metrics() },
  { id: 'factors', href: ADMIN_ROUTES.sportsCatalog.factors() },
  { id: 'categories', href: ADMIN_ROUTES.sportsCatalog.categories() },
  { id: 'pro', href: ADMIN_ROUTES.sportsCatalog.pro() },
];

export function CatalogTabs() {
  const pathname = usePathname();
  const t: SportsCatalogDict = useDict(sportsCatalogDict);

  return (
    <nav
      aria-label="Catálogo de deportes"
      className="flex flex-wrap gap-1 rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-1"
    >
      {TABS.map((tab) => {
        const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
        return (
          <Link
            key={tab.id}
            href={tab.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'rounded-md px-3 py-1.5 text-[11.5px] font-semibold transition-colors',
              active
                ? 'bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)]'
                : 'text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text)]',
              tab.id === 'pro' && 'ml-auto',
            )}
            style={active ? { color: 'var(--color-on-primary)' } : undefined}
          >
            {t.tabs[tab.id]}
          </Link>
        );
      })}
    </nav>
  );
}
