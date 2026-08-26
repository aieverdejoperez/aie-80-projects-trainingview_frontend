'use client';

import { AdminConfirmDestructiveModal } from '@/components/admin/admin-confirm-destructive-modal';
import {
  AdminUserBroadcastDialog,
  type AdminUserBroadcastDraft,
} from '@/components/admin/admin-user-broadcast-dialog';
import { AdminUserBulkToolbar } from '@/components/admin/admin-user-bulk-toolbar';
import { AdminUserDrawer } from '@/components/admin/admin-user-drawer';
import {
  DEFAULT_QUERY_FORM,
  EMPTY_FILTERS,
  type UserFilters,
  type UserQueryForm,
} from '@/components/admin/admin-user-filter-bar';
import { AdminUsersTable } from '@/components/admin/admin-users-table';
import { createAdministrator } from '@/features/admin/api/contracts/administrators.contract';
import {
  type RoleCatalogTextRecord,
  fetchRoleCatalog,
} from '@/features/admin/api/contracts/identity-catalog.contract';
import {
  type AdminUserListItem,
  type AdminUserListResponse,
  adminUserBroadcastEmail,
  adminUserBulkAnonymize,
  adminUserBulkForceLogout,
  adminUserBulkReactivate,
  adminUserBulkSuspend,
  fetchAdminUserList,
} from '@/features/admin/api/contracts/users.contract';
import { emitAudit } from '@/lib/admin/audit-client';
import { useAdminPermissionStore } from '@/lib/admin/permission-store';
import { useHasPermission, useRequirePermission } from '@/lib/admin/use-require-permission';
import { logError } from '@/lib/log-error';
import { Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { useCallback, useEffect, useMemo, useState } from 'react';

// PAGE-R025.C02-users-list - Gestión usuarios contra el endpoint REAL del backend
// (GET backoffice/users, lean). El endpoint real no soporta filtros ricos, así que
// el filtrado (búsqueda + rol + estado) se hace EN CLIENTE sobre la página cargada,
// para que los filtros correspondan exactamente a los datos mostrados.

export default function AdminUsersPage() {
  useRequirePermission('users.read');

  const canCreateUsers = useHasPermission('users.write');
  const currentRole = useAdminPermissionStore((s) => s.role);

  const [localFilters, setLocalFilters] = useState<UserFilters>(EMPTY_FILTERS);
  const [queryForm, setQueryForm] = useState<UserQueryForm>(DEFAULT_QUERY_FORM);
  const [appliedQuery, setAppliedQuery] = useState<UserQueryForm>(DEFAULT_QUERY_FORM);
  const [skip, setSkip] = useState(0);
  const [response, setResponse] = useState<AdminUserListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [drawerUser, setDrawerUser] = useState<AdminUserListItem | null>(null);
  const [createEmail, setCreateEmail] = useState('');
  const [createUsername, setCreateUsername] = useState('');
  const [createPassword, setCreatePassword] = useState('');
  const [createRoleCode, setCreateRoleCode] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createMessage, setCreateMessage] = useState<string | null>(null);
  const [createPanelOpen, setCreatePanelOpen] = useState(false);
  const [roleCatalog, setRoleCatalog] = useState<RoleCatalogTextRecord[]>([]);
  const [roleCatalogError, setRoleCatalogError] = useState<string | null>(null);
  const [broadcastDialogOpen, setBroadcastDialogOpen] = useState(false);
  const [broadcastMessage, setBroadcastMessage] = useState<string | null>(null);
  const [broadcastError, setBroadcastError] = useState<string | null>(null);
  const [broadcastSending, setBroadcastSending] = useState(false);
  const [anonymizeDialogOpen, setAnonymizeDialogOpen] = useState(false);
  const [anonymizeSending, setAnonymizeSending] = useState(false);
  const [anonymizeMessage, setAnonymizeMessage] = useState<string | null>(null);
  const [anonymizeError, setAnonymizeError] = useState<string | null>(null);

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

  useEffect(() => {
    if (!canCreateUsers) return;

    let cancelled = false;

    void fetchRoleCatalog()
      .then((data) => {
        if (cancelled) return;
        setRoleCatalog(data);
        setRoleCatalogError(null);
      })
      .catch((err) => {
        logError('admin-users-role-catalog', err);
        if (cancelled) return;
        setRoleCatalog([]);
        setRoleCatalogError(
          err instanceof Error ? err.message : 'No se pudo cargar el catálogo de roles.',
        );
      });

    return () => {
      cancelled = true;
    };
  }, [canCreateUsers]);

  const allItems = useMemo(() => response?.items ?? [], [response]);

  const roleOptions = useMemo(
    () => Array.from(new Set(allItems.flatMap((u) => u.roles))).sort(),
    [allItems],
  );

  const createRoleOptions = useMemo(
    () =>
      roleCatalog
        .filter((role) => role.isBackofficeRole)
        .filter((role) => role.code !== 'super_admin' || currentRole === 'super_admin')
        .map((role) => ({
          code: role.code,
          label: role.displayName,
        }))
        .sort((left, right) => left.label.localeCompare(right.label, 'es')),
    [currentRole, roleCatalog],
  );

  useEffect(() => {
    if (createRoleCode && createRoleOptions.some((option) => option.code === createRoleCode)) {
      return;
    }

    setCreateRoleCode(createRoleOptions[0]?.code ?? '');
  }, [createRoleCode, createRoleOptions]);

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

    setError(null);

    try {
      await adminUserBulkSuspend(selectedActiveIds);
      await emitAudit({
        action: 'admin.users.bulk_suspend',
        entity: { type: 'user_bulk', id: `${selectedActiveIds.length}_users` },
        severity: 'WARN',
        reason: `Bulk suspend ${selectedActiveIds.length} usuarios`,
      });
      setSelectedIds(new Set());
      await loadUsers(skip, appliedQuery);
    } catch (err) {
      logError('admin-users.bulk-suspend', err);
      setError(
        err instanceof Error ? err.message : 'No se pudieron suspender los usuarios seleccionados.',
      );
    }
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
      entity: {
        type: 'user_bulk',
        id: `${selectedWithActiveSessionIds.length}_users`,
      },
      severity: 'WARN',
      reason: `Bulk force logout ${selectedWithActiveSessionIds.length} usuarios`,
    });
    setSelectedIds(new Set());
    void loadUsers(skip, appliedQuery);
  }

  function handleBulkBroadcast() {
    if (selectedIds.size === 0) return;
    setBroadcastDialogOpen(true);
  }

  function handleBulkAnonymize() {
    if (selectedIds.size === 0 || anonymizeSending) return;
    setAnonymizeError(null);
    setAnonymizeMessage(null);
    setAnonymizeDialogOpen(true);
  }

  async function handleAnonymizeConfirmed(reason: string) {
    const userIds = Array.from(selectedIds);
    if (userIds.length === 0) return;
    setAnonymizeSending(true);
    setAnonymizeError(null);
    try {
      await adminUserBulkAnonymize(userIds, reason);
      await emitAudit({
        action: 'admin.users.bulk_anonymize',
        entity: { type: 'user_bulk', id: `${userIds.length}_users` },
        severity: 'WARN',
        reason,
      });
      setSelectedIds(new Set());
      setAnonymizeDialogOpen(false);
      setAnonymizeMessage(
        `Anonimización completada para ${userIds.length} ${userIds.length === 1 ? 'usuario' : 'usuarios'}.`,
      );
      await loadUsers(skip, appliedQuery);
    } catch (err) {
      logError('admin-users.bulk-anonymize', err);
      setAnonymizeError(
        err instanceof Error
          ? err.message
          : 'No se pudieron anonimizar los usuarios seleccionados.',
      );
    } finally {
      setAnonymizeSending(false);
    }
  }
  async function handleBroadcastPrepared(draft: AdminUserBroadcastDraft) {
    const recipientLabel =
      draft.scope === 'selected'
        ? `${draft.userIds.length} ${
            draft.userIds.length === 1 ? 'usuario seleccionado' : 'usuarios seleccionados'
          }`
        : 'todos los usuarios';

    setBroadcastError(null);
    setBroadcastMessage(null);
    setBroadcastSending(true);

    try {
      const result = await adminUserBroadcastEmail({
        subject: draft.subject,
        body: draft.body,
        scope: draft.scope,
        user_ids: draft.scope === 'selected' ? draft.userIds : undefined,
      });

      setBroadcastMessage(
        `Broadcast enviado a ${recipientLabel}: "${draft.subject}". Destinatarios: ${result.deliveredCount}/${result.requestedCount}.`,
      );
    } catch (error) {
      setBroadcastError(
        error instanceof Error ? error.message : 'No se pudo enviar el broadcast de email.',
      );
    } finally {
      setBroadcastSending(false);
    }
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

  async function handleCreateAdministrator(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canCreateUsers || creating) return;

    setCreating(true);
    setCreateError(null);
    setCreateMessage(null);

    try {
      const created = await createAdministrator({
        email: createEmail.trim(),
        username: createUsername.trim(),
        password: createPassword,
        roleCode: createRoleCode,
      });

      const createdRole = created.assignments[0]?.roleCode ?? createRoleCode;
      setCreateMessage(`${created.username} creado con rol ${createdRole}.`);
      setCreateEmail('');
      setCreateUsername('');
      setCreatePassword('');
      setCreateRoleCode(createRoleOptions[0]?.code ?? '');
      await loadUsers(skip, appliedQuery);
    } catch (err) {
      logError('admin-users-create', err);
      setCreateError(err instanceof Error ? err.message : 'No se pudo crear el usuario interno.');
    } finally {
      setCreating(false);
    }
  }

  return (
    <>
      <div className="flex flex-col gap-4">
        {canCreateUsers && (
          <section className="rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="max-w-3xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
                  <Icon name="users" size={11} strokeWidth={2.5} />
                  Alta de usuario interno
                </div>
                <h1 className="mt-3 font-[family-name:var(--font-display)] text-[22px] font-semibold leading-tight tracking-[-0.02em] text-[color:var(--color-text-strong)]">
                  Crear acceso de backoffice
                </h1>
                <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-[color:var(--color-text-muted)]">
                  Da de alta una cuenta interna con información mínima. El usuario completará su
                  perfil una vez dentro. El rol de backoffice se selecciona en la creación.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setCreatePanelOpen((current) => !current)}
              aria-expanded={createPanelOpen}
              aria-controls="admin-create-panel"
              className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-[12px] font-semibold text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-olive)]"
            >
              <Icon
                name="chevron"
                size={12}
                strokeWidth={2.5}
                className={cn('transition-transform', createPanelOpen && 'rotate-180')}
              />
              {createPanelOpen ? 'Ocultar alta' : 'Mostrar alta'}
            </button>

            {!createPanelOpen && (
              <div className="mt-4 rounded-xl border border-dashed border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-4 py-3 text-[12px] text-[color:var(--color-text-muted)]">
                El formulario de alta está oculto para priorizar la lista. Ábrelo cuando necesites
                crear un nuevo usuario interno.
              </div>
            )}

            <form
              id="admin-create-panel"
              className={cn('mt-4 grid gap-3 lg:grid-cols-4', !createPanelOpen && 'hidden')}
              onSubmit={handleCreateAdministrator}
            >
              <Field label="Email" htmlFor="admin-create-email">
                <input
                  id="admin-create-email"
                  type="email"
                  value={createEmail}
                  onChange={(event) => setCreateEmail(event.target.value)}
                  required
                  autoComplete="email"
                  className={INPUT_CLASSNAME}
                />
              </Field>
              <Field label="Username" htmlFor="admin-create-username">
                <input
                  id="admin-create-username"
                  type="text"
                  value={createUsername}
                  onChange={(event) => setCreateUsername(event.target.value)}
                  required
                  autoComplete="username"
                  className={INPUT_CLASSNAME}
                />
              </Field>
              <Field label="Password" htmlFor="admin-create-password">
                <input
                  id="admin-create-password"
                  type="password"
                  value={createPassword}
                  onChange={(event) => setCreatePassword(event.target.value)}
                  required
                  autoComplete="new-password"
                  className={INPUT_CLASSNAME}
                />
              </Field>
              <Field label="Rol backoffice" htmlFor="admin-create-role">
                <select
                  id="admin-create-role"
                  value={createRoleCode}
                  onChange={(event) => setCreateRoleCode(event.target.value)}
                  disabled={roleCatalog.length === 0}
                  className={INPUT_CLASSNAME}
                >
                  {createRoleOptions.length === 0 && (
                    <option value="">{roleCatalogError ?? 'Cargando roles...'}</option>
                  )}
                  {createRoleOptions.map((option) => (
                    <option key={option.code} value={option.code}>
                      {option.label}
                    </option>
                  ))}
                </select>
                {roleCatalogError && (
                  <p className="text-[11px] text-[color:var(--color-danger)]">{roleCatalogError}</p>
                )}
              </Field>

              <div className="lg:col-span-2 flex flex-col gap-2">
                {createError && (
                  <div
                    role="alert"
                    className="rounded-md border border-[color:var(--color-primary)]/25 bg-[color:color-mix(in_srgb,var(--color-primary)_8%,white)] px-3 py-2 text-[12px] text-[color:var(--color-olive)]"
                  >
                    {createError}
                  </div>
                )}
                {createMessage && (
                  <div
                    role="status"
                    className="rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-[12px] text-[color:var(--color-text)]"
                  >
                    {createMessage}
                  </div>
                )}
                <div className="flex items-center justify-end">
                  <button
                    type="submit"
                    disabled={
                      creating ||
                      !createEmail.trim() ||
                      !createUsername.trim() ||
                      !createPassword.trim() ||
                      !createRoleCode.trim()
                    }
                    className={cn(
                      'inline-flex items-center gap-2 rounded-xl bg-[color:var(--color-primary)] px-3 py-2 text-[12px] font-semibold text-[color:var(--color-on-primary)] transition-colors hover:bg-[color:var(--color-primary-deep)]',
                      (creating ||
                        !createEmail.trim() ||
                        !createUsername.trim() ||
                        !createPassword.trim() ||
                        !createRoleCode.trim()) &&
                        'cursor-not-allowed opacity-60',
                    )}
                  >
                    <Icon name="plus" size={12} strokeWidth={2.5} />
                    {creating ? 'Creando...' : 'Crear usuario'}
                  </button>
                </div>
              </div>
            </form>
          </section>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-[12.5px]"
          >
            {error}
            <button
              type="button"
              onClick={() => void loadUsers(skip, appliedQuery)}
              className="ml-2 underline hover:text-[color:var(--color-olive)]"
            >
              Reintentar
            </button>
          </div>
        )}

        {(broadcastMessage || broadcastError) && (
          <div
            role={broadcastError ? 'alert' : 'status'}
            className={cn(
              'rounded-md border px-3 py-2 text-[12.5px]',
              broadcastError
                ? 'border-[color:var(--color-primary-deep)] bg-[color-mix(in_srgb,var(--color-primary)_10%,transparent)] text-[color:var(--color-olive)]'
                : 'border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] text-[color:var(--color-text)]',
            )}
          >
            {broadcastError ?? broadcastMessage}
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
        onBroadcast={handleBulkBroadcast}
        onAnonymize={handleBulkAnonymize}
        onExport={() => handleBulkExport()}
      />

      <AdminUserBroadcastDialog
        open={broadcastDialogOpen}
        selectedCount={selectedIds.size}
        selectedIds={Array.from(selectedIds)}
        onOpenChange={setBroadcastDialogOpen}
        onPrepare={handleBroadcastPrepared}
        submitting={broadcastSending}
      />
      <AdminConfirmDestructiveModal
        open={anonymizeDialogOpen}
        onOpenChange={setAnonymizeDialogOpen}
        title={`Borrar ${selectedIds.size} ${selectedIds.size === 1 ? 'usuario' : 'usuarios'}`}
        description={`Esta acción es irreversible y sustituirá los datos personales de ${selectedIds.size} ${selectedIds.size === 1 ? 'usuario' : 'usuarios'} seleccionados, manteniendo un registro anónimo para métricas (RGPD).`}
        confirmWord="BORRAR"
        confirmLabel="Confirmar borrado"
        requireReason
        minReasonLength={10}
        reasonLabel="Motivo (mín. 10 caracteres)"
        onConfirm={(reason) => handleAnonymizeConfirmed(reason ?? '')}
      />
      <AdminUserDrawer
        userId={drawerUser?.id ?? null}
        summaryUser={drawerUser}
        open={drawerUser !== null}
        onOpenChange={(open) => !open && setDrawerUser(null)}
        onUserChanged={() => void loadUsers(skip, appliedQuery)}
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

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <label htmlFor={htmlFor} className="flex flex-col gap-1.5">
      <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
        {label}
      </span>
      {children}
    </label>
  );
}

const INPUT_CLASSNAME =
  'h-10 rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[12px] outline-none transition-colors focus:border-[color:var(--color-primary)]';
