'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon, type IconName } from '@/components/ui/icon';
import { ADMIN_NAV, ADMIN_SECTION_COLORS, type AdminNavLeaf } from '@/lib/admin/nav-config';
import { useAdminPermissionStore } from '@/lib/admin/permission-store';
import { cn } from '@/lib/utils/cn';

// CMP-R025-NAV-Sidebar — admin sidebar 19 secciones agrupadas (Plataforma · Seguridad · Producto · Negocio).
// Tema admin = data-executive. NO collapsible (admin desktop only ≥1280px).

export function AdminSidebarNav() {
  const pathname = usePathname();
  const role = useAdminPermissionStore((s) => s.role);
  const has = useAdminPermissionStore((s) => s.has);

  return (
    <aside
      className="sticky top-0 z-30 flex h-screen w-60 shrink-0 flex-col border-r border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 pb-3 pt-4"
      aria-label="Navegación backoffice"
      data-component-id="CMP-R025-NAV-Sidebar"
    >
      {/* Brand admin */}
      <div className="mb-3 flex items-center gap-2 px-1 pb-3">
        <div
          className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-[10px] text-[12px] font-extrabold tracking-tight text-white shadow-[var(--shadow-md)]"
          style={{
            background:
              'linear-gradient(135deg, var(--color-primary), var(--color-primary-deep))',
          }}
        >
          <span className="relative z-10">TV</span>
          <span
            className="absolute -bottom-1 -right-1 h-2.5 w-2.5 rounded-full opacity-90 blur-[2px]"
            style={{ background: 'var(--color-accent)' }}
            aria-hidden="true"
          />
        </div>
        <div className="flex min-w-0 flex-col">
          <span
            className="font-[family-name:var(--font-display)] text-[13.5px] font-bold leading-none tracking-[-0.025em] text-[color:var(--color-text-strong)]"
            style={{ textTransform: 'var(--display-transform)' as 'none' }}
          >
            TRAININGVIEW
          </span>
          <span className="mt-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.18em] text-[color:var(--color-accent)]">
            BACKOFFICE
          </span>
        </div>
      </div>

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
          const visibleItems = sec.items.filter(
            (it) => !it.requires || has(it.requires),
          );
          if (visibleItems.length === 0) return null;
          return (
            <div key={sec.section}>
              <SectionHeader section={sec.section} color={ADMIN_SECTION_COLORS[sec.color]} />
              {visibleItems.map((it) => (
                <NavItem key={it.id} item={it} active={isActive(pathname, it.route)} />
              ))}
            </div>
          );
        })}
      </nav>

      <div className="mt-2 border-t border-[color:var(--color-border)] pt-2.5 px-1 text-[11px] text-[color:var(--color-text-faint)]">
        R025 · 19 frames · {process.env.NODE_ENV === 'production' ? 'prod' : 'dev'}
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

function NavItem({ item, active }: { item: AdminNavLeaf; active: boolean }) {
  return (
    <Link
      href={item.route}
      aria-current={active ? 'page' : undefined}
      data-component-id={`CMP-R025-NAV-Item-${item.id}`}
      className={cn(
        'group relative mb-0.5 flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 transition-all duration-150',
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
          active
            ? 'font-semibold text-[color:var(--color-primary)]'
            : 'font-medium text-[color:var(--color-text)]',
        )}
      >
        {item.label}
      </span>
      {item.frame && (
        <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.06em] text-[color:var(--color-text-faint)]">
          {item.frame}
        </span>
      )}
    </Link>
  );
}
