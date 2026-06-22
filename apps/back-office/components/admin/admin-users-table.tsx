'use client';

import type { AdminUserListItem } from '@/features/admin/api/contracts/users.contract';
import { cn } from '@shared/utils/cn';

// CMP-R025.C02-UsersTable — tabla densa con bulk select. Sin columnas KYC ni Acciones
// (retiradas a petición de producto 2026-06-22). El detalle/mutations se gestionan
// desde el drawer (click en la fila), no en columna de acciones.

interface AdminUsersTableProps {
  items: AdminUserListItem[];
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
  onToggleSelectAll: () => void;
  onRowClick: (user: AdminUserListItem) => void;
  loading?: boolean;
}

export function AdminUsersTable({
  items,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  onRowClick,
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
            <Th className="w-24">Activo</Th>
            <Th className="w-32">Last login</Th>
          </tr>
        </thead>
        <tbody>
          {loading && items.length === 0 && (
            <tr>
              <td
                colSpan={9}
                className="px-3 py-8 text-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]"
              >
                Cargando…
              </td>
            </tr>
          )}
          {!loading && items.length === 0 && (
            <tr>
              <td
                colSpan={9}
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
                    onClick={() => onRowClick(item)}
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
                    {item.plan || '—'}
                  </span>
                </Td>
                <Td>
                  <span className="font-mono text-[10.5px] uppercase">{item.country || '—'}</span>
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

function formatRelative(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diffMs / (24 * 60 * 60 * 1000));
  if (days === 0) return 'hoy';
  if (days === 1) return 'ayer';
  if (days < 30) return `${days}d`;
  if (days < 365) return `${Math.floor(days / 30)}mes`;
  return `${Math.floor(days / 365)}año`;
}
