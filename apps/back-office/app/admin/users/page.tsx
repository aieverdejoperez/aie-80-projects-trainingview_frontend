'use client';

import { AdminConfirmDestructiveModal } from '@/components/admin/admin-confirm-destructive-modal';
import { AdminImpersonateConfirmModal } from '@/components/admin/admin-impersonate-confirm-modal';
import { AdminShell } from '@/components/admin/admin-shell';
import { AdminUserBulkToolbar } from '@/components/admin/admin-user-bulk-toolbar';
import { AdminUserDrawer } from '@/components/admin/admin-user-drawer';
import {
  AdminUserFilterBar,
  EMPTY_FILTERS,
  type UserFilters,
} from '@/components/admin/admin-user-filter-bar';
import { AdminUsersTable } from '@/components/admin/admin-users-table';
import {
  type AdminUserListItem,
  type AdminUserListResponse,
  adminUserAnonymize,
  adminUserBulk,
  adminUserExportRgpd,
  adminUserSuspend,
  fetchAdminUserList,
} from '@/features/admin/api/contracts/users.contract';
import { emitAudit } from '@/lib/admin/audit-client';
import { useRequirePermission } from '@/lib/admin/use-require-permission';
import { logError } from '@/lib/log-error';
import { Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { useCallback, useEffect, useState } from 'react';

// PAGE-R025.C02-users-list — Gestión usuarios real (reemplaza stub EJ-04).
// Detalle: R025_BACKOFFICE_SPEC.md §4.2 + PRD §22.3.2.

export default function AdminUsersPage() {
  useRequirePermission('users.read');

  const [filters, setFilters] = useState<UserFilters>(EMPTY_FILTERS);
  const [response, setResponse] = useState<AdminUserListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [drawerUserId, setDrawerUserId] = useState<string | null>(null);
  const [impersonateTarget, setImpersonateTarget] = useState<AdminUserListItem | null>(null);
  const [suspendTarget, setSuspendTarget] = useState<AdminUserListItem | null>(null);
  const [anonymizeTarget, setAnonymizeTarget] = useState<AdminUserListItem | null>(null);

  const loadUsers = useCallback(
    async (cursor: string | null = null) => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchAdminUserList({
          cursor,
          limit: 50,
          q: filters.q || undefined,
          role: (filters.role as never) ?? undefined,
          status: (filters.status as never) ?? undefined,
          country: filters.country ?? undefined,
          kyc: (filters.kyc as never) ?? undefined,
          twoFA: filters.twoFA ?? undefined,
          sort: 'created_desc',
        });
        setResponse(data);
      } catch (err) {
        logError('admin-users', err);
        setError('No se pudieron cargar los usuarios.');
      } finally {
        setLoading(false);
      }
    },
    [filters],
  );

  useEffect(() => {
    void loadUsers(null);
    setSelectedIds(new Set());
  }, [loadUsers]);

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleSelectAll() {
    if (!response) return;
    setSelectedIds((prev) => {
      const allVisible = response.items.every((i) => prev.has(i.id));
      if (allVisible) return new Set();
      return new Set(response.items.map((i) => i.id));
    });
  }

  async function handleSuspendConfirm() {
    if (!suspendTarget) return;
    await adminUserSuspend(suspendTarget.id, 'Suspendido desde panel admin · motivo mock');
    await emitAudit({
      action: 'admin.users.suspend',
      entity: { type: 'user', id: suspendTarget.id },
      severity: 'WARN',
      reason: 'Suspendido desde panel admin',
      before: { isActive: true },
      after: { isActive: false },
    });
    void loadUsers(null);
  }

  async function handleAnonymizeConfirm() {
    if (!anonymizeTarget) return;
    await adminUserAnonymize(anonymizeTarget.id, 'Anonimizado por solicitud RGPD Art.17');
    await emitAudit({
      action: 'admin.users.anonymize',
      entity: { type: 'user', id: anonymizeTarget.id },
      severity: 'CRITICAL',
      reason: 'RGPD Art.17 deletion',
      before: { email: anonymizeTarget.email, name: anonymizeTarget.name },
      after: { email: '[anonymized]', name: '[anonymized]' },
    });
    void loadUsers(null);
  }

  async function handleBulkSuspend() {
    if (selectedIds.size === 0) return;
    await adminUserBulk({
      user_ids: Array.from(selectedIds),
      action: 'suspend',
    });
    await emitAudit({
      action: 'admin.users.bulk_suspend',
      entity: { type: 'user_bulk', id: `${selectedIds.size}_users` },
      severity: 'WARN',
      reason: `Bulk suspend ${selectedIds.size} usuarios`,
    });
    setSelectedIds(new Set());
    void loadUsers(null);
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

  async function handleBulkExport() {
    if (selectedIds.size === 0 || !response) return;
    const rows = [
      ['id', 'email', 'name', 'plan', 'country', 'is_active', 'is_2fa', 'kyc'],
      ...response.items
        .filter((i) => selectedIds.has(i.id))
        .map((i) => [
          i.id,
          i.email,
          i.name,
          i.plan,
          i.country,
          String(i.isActive),
          String(i.is2faEnabled),
          i.kycStatus,
        ]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tv-admin-users-export-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    await emitAudit({
      action: 'admin.users.bulk_export',
      entity: { type: 'user_bulk', id: `${selectedIds.size}_users` },
      severity: 'INFO',
    });
  }

  async function _handleRowExportRgpd(item: AdminUserListItem) {
    const result = await adminUserExportRgpd(item.id);
    await emitAudit({
      action: 'admin.users.export_rgpd',
      entity: { type: 'user', id: item.id },
      severity: 'INFO',
      reason: `Job ${result.job_id} ETA ${result.estimated_minutes}min`,
    });
    alert(
      `Export RGPD iniciado · job_id ${result.job_id} · ETA ${result.estimated_minutes}min · email cuando listo.`,
    );
  }

  return (
    <AdminShell pageTitle="Gestión de usuarios" crumb="R025 · C02">
      <div className="flex flex-col gap-4">
        <AdminUserFilterBar
          filters={filters}
          onChange={setFilters}
          totalCount={response?.totalCount ?? 0}
        />

        {error && (
          <div
            role="alert"
            className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-[12.5px]"
          >
            {error}
            <button
              type="button"
              onClick={() => void loadUsers(null)}
              className="ml-2 underline hover:text-[color:var(--color-primary)]"
            >
              Reintentar
            </button>
          </div>
        )}

        <AdminUsersTable
          items={response?.items ?? []}
          selectedIds={selectedIds}
          onToggleSelect={toggleSelect}
          onToggleSelectAll={toggleSelectAll}
          onRowClick={(id) => setDrawerUserId(id)}
          onImpersonate={(item) => setImpersonateTarget(item)}
          onSuspend={(item) => setSuspendTarget(item)}
          onAnonymize={(item) => setAnonymizeTarget(item)}
          loading={loading}
        />

        {response && (
          <Pagination
            response={response}
            loading={loading}
            onPrev={() => void loadUsers(null)}
            onNext={() => void loadUsers(response.nextCursor)}
          />
        )}
      </div>

      <AdminUserBulkToolbar
        selectedCount={selectedIds.size}
        onClear={() => setSelectedIds(new Set())}
        onSuspend={() => void handleBulkSuspend()}
        onBroadcast={() => void handleBulkBroadcast()}
        onExport={() => void handleBulkExport()}
      />

      <AdminUserDrawer
        userId={drawerUserId}
        open={drawerUserId !== null}
        onOpenChange={(open) => !open && setDrawerUserId(null)}
      />

      {impersonateTarget && (
        <AdminImpersonateConfirmModal
          open={impersonateTarget !== null}
          onOpenChange={(open) => !open && setImpersonateTarget(null)}
          target={{
            id: impersonateTarget.id,
            email: impersonateTarget.email,
            name: impersonateTarget.name,
            role: impersonateTarget.roles[0] ?? 'athlete',
          }}
        />
      )}

      {suspendTarget && (
        <AdminConfirmDestructiveModal
          open={suspendTarget !== null}
          onOpenChange={(open) => !open && setSuspendTarget(null)}
          title={`Suspender a ${suspendTarget.name}`}
          description={`La cuenta ${suspendTarget.email} dejará de poder iniciar sesión. La acción es reversible (botón "Reactivar"). Queda registrada en audit_log.`}
          confirmWord="SUSPENDER"
          confirmLabel="Suspender cuenta"
          tone="warning"
          onConfirm={handleSuspendConfirm}
        />
      )}

      {anonymizeTarget && (
        <AdminConfirmDestructiveModal
          open={anonymizeTarget !== null}
          onOpenChange={(open) => !open && setAnonymizeTarget(null)}
          title={`Anonimizar a ${anonymizeTarget.name}`}
          description={`Esta acción es IRREVERSIBLE. PII de ${anonymizeTarget.email} se elimina (Art.17 RGPD), reseñas se anonimizan, audit log conserva trazabilidad técnica.`}
          confirmWord="ANONIMIZAR"
          confirmLabel="Anonimizar usuario"
          tone="danger"
          onConfirm={handleAnonymizeConfirm}
        />
      )}
    </AdminShell>
  );
}

interface PaginationProps {
  response: AdminUserListResponse;
  loading: boolean;
  onPrev: () => void;
  onNext: () => void;
}

function Pagination({ response, loading, onPrev, onNext }: PaginationProps) {
  const showingFrom = response.items.length === 0 ? 0 : 1;
  const showingTo = response.items.length;
  return (
    <div
      className="flex items-center justify-between rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-3 py-2"
      data-component-id="CMP-R025.C02-Pagination"
    >
      <span className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[color:var(--color-text-muted)]">
        Mostrando {showingFrom}–{showingTo} de {response.totalCount.toLocaleString('es-ES')}
      </span>
      <div className="flex gap-1">
        <PaginationButton
          onClick={onPrev}
          disabled={loading}
          icon="chevron"
          rotate
          label="Inicio"
        />
        <PaginationButton
          onClick={onNext}
          disabled={loading || response.nextCursor === null}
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
