'use client';

import { backofficeLogoutRequest } from '@/features/admin/api/contracts/backoffice-auth.contract';
import { isMockAdminApi } from '@/lib/admin/auth-mode';
import { useAdminPermissionStore } from '@/lib/admin/permission-store';
import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { useAdminSessionStore } from '@/lib/admin/session-store';
import { Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { useRouter } from 'next/navigation';

// CMP-R025-NAV-TopHeader — header admin con brand · breadcrumb · status badges · UserMenu.
// 56px de alto · borde inferior. Banner dev "modo path-based" si NODE_ENV !== production.

interface AdminTopHeaderProps {
  pageTitle?: string;
}

export function AdminTopHeader({ pageTitle }: AdminTopHeaderProps) {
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
      {/* Title */}
      <div className="flex min-w-0 flex-1 flex-col">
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
            className="flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold text-[color:var(--color-on-primary)] shadow-[var(--shadow-sm)]"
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
  // Cada tono se distingue por su FONDO semántico, no por la tinta. Antes los tres
  // últimos compartían `--color-accent-soft` y sólo cambiaba el color del texto:
  //   · `success` era lima sobre lima pálido -> 1,12:1, invisible (medido en el DOM).
  //   · `warn` y `danger` quedaban idénticos byte a byte (#f4ffcc + #000, 20,02:1),
  //     así que un aviso de peligro se veía igual que uno de advertencia y el color
  //     dejaba de significar nada.
  // Los pares `-soft`/`-strong` son invariantes a propósito (ver theme.css): el fondo
  // claro no cambia entre temas y la tinta no se vuelve blanca en los oscuros.
  const styles: Record<typeof tone, string> = {
    info: 'bg-[color:var(--color-info-soft)] text-[color:var(--color-info-strong)]',
    warn: 'bg-[color:var(--color-warn-soft)] text-[color:var(--color-warn-strong)]',
    success: 'bg-[color:var(--color-success-soft)] text-[color:var(--color-success-strong)]',
    danger: 'bg-[color:var(--color-danger-soft)] text-[color:var(--color-danger-strong)]',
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
