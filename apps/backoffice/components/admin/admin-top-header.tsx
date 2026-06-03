'use client';

import { Icon } from '@/components/ui/icon';
import { backofficeLogoutRequest } from '@/features/admin/api/contracts/backoffice-auth.contract';
import { isMockAdminApi } from '@/lib/admin/auth-mode';
import { useAdminPermissionStore } from '@/lib/admin/permission-store';
import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { useAdminSessionStore } from '@/lib/admin/session-store';
import { cn } from '@/lib/utils/cn';
import { useRouter } from 'next/navigation';

// CMP-R025-NAV-TopHeader — header admin con brand · breadcrumb · status badges · UserMenu.
// 56px de alto · borde inferior. Banner dev "modo path-based" si NODE_ENV !== production.

interface AdminTopHeaderProps {
  pageTitle?: string;
  crumb?: string;
}

export function AdminTopHeader({ pageTitle, crumb }: AdminTopHeaderProps) {
  const router = useRouter();
  const user = useAdminSessionStore((s) => s.user);
  const twoFactorVerified = useAdminSessionStore((s) => s.twoFactorVerified);
  const logout = useAdminSessionStore((s) => s.logout);
  const setRole = useAdminPermissionStore((s) => s.setRole);
  const isMockApi = isMockAdminApi();

  const isDev = process.env.NODE_ENV !== 'production';

  async function handleLogout() {
    if (!isMockApi) {
      try {
        await backofficeLogoutRequest();
      } catch (error) {
        console.warn('[admin-top-header] backoffice logout failed:', error);
      }
    }
    logout();
    setRole(null);
    router.push(`${ADMIN_ROUTES.login()}?logout=1`);
  }

  return (
    <header
      className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-3 border-b border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-5"
      data-component-id="CMP-R025-NAV-TopHeader"
    >
      {/* Title + crumb */}
      <div className="flex min-w-0 flex-1 flex-col">
        {crumb && (
          <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[color:var(--color-text-faint)]">
            {crumb}
          </span>
        )}
        {pageTitle && (
          <h1 className="truncate text-[15.5px] font-semibold leading-tight tracking-[-0.015em] text-[color:var(--color-text-strong)]">
            {pageTitle}
          </h1>
        )}
      </div>

      {/* Status badges */}
      <div className="flex items-center gap-2">
        {isDev && (
          <Badge tone="info" title="Dev mode · path-based · subdomain real solo en staging+prod">
            DEV PATH
          </Badge>
        )}
        {!twoFactorVerified && (
          <Badge
            tone="warn"
            title={isMockApi ? '2FA no verificado en esta sesión' : 'Sesión no verificada'}
          >
            {isMockApi ? '2FA OFF' : 'AUTH OFF'}
          </Badge>
        )}
        {twoFactorVerified && (
          <Badge tone="success" title={isMockApi ? '2FA verificado' : 'Sesión activa'}>
            {isMockApi ? '2FA ✓' : 'AUTH ✓'}
          </Badge>
        )}
      </div>

      {/* User trigger */}
      {user && (
        <div className="ml-1 flex items-center gap-2 rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-2 py-1">
          <div
            className="flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold text-white shadow-[var(--shadow-sm)]"
            style={{
              background:
                'linear-gradient(135deg, var(--color-primary), var(--color-primary-deep))',
            }}
          >
            {initials(user.name)}
          </div>
          <div className="flex flex-col">
            <span className="text-[12px] font-semibold leading-tight text-[color:var(--color-text-strong)]">
              {user.name}
            </span>
            <span className="font-mono text-[9.5px] uppercase tracking-[0.08em] text-[color:var(--color-text-faint)]">
              {user.email}
            </span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Cerrar sesión admin"
            aria-label="Cerrar sesión admin"
            className="ml-1 flex h-7 w-7 items-center justify-center rounded-md text-[color:var(--color-text-muted)] transition-colors hover:bg-[color:var(--color-surface)] hover:text-[color:var(--color-primary)]"
          >
            <Icon name="logout" size={14} strokeWidth={2} />
          </button>
        </div>
      )}
    </header>
  );
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || 'A';
}

function Badge({
  children,
  tone,
  title,
}: {
  children: React.ReactNode;
  tone: 'info' | 'warn' | 'success' | 'danger';
  title?: string;
}) {
  const styles: Record<typeof tone, string> = {
    info: 'bg-[color:var(--color-primary-soft)] text-[color:var(--color-primary)]',
    warn: 'bg-[color:var(--color-accent-soft)] text-[color:var(--color-primary-deep)]',
    success: 'bg-[color:var(--color-accent-soft)] text-[color:var(--color-accent)]',
    danger: 'bg-[color:var(--color-accent-soft)] text-[color:var(--color-primary-deep)]',
  };
  return (
    <span
      title={title}
      className={cn(
        'rounded-md px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.08em]',
        styles[tone],
      )}
    >
      {children}
    </span>
  );
}
