'use client';

import { AdminUserBulkToolbar } from '@/components/admin/admin-user-bulk-toolbar';
import { AdminUserDrawer } from '@/components/admin/admin-user-drawer';
import {
  AdminUserFilterBar,
  DEFAULT_QUERY_FORM,
  EMPTY_FILTERS,
  type UserFilters,
  type UserQueryForm,
} from '@/components/admin/admin-user-filter-bar';
import { AdminUsersTable } from '@/components/admin/admin-users-table';
import {
  type AdminUserListItem,
  type AdminUserListResponse,
  adminUserBulk,
  adminUserBulkForceLogout,
  adminUserBulkReactivate,
  adminUserBulkSuspend,
  fetchAdminUserList,
} from '@/features/admin/api/contracts/users.contract';
import { emitAudit } from '@/lib/admin/audit-client';
import { useRequirePermission } from '@/lib/admin/use-require-permission';
import { logError } from '@/lib/log-error';
import { Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { useCallback, useEffect, useMemo, useState } from 'react';

export default function AdminUsersPage() {
  useRequirePermission('users.read');

  const [localFilters, setLocalFilters] = useState<UserFilters>(EMPTY_FILTERS);
  const [queryForm, setQueryForm] = useState<UserQueryForm>(DEFAULT_QUERY_FORM);
  const [appliedQuery, setAppliedQuery] = useState<UserQueryForm>(DEFAULT_QUERY_FORM);
  const [skip, setSkip] = useState(0);
  const [response, setResponse] = useState<AdminUserListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [drawerUser, setDrawerUser] = useState<AdminUserListItem | null>(null);

  const loadUsers = useCallback(async (nextSkip: number, query: UserQueryForm) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminUserList({
        cursor: String(nextSkip),
        limit: query.take,
        role: query.role ?? undefined,
        status: query.status ?? undefined,
        sort: 'created_desc',
      });
      setResponse(data);
      setSkip(nextSkip);
    } catch (err) {
      logError('admin-users', err);
      setError('No se pudieron cargar los usuarios.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers(0, DEFAULT_QUERY_FORM);
    setSelectedIds(new Set());
  }, [loadUsers]);

  const allItems = useMemo(() => response?.items ?? [], [response]);

  const roleOptions = useMemo(
    () => Array.from(new Set(allItems.flatMap((u) => u.roles))).sort(),
    [allItems],
  );

  const filtered = useMemo(() => {
    const q = localFilters.q.trim().toLowerCase();
    if (!q) return allItems;
    return allItems.filter((u) =>
      [u.email, u.name, u.id, u.roles.join(' ')].join(' ').toLowerCase().includes(q),
    );
  }, [allItems, localFilters]);

  const selectedUsers = useMemo(
    () => allItems.filter((item) => selectedIds.has(item.id)),
    [allItems, selectedIds],
  );

  const selectedActiveIds = useMemo(
    () => selectedUsers.filter((item) => item.isActive).map((item) => item.id),
    [selectedUsers],
  );

  const selectedSuspendedIds = useMemo(
    () => selectedUsers.filter((item) => !item.isActive).map((item) => item.id),
    [selectedUsers],
  );

  const selectedWithActiveSessionIds = useMemo(
    () => selectedUsers.filter((item) => item.hasActiveSession).map((item) => item.id),
    [selectedUsers],
  );

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleSelectAll() {
    setSelectedIds((prev) => {
      const allVisible = filtered.length > 0 && filtered.every((i) => prev.has(i.id));
      if (allVisible) return new Set();
      return new Set(filtered.map((i) => i.id));
    });
  }

  const selectedItems = useMemo(
    () => allItems.filter((u) => selectedIds.has(u.id)),
    [allItems, selectedIds],
  );
  const selectedActive = useMemo(
    () => selectedItems.filter((u) => u.isActive).length,
    [selectedItems],
  );
  const selectedSuspended = useMemo(
    () => selectedItems.filter((u) => !u.isActive).length,
    [selectedItems],
  );

  async function handleBulkSuspend() {
    if (selectedActiveIds.length === 0) return;

    const rawReason = window.prompt(
      'Motivo de suspensión (opcional, mínimo 10 caracteres si se informa):',
      '',
    );
    if (rawReason === null) return;

    const reason = rawReason.trim();
    if (reason.length > 0 && reason.length < 10) {
      setError('El motivo debe tener al menos 10 caracteres.');
      return;
    }

    await adminUserBulkSuspend(selectedActiveIds, reason || undefined);
    await emitAudit({
      action: 'admin.users.bulk_suspend',
      entity: { type: 'user_bulk', id: `${selectedActiveIds.length}_users` },
      severity: 'WARN',
      reason: `Bulk suspend ${selectedActiveIds.length} usuarios`,
    });
    setSelectedIds(new Set());
    void loadUsers(skip, appliedQuery);
  }

  async function handleBulkReactivate() {
    if (selectedSuspendedIds.length === 0) return;
    await adminUserBulkReactivate(selectedSuspendedIds);
    await emitAudit({
      action: 'admin.users.bulk_reactivate',
      entity: { type: 'user_bulk', id: `${selectedSuspendedIds.length}_users` },
      severity: 'INFO',
      reason: `Bulk reactivate ${selectedSuspendedIds.length} usuarios`,
    });
    setSelectedIds(new Set());
    void loadUsers(skip, appliedQuery);
  }

  async function handleBulkForceLogout() {
    if (selectedWithActiveSessionIds.length === 0) return;
    await adminUserBulkForceLogout(selectedWithActiveSessionIds);
    await emitAudit({
      action: 'admin.users.bulk_force_logout',
      entity: { type: 'user_bulk', id: `${selectedWithActiveSessionIds.length}_users` },
      severity: 'WARN',
      reason: `Bulk force logout ${selectedWithActiveSessionIds.length} usuarios`,
    });
    setSelectedIds(new Set());
    void loadUsers(skip, appliedQuery);
  }

  async function handleBulkBroadcast() {
    if (selectedIds.size === 0) return;
    await adminUserBulk({
      user_ids: Array.from(selectedIds),
      action: 'broadcast_inapp',
      payload: { template: 'mock-template-id' },
    });
    await emitAudit({
      action: 'admin.users.bulk_broadcast',
      entity: { type: 'user_bulk', id: `${selectedIds.size}_users` },
      severity: 'INFO',
    });
    setSelectedIds(new Set());
  }

  function handleBulkExport() {
    if (selectedIds.size === 0) return;
    const rows = [
      ['id', 'email', 'name', 'roles', 'is_active'],
      ...allItems
        .filter((i) => selectedIds.has(i.id))
        .map((i) => [i.id, i.email, i.name, i.roles.join('|'), String(i.isActive)]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tv-admin-users-export-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    void emitAudit({
      action: 'admin.users.bulk_export',
      entity: { type: 'user_bulk', id: `${selectedIds.size}_users` },
      severity: 'INFO',
    });
  }

  function handleSearch() {
    setAppliedQuery(queryForm);
    setSelectedIds(new Set());
    void loadUsers(0, queryForm);
  }

  function handlePrevPage() {
    const nextSkip = Math.max(0, skip - appliedQuery.take);
    void loadUsers(nextSkip, appliedQuery);
  }

  function handleNextPage() {
    if (response?.nextCursor === null) return;
    void loadUsers(skip + appliedQuery.take, appliedQuery);
  }

  return (
    <>
      <div className="flex flex-col gap-4">
        <AdminUserFilterBar
          localFilters={localFilters}
          queryForm={queryForm}
          onLocalFiltersChange={setLocalFilters}
          onQueryFormChange={setQueryForm}
          onSubmit={handleSearch}
          loading={loading}
          totalCount={filtered.length}
          roleOptions={roleOptions}
        />

        {error && (
          <div
            role="alert"
            className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-[12.5px]"
          >
            {error}
            <button
              type="button"
              onClick={() => void loadUsers(skip, appliedQuery)}
              className="ml-2 underline hover:text-[color:var(--color-primary)]"
            >
              Reintentar
            </button>
          </div>
        )}

        <AdminUsersTable
          items={filtered}
          selectedIds={selectedIds}
          onToggleSelect={toggleSelect}
          onToggleSelectAll={toggleSelectAll}
          onRowClick={(user) => setDrawerUser(user)}
          loading={loading}
        />

        {response && (response.nextCursor !== null || skip > 0 || allItems.length > 0) && (
          <Pagination
            shown={filtered.length}
            loadedAll={allItems.length}
            hasPrev={skip > 0}
            hasNext={response.nextCursor !== null}
            loading={loading}
            onPrev={handlePrevPage}
            onNext={handleNextPage}
          />
        )}
      </div>

      <AdminUserBulkToolbar
        selectedCount={selectedIds.size}
        selectedActive={selectedActive}
        selectedSuspended={selectedSuspended}
        forceLogoutCount={selectedWithActiveSessionIds.length}
        onClear={() => setSelectedIds(new Set())}
        onSuspend={() => void handleBulkSuspend()}
        onReactivate={() => void handleBulkReactivate()}
        onForceLogout={() => void handleBulkForceLogout()}
        onBroadcast={() => void handleBulkBroadcast()}
        onExport={() => handleBulkExport()}
      />

      <AdminUserDrawer
        userId={drawerUser?.id ?? null}
        summaryUser={drawerUser}
        open={drawerUser !== null}
        onOpenChange={(open) => !open && setDrawerUser(null)}
      />
    </>
  );
}

interface PaginationProps {
  shown: number;
  loadedAll: number;
  hasPrev: boolean;
  hasNext: boolean;
  loading: boolean;
  onPrev: () => void;
  onNext: () => void;
}

function Pagination({
  shown,
  loadedAll,
  hasPrev,
  hasNext,
  loading,
  onPrev,
  onNext,
}: PaginationProps) {
  return (
    <div
      className="flex items-center justify-between rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-3 py-2"
      data-component-id="CMP-R025.C02-Pagination"
    >
      <span className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[color:var(--color-text-muted)]">
        Mostrando {shown.toLocaleString('es-ES')}
        {shown !== loadedAll ? ` de ${loadedAll.toLocaleString('es-ES')} cargados` : ''}
      </span>
      <div className="flex gap-1">
        <PaginationButton
          onClick={onPrev}
          disabled={loading || !hasPrev}
          icon="chevron"
          rotate
          label="Anterior"
        />
        <PaginationButton
          onClick={onNext}
          disabled={loading || !hasNext}
          icon="chevron"
          label="Siguiente"
          dataId="CMP-R025.C02-Pagination-Next"
        />
      </div>
    </div>
  );
}

function PaginationButton({
  onClick,
  disabled,
  icon,
  label,
  rotate,
  dataId,
}: {
  onClick: () => void;
  disabled?: boolean;
  icon: 'chevron';
  label: string;
  rotate?: boolean;
  dataId?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      data-component-id={dataId}
      className="flex h-7 items-center gap-1 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 text-[11px] font-semibold transition-colors hover:border-[color:var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-40"
    >
      <Icon name={icon} size={11} strokeWidth={2.25} className={cn(rotate && 'rotate-180')} />
      {label}
    </button>
  );
}
