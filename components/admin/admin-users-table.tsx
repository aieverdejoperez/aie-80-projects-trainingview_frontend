'use client';

import { Icon } from '@/components/ui/icon';
import type { AdminUserListItem } from '@/features/admin/api/contracts/users.contract';
import { cn } from '@/lib/utils/cn';

// CMP-R025.C02-UsersTable — tabla densa con bulk select + row actions.
// Sin virtualización (paginación 50/página · ver EJ-09 para audit_log virtualizado).

interface AdminUsersTableProps {
  items: AdminUserListItem[];
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
  onToggleSelectAll: () => void;
  onRowClick: (id: string) => void;
  onImpersonate: (item: AdminUserListItem) => void;
  onSuspend: (item: AdminUserListItem) => void;
  onAnonymize: (item: AdminUserListItem) => void;
  loading?: boolean;
}

export function AdminUsersTable({
  items,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  onRowClick,
  onImpersonate,
  onSuspend,
  onAnonymize,
  loading,
}: AdminUsersTableProps) {
  const allSelected = items.length > 0 && items.every((i) => selectedIds.has(i.id));
  const someSelected = items.some((i) => selectedIds.has(i.id));

  return (
    <div
      className="overflow-hidden rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)]"
      data-component-id="CMP-R025.C02-UsersTable"
    >
      <table className="w-full text-[12.5px]">
        <thead className="sticky top-0 bg-[color:var(--color-surface-muted)]">
          <tr>
            <Th className="w-8">
              <input
                type="checkbox"
                checked={allSelected}
                ref={(el) => {
                  if (el) el.indeterminate = !allSelected && someSelected;
                }}
                onChange={onToggleSelectAll}
                aria-label="Seleccionar todas las filas visibles"
                className="h-3.5 w-3.5 rounded border-[color:var(--color-border)] accent-[color:var(--color-primary)]"
                data-component-id="CMP-R025.C02-UsersTable-SelectAll"
              />
            </Th>
            <Th>Email</Th>
            <Th>Nombre</Th>
            <Th>Roles</Th>
            <Th>Plan</Th>
            <Th className="w-12">País</Th>
            <Th className="w-14">2FA</Th>
            <Th className="w-20">KYC</Th>
            <Th className="w-24">Activo</Th>
            <Th className="w-32">Last login</Th>
            <Th className="w-32">Acciones</Th>
          </tr>
        </thead>
        <tbody>
          {loading && items.length === 0 && (
            <tr>
              <td
                colSpan={11}
                className="px-3 py-8 text-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]"
              >
                Cargando…
              </td>
            </tr>
          )}
          {!loading && items.length === 0 && (
            <tr>
              <td
                colSpan={11}
                className="px-3 py-8 text-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]"
              >
                Sin resultados con los filtros aplicados
              </td>
            </tr>
          )}
          {items.map((item) => {
            const selected = selectedIds.has(item.id);
            return (
              <tr
                key={item.id}
                className={cn(
                  'border-t border-[color:var(--color-border-soft)] transition-colors',
                  selected
                    ? 'bg-[color-mix(in_srgb,var(--color-primary)_6%,transparent)]'
                    : 'hover:bg-[color:var(--color-surface-muted)]',
                )}
                data-component-id={`CMP-R025.C02-UsersTable-Row-${item.id}`}
              >
                <Td className="w-8">
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => onToggleSelect(item.id)}
                    onClick={(e) => e.stopPropagation()}
                    aria-label={`Seleccionar ${item.email}`}
                    className="h-3.5 w-3.5 rounded border-[color:var(--color-border)] accent-[color:var(--color-primary)]"
                  />
                </Td>
                <Td>
                  <button
                    type="button"
                    onClick={() => onRowClick(item.id)}
                    className="text-left font-mono text-[12px] text-[color:var(--color-text)] hover:text-[color:var(--color-primary)] hover:underline"
                  >
                    {item.email}
                  </button>
                </Td>
                <Td>{item.name}</Td>
                <Td>
                  <div className="flex flex-wrap gap-0.5">
                    {item.roles.map((r) => (
                      <span
                        key={r}
                        className="rounded-sm bg-[color:var(--color-surface-muted)] px-1 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.06em] text-[color:var(--color-text-muted)]"
                      >
                        {r}
                      </span>
                    ))}
                  </div>
                </Td>
                <Td>
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[color:var(--color-text-muted)]">
                    {item.plan}
                  </span>
                </Td>
                <Td>
                  <span className="font-mono text-[10.5px] uppercase">{item.country}</span>
                </Td>
                <Td>
                  <span
                    className="inline-flex h-4 w-7 items-center rounded-full px-0.5"
                    style={{
                      background: item.is2faEnabled
                        ? 'color-mix(in srgb, var(--color-accent) 35%, transparent)'
                        : 'color-mix(in srgb, var(--color-text-muted) 18%, transparent)',
                    }}
                    aria-label={item.is2faEnabled ? '2FA activado' : '2FA desactivado'}
                  >
                    <span
                      className="h-3 w-3 rounded-full bg-[color:var(--color-surface)]"
                      style={{
                        marginLeft: item.is2faEnabled ? 'auto' : '0',
                      }}
                    />
                  </span>
                </Td>
                <Td>
                  <KycBadge status={item.kycStatus} />
                </Td>
                <Td>
                  {item.isActive ? (
                    <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[color:var(--color-accent)]">
                      Activo
                    </span>
                  ) : (
                    <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[color:var(--color-primary-deep)]">
                      Suspendido
                    </span>
                  )}
                </Td>
                <Td>
                  <span className="font-mono text-[11px] tabular-nums text-[color:var(--color-text-muted)]">
                    {item.lastLoginAt ? (
                      formatRelative(item.lastLoginAt)
                    ) : (
                      <span className="text-[color:var(--color-text-faint)]">nunca</span>
                    )}
                  </span>
                </Td>
                <Td>
                  <div className="flex gap-1">
                    <RowActionButton
                      onClick={() => onImpersonate(item)}
                      label="Impersonate"
                      icon="profile"
                      data-component-id="CMP-R025.C02-RowAction-Impersonate"
                    />
                    {item.isActive && (
                      <RowActionButton
                        onClick={() => onSuspend(item)}
                        label="Suspender"
                        icon="logout"
                        tone="warning"
                        data-component-id="CMP-R025.C02-RowAction-Suspend"
                      />
                    )}
                    <RowActionButton
                      onClick={() => onAnonymize(item)}
                      label="Anonimizar"
                      icon="privacy"
                      tone="danger"
                      data-component-id="CMP-R025.C02-RowAction-Anonymize"
                    />
                  </div>
                </Td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Th({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <th
      className={cn(
        'px-3 py-2 text-left font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]',
        className,
      )}
    >
      {children}
    </th>
  );
}

function Td({ children, className }: { children: React.ReactNode; className?: string }) {
  return <td className={cn('px-3 py-2 text-[color:var(--color-text)]', className)}>{children}</td>;
}

function KycBadge({ status }: { status: AdminUserListItem['kycStatus'] }) {
  const styles: Record<AdminUserListItem['kycStatus'], { label: string; color: string }> = {
    verified: { label: 'OK', color: 'var(--color-accent)' },
    pending: { label: 'Pendiente', color: 'var(--color-primary)' },
    rejected: { label: 'Rechaz', color: 'var(--color-primary-deep)' },
    na: { label: '—', color: 'var(--color-text-faint)' },
  };
  const s = styles[status];
  return (
    <span
      className="rounded-sm px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.06em]"
      style={{
        background: `color-mix(in srgb, ${s.color} 14%, transparent)`,
        color: s.color,
      }}
    >
      {s.label}
    </span>
  );
}

interface RowActionButtonProps {
  onClick: () => void;
  label: string;
  icon: 'profile' | 'logout' | 'privacy';
  tone?: 'default' | 'warning' | 'danger';
  'data-component-id'?: string;
}

function RowActionButton({
  onClick,
  label,
  icon,
  tone = 'default',
  ...rest
}: RowActionButtonProps) {
  const color =
    tone === 'danger'
      ? 'var(--color-primary-deep)'
      : tone === 'warning'
        ? 'var(--color-primary)'
        : 'var(--color-text-muted)';
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className="flex h-6 w-6 items-center justify-center rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] transition-colors hover:border-[color:var(--color-primary)]"
      style={{ color }}
      data-component-id={rest['data-component-id']}
    >
      <Icon name={icon} size={11} strokeWidth={2.25} />
    </button>
  );
}

function formatRelative(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diffMs / (24 * 60 * 60 * 1000));
  if (days === 0) return 'hoy';
  if (days === 1) return 'ayer';
  if (days < 30) return `${days}d`;
  if (days < 365) return `${Math.floor(days / 30)}mes`;
  return `${Math.floor(days / 365)}año`;
}
