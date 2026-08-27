'use client';

import type { AdminUserListItem } from '@/features/admin/api/contracts/users.contract';
import { AutoSkeleton, Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { useMemo, useState } from 'react';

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

type SortDirection = 'desc' | 'asc' | null;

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

  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const sortedItems = useMemo(() => {
    if (!sortDirection) return items;
    return [...items].sort((a, b) => {
      const dateA = new Date(a.createdAt).getTime();
      const dateB = new Date(b.createdAt).getTime();
      return sortDirection === 'asc' ? dateA - dateB : dateB - dateA;
    });
  }, [items, sortDirection]);

  function toggleSort() {
    setSortDirection((prev) => (prev === 'desc' ? 'asc' : 'desc'));
  }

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
            <Th className="w-24">Activo</Th>
            <Th className="w-32 cursor-pointer hover:text-[color:var(--color-text)] transition-colors group" onClick={toggleSort}>
              <div className="flex items-center gap-1">
                Registro
                <Icon
                  name={sortDirection === 'asc' ? 'chevron-up' : 'chevron-down'}
                  size={12}
                  className={cn('transition-opacity', sortDirection ? 'opacity-100' : 'opacity-0 group-hover:opacity-40')}
                />
              </div>
            </Th>
            <Th className="w-32">Last login</Th>
          </tr>
        </thead>
        <tbody>
          {loading && items.length === 0 && (
            <tr>
              <td colSpan={7} className="px-3 py-4">
                <AutoSkeleton variant="table" rows={4} cols={7} />
              </td>
            </tr>
          )}
          {!loading && items.length === 0 && (
            <tr>
              <td
                colSpan={7}
                className="px-3 py-8 text-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]"
              >
                Sin resultados con los filtros aplicados
              </td>
            </tr>
          )}
          {sortedItems.map((item) => {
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
                    className="text-left font-mono text-[12px] text-[color:var(--color-text)] hover:text-[color:var(--color-olive)] hover:underline"
                  >
                    {item.email}
                  </button>
                </Td>
                <Td>{item.name}</Td>
                <Td>
                  <div className="flex flex-wrap gap-0.5">
                    {item.roles.length > 0 ? (
                      item.roles.map((r) => (
                        <span
                          key={r}
                          className="rounded-sm bg-[color:var(--color-surface-muted)] px-1 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.06em] text-[color:var(--color-text-muted)]"
                        >
                          {r}
                        </span>
                      ))
                    ) : (
                      <span className="text-[11px] text-[color:var(--color-text-faint)]">
                        Sin roles activos
                      </span>
                    )}
                  </div>
                </Td>
                <Td>
                  {item.isActive ? (
                    <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[color:var(--color-olive)]">
                      Activo
                    </span>
                  ) : (
                    <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[color:var(--color-olive)]">
                      Suspendido
                    </span>
                  )}
                </Td>
                <Td>
                  <span className="font-mono text-[11px] tabular-nums text-[color:var(--color-text-muted)]">
                    {formatDate(item.createdAt)}
                  </span>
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

function Th({ children, className, onClick }: { children: React.ReactNode; className?: string; onClick?: () => void }) {
  return (
    <th
      onClick={onClick}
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

function formatDate(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleDateString('es-ES', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
