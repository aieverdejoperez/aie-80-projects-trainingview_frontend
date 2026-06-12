'use client';

import { ADMIN_NAV, ADMIN_SECTION_COLORS, type AdminNavLeaf } from '@/lib/admin/nav-config';
import { useAdminPermissionStore } from '@/lib/admin/permission-store';
import { ADMIN_HOME } from '@/lib/admin/routes';
import type { AdminPermission } from '@/lib/admin/types';
import { type NavDict, navDict, useDict } from '@/lib/i18n-admin';
import { BrandLockup, Icon, type IconName } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

// CMP-R025-NAV-Sidebar — admin sidebar 19 secciones agrupadas (Plataforma · Seguridad · Producto · Negocio).
// Tokens canónicos (lima) del theme.css. NO collapsible (admin desktop only ≥1280px).

export function AdminSidebarNav() {
  const pathname = usePathname();
  const role = useAdminPermissionStore((s) => s.role);
  const has = useAdminPermissionStore((s) => s.has);
  // Labels del menú vía i18n del back-office (sistema propio) — no hardcodeadas.
  const t = useDict(navDict);

  return (
    <aside
      className="sticky top-0 z-30 flex h-screen w-60 shrink-0 flex-col border-r border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 pb-3 pt-4"
      aria-label="Navegación backoffice"
      data-component-id="CMP-R025-NAV-Sidebar"
    >
      {/* Brand admin — logo canónico compartido (BrandLockup) + sello backoffice */}
      <Link
        href={ADMIN_HOME}
        aria-label="TrainingView Backoffice — inicio"
        className="mb-3 flex min-w-0 flex-col gap-0.5 px-1 pb-3"
      >
        <BrandLockup />
        <span className="font-mono text-[length:var(--text-2xs)] font-bold uppercase tracking-[0.18em] text-[color:var(--color-accent)]">
          BACKOFFICE
        </span>
      </Link>

      {/* Role badge */}
      {role && (
        <div className="mx-1 mb-2 rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-2 py-1.5">
          <div className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
            Rol
          </div>
          <div className="mt-0.5 text-[12px] font-semibold text-[color:var(--color-text-strong)]">
            {ROLE_LABEL[role] ?? role}
          </div>
        </div>
      )}

      {/* Nav */}
      <nav className="-mx-1 flex-1 overflow-y-auto px-1">
        {ADMIN_NAV.map((sec) => {
          const visibleItems = sec.items.filter((it) => isLeafVisible(it, has));
          if (visibleItems.length === 0) return null;
          return (
            <div key={sec.sectionId}>
              <SectionHeader
                section={t.sections[sec.sectionId]}
                color={ADMIN_SECTION_COLORS[sec.color]}
              />
              {visibleItems.map((it) => (
                <NavTree key={it.id} item={it} pathname={pathname} has={has} t={t} depth={0} />
              ))}
            </div>
          );
        })}
      </nav>

      <div className="mt-2 border-t border-[color:var(--color-border)] pt-2.5 px-1 text-[11px] text-[color:var(--color-text-faint)]">
        {process.env.NODE_ENV === 'production' ? 'prod' : 'dev'}
      </div>
    </aside>
  );
}

const ROLE_LABEL: Record<string, string> = {
  super_admin: 'Super Admin',
  platform_admin: 'Platform Admin',
  compliance_officer: 'Compliance',
  dpo: 'DPO',
  media_ops: 'Media Ops',
  partner_ops: 'Partner Ops',
  sales_internal: 'Sales Internal',
};

function isActive(pathname: string, route: string): boolean {
  if (route === pathname) return true;
  return pathname.startsWith(`${route}/`);
}

function isLeafVisible(item: AdminNavLeaf, has: (permission: AdminPermission) => boolean): boolean {
  const selfVisible = !item.requires || has(item.requires);
  const childVisible = item.children?.some((child) => isLeafVisible(child, has)) ?? false;
  return selfVisible || childVisible;
}

function SectionHeader({ section, color }: { section: string; color: string }) {
  return (
    <div className="flex items-center gap-2 px-2.5 pb-1.5 pt-3">
      <span
        className="h-[10px] w-[3px] shrink-0 rounded-full"
        style={{ background: color }}
        aria-hidden="true"
      />
      <span className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-faint)]">
        {section}
      </span>
    </div>
  );
}

function NavTree({
  item,
  pathname,
  has,
  t,
  depth,
}: {
  item: AdminNavLeaf;
  pathname: string;
  has: (permission: AdminPermission) => boolean;
  t: NavDict;
  depth: number;
}) {
  const active = isActive(pathname, item.route);
  const visibleChildren = item.children?.filter((child) => isLeafVisible(child, has)) ?? [];

  return (
    <div>
      <NavItem item={item} label={navLabel(t, item)} active={active} depth={depth} />
      {visibleChildren.length > 0 && (
        <div className="mt-0.5 flex flex-col">
          {visibleChildren.map((child) => (
            <NavTree
              key={child.id}
              item={child}
              pathname={pathname}
              has={has}
              t={t}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// Resuelve la label de un leaf por id desde el diccionario nav. Fallback al
// `label` estático de nav-config si el id no estuviera mapeado (defensa por si
// se añade un item nuevo sin entrada de diccionario).
function navLabel(t: NavDict, item: AdminNavLeaf): string {
  return (t.items as Record<string, string>)[item.id] ?? item.label;
}

function NavItem({
  item,
  label,
  active,
  depth,
}: {
  item: AdminNavLeaf;
  label: string;
  active: boolean;
  depth: number;
}) {
  return (
    <Link
      href={item.route}
      aria-current={active ? 'page' : undefined}
      data-component-id={`CMP-R025-NAV-Item-${item.id}`}
      className={cn(
        'group relative mb-0.5 flex items-center gap-2.5 rounded-lg py-1.5 transition-all duration-150',
        depth === 0 ? 'px-2.5' : 'ml-4 px-2',
        active
          ? 'bg-[color-mix(in_srgb,var(--color-primary)_8%,transparent)]'
          : 'hover:bg-[color:var(--color-surface-muted)]',
      )}
    >
      {active && (
        <span
          className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-[color:var(--color-primary)]"
          aria-hidden="true"
        />
      )}
      <span
        className={cn(
          'flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-all duration-150',
          active && 'shadow-[var(--shadow-sm)]',
        )}
        style={{
          background: active
            ? 'color-mix(in srgb, var(--color-primary) 16%, transparent)'
            : 'color-mix(in srgb, var(--color-text-muted) 10%, transparent)',
          color: active ? 'var(--color-primary)' : 'var(--color-text-muted)',
        }}
      >
        <Icon name={item.icon as IconName} size={13} strokeWidth={2} />
      </span>
      <span
        className={cn(
          'flex-1 truncate text-[12.5px] tracking-[-0.005em]',
          depth > 0 && 'text-[11.5px]',
          active
            ? 'font-semibold text-[color:var(--color-primary)]'
            : 'font-medium text-[color:var(--color-text)]',
        )}
      >
        {label}
      </span>
    </Link>
  );
}
