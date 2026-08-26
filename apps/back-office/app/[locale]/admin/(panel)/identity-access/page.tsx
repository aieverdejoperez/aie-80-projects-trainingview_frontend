'use client';

import {
  type BackofficeCatalogSyncStatus,
  type PermissionCatalogTextRecord,
  type PermissionCatalogTranslation,
  type RoleCatalogTextRecord,
  type RoleCatalogTranslation,
  fetchCatalogSyncStatus,
  fetchPermissionCatalog,
  fetchRoleCatalog,
  syncCatalog,
  updatePermissionDescription,
  updateRoleDescription,
  upsertPermissionTranslation,
  upsertRoleTranslation,
} from '@/features/admin/api/contracts/identity-catalog.contract';
import {
  type RolePermissionAssignment,
  adminRoleAssignPermissions,
  adminRoleRevokePermission,
  fetchRolePermissionAssignments,
} from '@/features/admin/api/contracts/role-permissions.contract';
import { adminRoleAssignUsers } from '@/features/admin/api/contracts/role-users.contract';
import {
  type SupportedLocale,
  fetchSupportedLocales,
} from '@/features/admin/api/contracts/sports-catalog.contract';
import type { UserRoleAssignment } from '@/features/admin/api/contracts/user-detail.contract';
import {
  type AdminUserListItem,
  adminUserRevokeRole,
  fetchAdminUserList,
} from '@/features/admin/api/contracts/users.contract';
import { useAdminSessionStore } from '@/lib/admin/session-store';
import { useRequirePermission } from '@/lib/admin/use-require-permission';
import { logError } from '@/lib/log-error';
import * as Dialog from '@radix-ui/react-dialog';
import { Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

type TabKey = 'roles' | 'permissions';
type EditorKind = 'role' | 'permission';
type EditorMode = 'description' | 'translation';

interface EditorState {
  kind: EditorKind;
  mode: EditorMode;
  id: number;
  code: string;
  label: string;
  currentValue: string;
  locale?: string;
  translationValues: Record<string, string>;
  sourceLocale: string;
}

interface RoleUsersDialogState {
  code: string;
  displayName: string;
}

interface RolePermissionsDialogState {
  code: string;
  displayName: string;
}

export default function AdminIdentityAccessPage() {
  useRequirePermission('admins.read');

  const [tab, setTab] = useState<TabKey>('roles');
  const [roles, setRoles] = useState<RoleCatalogTextRecord[]>([]);
  const [permissions, setPermissions] = useState<PermissionCatalogTextRecord[]>([]);
  const [syncStatus, setSyncStatus] = useState<BackofficeCatalogSyncStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [supportedLocales, setSupportedLocales] = useState<SupportedLocale[]>([]);
  const [draftLocale, setDraftLocale] = useState('');
  const [draftValue, setDraftValue] = useState('');
  const [query, setQuery] = useState('');
  const [roleUsersDialog, setRoleUsersDialog] = useState<RoleUsersDialogState | null>(null);
  const [rolePermissionsDialog, setRolePermissionsDialog] =
    useState<RolePermissionsDialogState | null>(null);
  const [roleUsersLoading, setRoleUsersLoading] = useState(false);
  const [roleUsersSaving, setRoleUsersSaving] = useState(false);
  const [roleUsersCurrentError, setRoleUsersCurrentError] = useState<string | null>(null);
  const [roleUsersCandidatesError, setRoleUsersCandidatesError] = useState<string | null>(null);
  const [roleUsersMessage, setRoleUsersMessage] = useState<string | null>(null);
  const [roleUsersCurrent, setRoleUsersCurrent] = useState<AdminUserListItem[]>([]);
  const [roleUsersCandidates, setRoleUsersCandidates] = useState<AdminUserListItem[]>([]);
  const [roleUsersCandidatesNextCursor, setRoleUsersCandidatesNextCursor] = useState<string | null>(
    null,
  );
  const [roleUsersQuery, setRoleUsersQuery] = useState('');
  const [roleUsersSelectedIds, setRoleUsersSelectedIds] = useState<Set<string>>(new Set());
  const [roleUsersLoadingMore, setRoleUsersLoadingMore] = useState(false);
  const [rolePermissionsLoading, setRolePermissionsLoading] = useState(false);
  const [rolePermissionsSaving, setRolePermissionsSaving] = useState(false);
  const [rolePermissionsCurrentError, setRolePermissionsCurrentError] = useState<string | null>(
    null,
  );
  const [rolePermissionsCandidatesError, setRolePermissionsCandidatesError] = useState<
    string | null
  >(null);
  const [rolePermissionsMessage, setRolePermissionsMessage] = useState<string | null>(null);
  const [rolePermissionsCurrent, setRolePermissionsCurrent] = useState<RolePermissionAssignment[]>(
    [],
  );
  const [rolePermissionsQuery, setRolePermissionsQuery] = useState('');
  const [rolePermissionsSelectedCodes, setRolePermissionsSelectedCodes] = useState<Set<string>>(
    new Set(),
  );
  const currentUserId = useAdminSessionStore((s) => s.user?.id ?? null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [rolesResponse, permissionsResponse, syncResponse, localesResponse] = await Promise.all(
        [
          fetchRoleCatalog(),
          fetchPermissionCatalog(),
          fetchCatalogSyncStatus(),
          fetchSupportedLocales(),
        ],
      );
      setRoles(rolesResponse);
      setPermissions(permissionsResponse);
      setSyncStatus(syncResponse);
      setSupportedLocales(localesResponse);
    } catch (err) {
      logError('admin-identity-access-load', err);
      setError(
        err instanceof Error ? err.message : 'No se pudo cargar el catálogo de roles y permisos.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const filteredRoles = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = !q
      ? roles
      : roles.filter((role) => {
          const translationMatch = role.translations.some(
            (translation) =>
              translation.locale.toLowerCase().includes(q) ||
              translation.displayName.toLowerCase().includes(q),
          );
          return (
            role.code.toLowerCase().includes(q) ||
            role.displayName.toLowerCase().includes(q) ||
            role.translations.some((translation) => translation.locale.toLowerCase().includes(q)) ||
            translationMatch
          );
        });

    return [...list].sort((a, b) =>
      compareCatalogEntries(
        getRoleScopeLabel(a.isBackofficeRole),
        a.code,
        getRoleScopeLabel(b.isBackofficeRole),
        b.code,
      ),
    );
  }, [query, roles]);

  const filteredPermissions = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = !q
      ? permissions
      : permissions.filter((permission) => {
          const translationMatch = permission.translations.some(
            (translation) =>
              translation.locale.toLowerCase().includes(q) ||
              translation.description.toLowerCase().includes(q),
          );
          return (
            permission.code.toLowerCase().includes(q) ||
            permission.module.toLowerCase().includes(q) ||
            permission.description.toLowerCase().includes(q) ||
            translationMatch
          );
        });

    return [...list].sort((a, b) => compareCatalogEntries(a.module, a.code, b.module, b.code));
  }, [permissions, query]);

  const activeList = tab === 'roles' ? filteredRoles : filteredPermissions;

  function openDescriptionEditor(item: RoleCatalogTextRecord | PermissionCatalogTextRecord) {
    setEditor({
      kind: 'displayName' in item ? 'role' : 'permission',
      mode: 'description',
      id: item.id,
      code: item.code,
      label: item.code,
      currentValue: 'displayName' in item ? item.displayName : item.description,
      translationValues: {},
      sourceLocale: '',
    });
    setDraftLocale('');
    setDraftValue('displayName' in item ? item.displayName : item.description);
  }

  function openTranslationEditor(
    item: RoleCatalogTextRecord | PermissionCatalogTextRecord,
    locale?: string,
    value?: string,
  ) {
    const translationValues = Object.fromEntries(
      item.translations.map((translation) => [
        translation.locale.trim().toLowerCase(),
        'displayName' in translation ? translation.displayName : translation.description,
      ]),
    );
    const sourceLocale =
      supportedLocales
        .find((supportedLocale) => supportedLocale.isSource)
        ?.code.trim()
        .toLowerCase() ?? '';
    const normalizedLocale = locale?.trim().toLowerCase() ?? sourceLocale;
    const resolvedValue =
      value ??
      (normalizedLocale ? translationValues[normalizedLocale] : undefined) ??
      (sourceLocale ? translationValues[sourceLocale] : undefined) ??
      '';

    setEditor({
      kind: 'displayName' in item ? 'role' : 'permission',
      mode: 'translation',
      id: item.id,
      code: item.code,
      label: item.code,
      currentValue: resolvedValue,
      locale: normalizedLocale || undefined,
      translationValues,
      sourceLocale,
    });
    setDraftLocale(normalizedLocale || '');
    setDraftValue(resolvedValue);
  }

  async function handleSaveEditor() {
    if (!editor) return;
    setSaving(true);
    setError(null);
    try {
      if (editor.kind === 'role' && editor.mode === 'description') {
        await updateRoleDescription(editor.id, { displayName: draftValue });
      } else if (editor.kind === 'role') {
        await upsertRoleTranslation(editor.id, draftLocale, {
          displayName: draftValue,
        });
      } else if (editor.mode === 'description') {
        await updatePermissionDescription(editor.id, {
          description: draftValue,
        });
      } else {
        await upsertPermissionTranslation(editor.id, draftLocale, {
          description: draftValue,
        });
      }
      setEditor(null);
      setStatusMessage('Cambios guardados correctamente.');
      await loadAll();
    } catch (err) {
      logError('admin-identity-access-save', err);
      setError(err instanceof Error ? err.message : 'No se pudieron guardar los cambios.');
    } finally {
      setSaving(false);
    }
  }

  async function handleSync() {
    setSaving(true);
    setError(null);
    try {
      const result = await syncCatalog();
      setStatusMessage(
        `Sync ejecutado: ${result.upsertedRoleCount} roles y ${result.upsertedPermissionCount} permisos revisados.`,
      );
      await loadAll();
    } catch (err) {
      logError('admin-identity-access-sync', err);
      setError(
        err instanceof Error ? err.message : 'No se pudo ejecutar la sincronización del catálogo.',
      );
    } finally {
      setSaving(false);
    }
  }

  const hasDrift = syncStatus?.hasDrift ?? false;

  useEffect(() => {
    if (editor?.mode !== 'translation') return;
    if (!draftLocale.trim()) return;

    const normalizedLocale = draftLocale.trim().toLowerCase();
    const nextValue =
      editor.translationValues[normalizedLocale] ??
      (normalizedLocale === editor.sourceLocale ? editor.currentValue : '');

    if (nextValue !== draftValue) {
      setDraftValue(nextValue);
    }
  }, [draftLocale, editor]);

  useEffect(() => {
    if (!roleUsersDialog) return;
    const dialog = roleUsersDialog;

    let cancelled = false;
    setRoleUsersLoading(true);
    setRoleUsersCurrentError(null);
    setRoleUsersCandidatesError(null);
    setRoleUsersMessage(null);
    setRoleUsersQuery('');
    setRoleUsersSelectedIds(new Set());
    setRoleUsersCurrent([]);
    setRoleUsersCandidates([]);
    setRoleUsersCandidatesNextCursor(null);

    async function loadRoleUsers() {
      const [currentResponse, candidatesResponse] = await Promise.allSettled([
        fetchAdminUserList({
          cursor: '0',
          limit: 100,
          role: dialog.code,
          sort: 'created_desc',
        }),
        fetchAdminUserList({
          cursor: '0',
          limit: 100,
          sort: 'created_desc',
        }),
      ]);

      if (cancelled) return;

      if (currentResponse.status === 'fulfilled') {
        setRoleUsersCurrent(currentResponse.value.items);
      } else {
        logError('admin-identity-access-role-users-load-current', currentResponse.reason);
        setRoleUsersCurrentError(
          currentResponse.reason instanceof Error
            ? currentResponse.reason.message
            : 'No se pudo cargar el listado de usuarios asignados.',
        );
      }

      if (candidatesResponse.status === 'fulfilled') {
        setRoleUsersCandidates(candidatesResponse.value.items);
        setRoleUsersCandidatesNextCursor(candidatesResponse.value.nextCursor);
      } else {
        logError('admin-identity-access-role-users-load-candidates', candidatesResponse.reason);
        setRoleUsersCandidatesError(
          candidatesResponse.reason instanceof Error
            ? candidatesResponse.reason.message
            : 'No se pudo cargar el listado de usuarios para añadir.',
        );
      }

      if (!cancelled) {
        setRoleUsersLoading(false);
      }
    }

    void loadRoleUsers();

    return () => {
      cancelled = true;
    };
  }, [roleUsersDialog]);

  useEffect(() => {
    if (!rolePermissionsDialog) return;
    const dialog = rolePermissionsDialog;

    let cancelled = false;
    setRolePermissionsLoading(true);
    setRolePermissionsCurrentError(null);
    setRolePermissionsCandidatesError(null);
    setRolePermissionsMessage(null);
    setRolePermissionsQuery('');
    setRolePermissionsSelectedCodes(new Set());
    setRolePermissionsCurrent([]);

    async function loadRolePermissions() {
      try {
        const current = await fetchRolePermissionAssignments(dialog.code);
        if (!cancelled) {
          setRolePermissionsCurrent(current);
        }
      } catch (err) {
        logError('admin-identity-access-role-permissions-load-current', err);
        if (!cancelled) {
          setRolePermissionsCurrentError(
            err instanceof Error
              ? err.message
              : 'No se pudo cargar el listado de permisos asignados.',
          );
        }
      } finally {
        if (!cancelled) {
          setRolePermissionsLoading(false);
        }
      }
    }

    void loadRolePermissions();

    return () => {
      cancelled = true;
    };
  }, [rolePermissionsDialog]);

  const roleUsersAssignedIds = useMemo(
    () => new Set(roleUsersCurrent.map((user) => user.id)),
    [roleUsersCurrent],
  );

  const filteredRoleUsersCandidates = useMemo(() => {
    const q = roleUsersQuery.trim().toLowerCase();
    return roleUsersCandidates.filter((user) => {
      if (roleUsersAssignedIds.has(user.id)) return false;
      if (!q) return true;

      return (
        user.email.toLowerCase().includes(q) ||
        user.name.toLowerCase().includes(q) ||
        user.id.toLowerCase().includes(q) ||
        user.roles.join(' ').toLowerCase().includes(q)
      );
    });
  }, [roleUsersAssignedIds, roleUsersCandidates, roleUsersQuery]);

  const roleUsersCanLoadMore = roleUsersCandidatesNextCursor !== null;

  const rolePermissionsAssignedCodes = useMemo(
    () =>
      new Set(
        rolePermissionsCurrent
          .filter((assignment) => assignment.isActive)
          .map((assignment) => assignment.permissionCode),
      ),
    [rolePermissionsCurrent],
  );

  const filteredRolePermissionsCandidates = useMemo(() => {
    const q = rolePermissionsQuery.trim().toLowerCase();
    return [...permissions]
      .filter((permission) => {
        if (rolePermissionsAssignedCodes.has(permission.code)) return false;
        if (!q) return true;

        const translationMatch = permission.translations.some(
          (translation) =>
            translation.locale.toLowerCase().includes(q) ||
            translation.description.toLowerCase().includes(q),
        );

        return (
          permission.code.toLowerCase().includes(q) ||
          permission.module.toLowerCase().includes(q) ||
          permission.description.toLowerCase().includes(q) ||
          translationMatch
        );
      })
      .sort((a, b) => compareCatalogEntries(a.module, a.code, b.module, b.code));
  }, [permissions, rolePermissionsAssignedCodes, rolePermissionsQuery]);

  const rolePermissionsSelectedCount = rolePermissionsSelectedCodes.size;

  async function handleLoadMoreRoleUsersCandidates() {
    if (!roleUsersDialog || !roleUsersCandidatesNextCursor || roleUsersLoadingMore) return;

    setRoleUsersLoadingMore(true);
    setRoleUsersCandidatesError(null);
    try {
      const response = await fetchAdminUserList({
        cursor: roleUsersCandidatesNextCursor,
        limit: 100,
        sort: 'created_desc',
      });

      setRoleUsersCandidates((current) => {
        const next = new Map(current.map((user) => [user.id, user]));
        for (const user of response.items) {
          next.set(user.id, user);
        }
        return [...next.values()];
      });
      setRoleUsersCandidatesNextCursor(response.nextCursor);
    } catch (err) {
      logError('admin-identity-access-role-users-load-more', err);
      setRoleUsersCandidatesError(
        err instanceof Error ? err.message : 'No se pudieron cargar más usuarios.',
      );
    } finally {
      setRoleUsersLoadingMore(false);
    }
  }

  async function handleAssignSelectedUsersToRole() {
    if (!roleUsersDialog || roleUsersSelectedIds.size === 0) return;

    setRoleUsersSaving(true);
    setRoleUsersCandidatesError(null);
    setRoleUsersMessage(null);

    const ids = [...roleUsersSelectedIds];

    try {
      const result = await adminRoleAssignUsers(roleUsersDialog.code, ids);
      setRoleUsersMessage(
        result.skippedCount > 0
          ? `Se han añadido ${result.assignedCount} usuarios al rol. ${result.skippedCount} no se pudieron asignar.`
          : `Se han añadido ${result.assignedCount} usuarios al rol.`,
      );
      setRoleUsersSelectedIds(new Set());
      await reloadRoleUsers(roleUsersDialog);
    } catch (err) {
      logError('admin-identity-access-role-users-assign', err);
      setRoleUsersCandidatesError(
        err instanceof Error ? err.message : 'No se pudieron asignar los usuarios seleccionados.',
      );
    } finally {
      setRoleUsersSaving(false);
    }
  }

  async function handleRevokeUserFromRole(userId: string) {
    if (!roleUsersDialog) return;

    setRoleUsersSaving(true);
    setRoleUsersCurrentError(null);
    setRoleUsersMessage(null);

    try {
      await adminUserRevokeRole(userId, roleUsersDialog.code);
      setRoleUsersMessage('Se ha quitado el usuario del rol.');
      await reloadRoleUsers(roleUsersDialog);
    } catch (err) {
      logError('admin-identity-access-role-users-revoke', err);
      setRoleUsersCurrentError(
        err instanceof Error ? err.message : 'No se pudo quitar el usuario del rol.',
      );
    } finally {
      setRoleUsersSaving(false);
    }
  }

  async function handleAssignSelectedPermissionsToRole() {
    if (!rolePermissionsDialog || rolePermissionsSelectedCodes.size === 0) return;

    setRolePermissionsSaving(true);
    setRolePermissionsCandidatesError(null);
    setRolePermissionsMessage(null);

    const codes = [...rolePermissionsSelectedCodes];

    try {
      const result = await adminRoleAssignPermissions(rolePermissionsDialog.code, codes);
      setRolePermissionsMessage(
        result.skippedCount > 0
          ? `Se han añadido ${result.assignedCount} permisos al rol. ${result.skippedCount} no se pudieron asignar.`
          : `Se han añadido ${result.assignedCount} permisos al rol.`,
      );
      setRolePermissionsSelectedCodes(new Set());
      await reloadRolePermissions(rolePermissionsDialog);
    } catch (err) {
      logError('admin-identity-access-role-permissions-assign', err);
      setRolePermissionsCandidatesError(
        err instanceof Error ? err.message : 'No se pudieron asignar los permisos seleccionados.',
      );
    } finally {
      setRolePermissionsSaving(false);
    }
  }

  async function handleRevokePermissionFromRole(permissionCode: string) {
    if (!rolePermissionsDialog) return;

    setRolePermissionsSaving(true);
    setRolePermissionsCurrentError(null);
    setRolePermissionsMessage(null);

    try {
      await adminRoleRevokePermission(rolePermissionsDialog.code, permissionCode);
      setRolePermissionsMessage('Se ha quitado el permiso del rol.');
      await reloadRolePermissions(rolePermissionsDialog);
    } catch (err) {
      logError('admin-identity-access-role-permissions-revoke', err);
      setRolePermissionsCurrentError(
        err instanceof Error ? err.message : 'No se pudo quitar el permiso del rol.',
      );
    } finally {
      setRolePermissionsSaving(false);
    }
  }

  async function reloadRoleUsers(dialog: RoleUsersDialogState) {
    const [currentResponse, candidatesResponse] = await Promise.all([
      fetchAdminUserList({
        cursor: '0',
        limit: 100,
        role: dialog.code,
        sort: 'created_desc',
      }),
      fetchAdminUserList({
        cursor: '0',
        limit: 100,
        sort: 'created_desc',
      }),
    ]);

    setRoleUsersCurrent(currentResponse.items);
    setRoleUsersCandidates(candidatesResponse.items);
    setRoleUsersCandidatesNextCursor(candidatesResponse.nextCursor);
  }

  async function reloadRolePermissions(dialog: RolePermissionsDialogState) {
    try {
      const current = await fetchRolePermissionAssignments(dialog.code);
      setRolePermissionsCurrent(current);
    } catch (err) {
      logError('admin-identity-access-role-permissions-reload', err);
      setRolePermissionsCurrentError(
        err instanceof Error ? err.message : 'No se pudo actualizar el listado de permisos.',
      );
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
              <Icon name="shield" size={11} strokeWidth={2.5} />
              TV-837 - Identity access catalog
            </div>
            <h1 className="mt-3 font-[family-name:var(--font-display)] text-[22px] font-semibold leading-tight tracking-[-0.02em] text-[color:var(--color-text-strong)]">
              Catálogo de roles y permisos
            </h1>
            <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-[color:var(--color-text-muted)]">
              Edita descripciones y traducciones de roles y permisos, y sincroniza la definición
              estática cuando el código incorpore nuevos elementos o cambios estructurales.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleSync()}
            disabled={saving || loading}
            className={cn(
              'inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-[12px] font-semibold transition-colors',
              hasDrift
                ? 'border-[color:var(--color-primary)] bg-[color:color-mix(in_srgb,var(--color-primary)_12%,white)] text-[color:var(--color-olive)] hover:bg-[color:color-mix(in_srgb,var(--color-primary)_18%,white)]'
                : 'border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text)] hover:border-[color:var(--color-primary)]',
              (saving || loading) && 'cursor-not-allowed opacity-60',
            )}
          >
            <Icon name="cog" size={12} strokeWidth={2.5} />
            {saving ? 'Procesando...' : hasDrift ? 'Sync catálogo' : 'Revisar sync'}
          </button>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <MetricCard label="Roles" value={String(roles.length)} helper="Textos editables" />
          <MetricCard
            label="Permisos"
            value={String(permissions.length)}
            helper="Catálogo visible en backoffice"
          />
          <MetricCard
            label="Drift"
            value={hasDrift ? 'Detectado' : 'OK'}
            helper={hasDrift ? 'Hay desalineamiento estructural' : 'Sin diferencias estructurales'}
            tone={hasDrift ? 'warning' : 'success'}
          />
        </div>

        {syncStatus && hasDrift && (
          <div className="mt-4 rounded-xl border border-[color:var(--color-primary)]/25 bg-[color:color-mix(in_srgb,var(--color-primary)_10%,white)] p-3 text-[12px] text-[color:var(--color-text)]">
            <div className="flex items-center gap-2 font-semibold text-[color:var(--color-olive)]">
              <Icon name="privacy" size={12} strokeWidth={2.5} />
              Drift detectado en el catálogo estático
            </div>
            <div className="mt-2 grid gap-2 md:grid-cols-2">
              <DriftList label="Roles faltantes" items={syncStatus.missingRoleCodes} />
              <DriftList label="Permisos faltantes" items={syncStatus.missingPermissionCodes} />
              <DriftList label="Roles con drift" items={syncStatus.driftedRoleCodes} />
              <DriftList label="Permisos con drift" items={syncStatus.driftedPermissionCodes} />
            </div>
          </div>
        )}

        {syncStatus && !hasDrift && (
          <div className="mt-4 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-3 text-[12px] text-[color:var(--color-text-muted)]">
            El catálogo persistido está alineado con la definición estática del código.
          </div>
        )}

        {statusMessage && (
          <div className="mt-4 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-3 text-[12px] text-[color:var(--color-text)]">
            {statusMessage}
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-xl border border-[color:var(--color-primary)]/25 bg-[color:color-mix(in_srgb,var(--color-primary)_8%,white)] p-3 text-[12px] text-[color:var(--color-olive)]">
            {error}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3 rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-[18px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
              Gestión de catálogos
            </h2>
            <p className="mt-1 text-[12.5px] text-[color:var(--color-text-muted)]">
              Edita el texto visible sin tocar el code y añade traducciones por locale.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] p-1">
              <TabButton active={tab === 'roles'} onClick={() => setTab('roles')} label="Roles" />
              <TabButton
                active={tab === 'permissions'}
                onClick={() => setTab('permissions')}
                label="Permisos"
              />
            </div>
            <label className="flex items-center gap-2 rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-2">
              <Icon name="search" size={12} strokeWidth={2.5} />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar por code, texto o locale"
                className="min-w-[220px] bg-transparent text-[12px] outline-none placeholder:text-[color:var(--color-text-faint)]"
              />
            </label>
          </div>
        </div>

        {loading ? (
          <div className="rounded-xl border border-dashed border-[color:var(--color-border)] px-4 py-10 text-center text-[12px] text-[color:var(--color-text-muted)]">
            Cargando catálogo...
          </div>
        ) : tab === 'roles' ? (
          <CatalogTable
            kind="role"
            items={filteredRoles}
            onEditDescription={(item) => openDescriptionEditor(item)}
            onEditTranslation={(item, locale, value) => openTranslationEditor(item, locale, value)}
            onOpenUsers={(item) =>
              setRoleUsersDialog({
                code: item.code,
                displayName: item.displayName,
              })
            }
            onOpenPermissions={(item) =>
              setRolePermissionsDialog({
                code: item.code,
                displayName: item.displayName,
              })
            }
          />
        ) : (
          <CatalogTable
            kind="permission"
            items={filteredPermissions}
            onEditDescription={(item) => openDescriptionEditor(item)}
            onEditTranslation={(item, locale, value) => openTranslationEditor(item, locale, value)}
          />
        )}

        {!loading && activeList.length === 0 && (
          <div className="rounded-xl border border-dashed border-[color:var(--color-border)] px-4 py-10 text-center text-[12px] text-[color:var(--color-text-muted)]">
            Sin resultados.
          </div>
        )}
      </section>

      <TextEditorDialog
        open={editor !== null}
        onOpenChange={(open) => {
          if (!open) setEditor(null);
        }}
        editor={editor}
        supportedLocales={supportedLocales}
        draftLocale={draftLocale}
        draftValue={draftValue}
        onDraftLocaleChange={setDraftLocale}
        onDraftValueChange={setDraftValue}
        onSave={() => void handleSaveEditor()}
        saving={saving}
      />

      <RoleUsersDialog
        open={roleUsersDialog !== null}
        roleUsersDialog={roleUsersDialog}
        onOpenChange={(open) => {
          if (!open) setRoleUsersDialog(null);
        }}
        loading={roleUsersLoading}
        saving={roleUsersSaving}
        loadingMore={roleUsersLoadingMore}
        currentError={roleUsersCurrentError}
        candidatesError={roleUsersCandidatesError}
        message={roleUsersMessage}
        currentUsers={roleUsersCurrent}
        candidateUsers={filteredRoleUsersCandidates}
        selectedCount={roleUsersSelectedIds.size}
        selectedIds={roleUsersSelectedIds}
        canLoadMore={roleUsersCanLoadMore}
        query={roleUsersQuery}
        onQueryChange={setRoleUsersQuery}
        onToggleSelected={(userId) =>
          setRoleUsersSelectedIds((current) => {
            const next = new Set(current);
            if (next.has(userId)) next.delete(userId);
            else next.add(userId);
            return next;
          })
        }
        onLoadMore={() => void handleLoadMoreRoleUsersCandidates()}
        onAssignSelected={() => void handleAssignSelectedUsersToRole()}
        onRevokeUser={handleRevokeUserFromRole}
        currentUserId={currentUserId}
      />

      <RolePermissionsDialog
        open={rolePermissionsDialog !== null}
        rolePermissionsDialog={rolePermissionsDialog}
        onOpenChange={(open) => {
          if (!open) setRolePermissionsDialog(null);
        }}
        loading={rolePermissionsLoading}
        saving={rolePermissionsSaving}
        currentError={rolePermissionsCurrentError}
        candidatesError={rolePermissionsCandidatesError}
        message={rolePermissionsMessage}
        currentPermissions={rolePermissionsCurrent}
        candidatePermissions={filteredRolePermissionsCandidates}
        selectedCount={rolePermissionsSelectedCount}
        selectedCodes={rolePermissionsSelectedCodes}
        query={rolePermissionsQuery}
        onQueryChange={setRolePermissionsQuery}
        onToggleSelected={(permissionCode) =>
          setRolePermissionsSelectedCodes((current) => {
            const next = new Set(current);
            if (next.has(permissionCode)) next.delete(permissionCode);
            else next.add(permissionCode);
            return next;
          })
        }
        onAssignSelected={() => void handleAssignSelectedPermissionsToRole()}
        onRevokePermission={handleRevokePermissionFromRole}
      />
    </div>
  );
}

function CatalogTable({
  kind,
  items,
  onEditDescription,
  onEditTranslation,
  onOpenUsers,
  onOpenPermissions,
}: {
  kind: EditorKind;
  items: RoleCatalogTextRecord[] | PermissionCatalogTextRecord[];
  onEditDescription: (item: RoleCatalogTextRecord | PermissionCatalogTextRecord) => void;
  onEditTranslation: (
    item: RoleCatalogTextRecord | PermissionCatalogTextRecord,
    locale?: string,
    value?: string,
  ) => void;
  onOpenUsers?: (item: RoleCatalogTextRecord) => void;
  onOpenPermissions?: (item: RoleCatalogTextRecord) => void;
}) {
  const getTranslationLabel = (
    translation: RoleCatalogTranslation | PermissionCatalogTranslation,
  ): string =>
    kind === 'role'
      ? (translation as RoleCatalogTranslation).displayName
      : (translation as PermissionCatalogTranslation).description;

  return (
    <div className="overflow-hidden rounded-xl border border-[color:var(--color-border-soft)]">
      <table className="w-full text-[12px]">
        <thead className="bg-[color:var(--color-surface-muted)]">
          <tr>
            <Th>Ámbito</Th>
            <Th>Code</Th>
            <Th>{kind === 'role' ? 'Nombre visible' : 'Descripción'}</Th>
            <Th>Traducciones</Th>
            <Th align="right">Acciones</Th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} className="border-t border-[color:var(--color-border-soft)]">
              <Td>
                {kind === 'role' ? (
                  (() => {
                    const roleItem = item as RoleCatalogTextRecord;
                    return (
                      <span
                        className={cn(
                          'inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em]',
                          roleItem.isBackofficeRole
                            ? 'bg-[color:color-mix(in_srgb,var(--color-primary)_12%,transparent)] text-[color:var(--color-olive)]'
                            : 'bg-[color:color-mix(in_srgb,var(--color-accent)_12%,transparent)] text-[color:var(--color-olive)]',
                        )}
                      >
                        {getRoleScopeLabel(roleItem.isBackofficeRole)}
                      </span>
                    );
                  })()
                ) : (
                  <span className="inline-flex rounded-full bg-[color:color-mix(in_srgb,var(--color-accent)_12%,transparent)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[color:var(--color-olive)]">
                    {(item as PermissionCatalogTextRecord).module}
                  </span>
                )}
              </Td>
              <Td className="font-mono text-[11px] text-[color:var(--color-text-muted)]">
                {item.code}
              </Td>
              <Td>
                <div className="flex flex-col gap-1">
                  <span className="font-semibold text-[color:var(--color-text-strong)]">
                    {'displayName' in item ? item.displayName : item.description}
                  </span>
                  {'isDefault' in item && item.isDefault && (
                    <span className="inline-flex w-fit rounded-full bg-[color:color-mix(in_srgb,var(--color-accent)_12%,transparent)] px-2 py-0.5 text-[10px] font-semibold text-[color:var(--color-olive)]">
                      Default
                    </span>
                  )}
                </div>
              </Td>
              <Td>
                <div className="flex flex-wrap gap-1.5">
                  {item.translations.length > 0 ? (
                    item.translations.map((translation) => (
                      <button
                        key={translation.locale}
                        type="button"
                        onClick={() =>
                          onEditTranslation(
                            item,
                            translation.locale,
                            getTranslationLabel(translation),
                          )
                        }
                        className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-2 py-1 text-[10.5px] font-semibold text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-primary)]"
                      >
                        <span className="font-mono uppercase">{translation.locale}</span>
                        <span className="ml-1 text-[color:var(--color-text-muted)]">
                          {getTranslationLabel(translation)}
                        </span>
                      </button>
                    ))
                  ) : (
                    <span className="text-[11px] text-[color:var(--color-text-faint)]">
                      Sin traducciones
                    </span>
                  )}
                </div>
              </Td>
              <Td align="right">
                <div className="flex items-center justify-end gap-2">
                  {kind === 'role' &&
                    (() => {
                      const roleItem = item as RoleCatalogTextRecord;
                      return (
                        roleItem.isBackofficeRole && (
                          <>
                            {onOpenPermissions && (
                              <button
                                type="button"
                                onClick={() => onOpenPermissions(roleItem)}
                                className="inline-flex items-center gap-1 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-2.5 py-1.5 text-[11px] font-semibold text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-primary)]"
                              >
                                <Icon name="shield" size={11} strokeWidth={2.5} />
                                Permisos
                              </button>
                            )}
                            {onOpenUsers && (
                              <button
                                type="button"
                                onClick={() => onOpenUsers(roleItem)}
                                className="inline-flex items-center gap-1 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-2.5 py-1.5 text-[11px] font-semibold text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-primary)]"
                              >
                                <Icon name="users" size={11} strokeWidth={2.5} />
                                Usuarios
                              </button>
                            )}
                          </>
                        )
                      );
                    })()}
                  <button
                    type="button"
                    onClick={() => onEditDescription(item)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[color:var(--color-border)] px-2.5 py-1.5 text-[11px] font-semibold text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-primary)]"
                  >
                    <Icon name="cog" size={11} strokeWidth={2.5} />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditTranslation(item)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-2.5 py-1.5 text-[11px] font-semibold text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-primary)]"
                  >
                    <Icon name="globe" size={11} strokeWidth={2.5} />
                    Traducir
                  </button>
                </div>
              </Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function compareCatalogEntries(
  scopeA: string,
  codeA: string,
  scopeB: string,
  codeB: string,
): number {
  const scopeComparison = scopeA.localeCompare(scopeB, 'es', {
    sensitivity: 'base',
  });
  if (scopeComparison !== 0) {
    return scopeComparison;
  }

  return codeA.localeCompare(codeB, 'es', { sensitivity: 'base' });
}

function getRoleScopeLabel(isBackofficeRole: boolean): string {
  return isBackofficeRole ? 'Backoffice' : 'WEB';
}

function TextEditorDialog({
  open,
  onOpenChange,
  editor,
  supportedLocales,
  draftLocale,
  draftValue,
  onDraftLocaleChange,
  onDraftValueChange,
  onSave,
  saving,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editor: EditorState | null;
  supportedLocales: SupportedLocale[];
  draftLocale: string;
  draftValue: string;
  onDraftLocaleChange: (value: string) => void;
  onDraftValueChange: (value: string) => void;
  onSave: () => void;
  saving: boolean;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[color:var(--color-text-strong)]/40 backdrop-blur-[2px]" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[min(92vw,760px)] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)]">
          <div className="flex items-start justify-between gap-4 border-b border-[color:var(--color-border-soft)] px-5 py-4">
            <div>
              <Dialog.Title className="font-[family-name:var(--font-display)] text-[18px] font-semibold leading-tight tracking-[-0.015em] text-[color:var(--color-text-strong)]">
                {editor?.mode === 'description' ? 'Editar texto visible' : 'Editar traducción'}
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-[12.5px] text-[color:var(--color-text-muted)]">
                {editor?.kind === 'role'
                  ? 'El valor se guarda en el catálogo de roles.'
                  : 'El valor se guarda en el catálogo de permisos.'}
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                className="rounded-full border border-[color:var(--color-border)] p-2 text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-olive)]"
              >
                <Icon name="x" size={14} strokeWidth={2.25} />
              </button>
            </Dialog.Close>
          </div>

          <div className="grid gap-4 px-5 py-4">
            <div className="grid gap-1.5 text-[12px]">
              <span className="font-semibold text-[color:var(--color-text-strong)]">Code</span>
              <div className="rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-3 py-2 font-mono text-[11px] text-[color:var(--color-text-muted)]">
                {editor?.code}
              </div>
            </div>

            {editor?.mode === 'translation' && (
              <label className="grid gap-1.5 text-[12px]">
                <span className="font-semibold text-[color:var(--color-text-strong)]">Locale</span>
                <select
                  value={draftLocale}
                  onChange={(event) => onDraftLocaleChange(event.target.value)}
                  className="h-10 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[12px] outline-none ring-0 transition-colors focus:border-[color:var(--color-primary)]"
                >
                  <option value="" disabled>
                    Selecciona un locale
                  </option>
                  {supportedLocales.map((locale) => (
                    <option key={locale.code} value={locale.code}>
                      {locale.code.toUpperCase()} - {locale.label}
                      {locale.isSource ? ' - fuente' : ''}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="grid gap-1.5 text-[12px]">
              <span className="font-semibold text-[color:var(--color-text-strong)]">
                {editor?.kind === 'role' ? 'Nombre visible' : 'Descripción'}
              </span>
              <textarea
                value={draftValue}
                onChange={(event) => onDraftValueChange(event.target.value)}
                rows={5}
                className="rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[12px] outline-none ring-0 transition-colors placeholder:text-[color:var(--color-text-faint)] focus:border-[color:var(--color-primary)]"
                placeholder={
                  editor?.kind === 'role' ? 'Nombre visible del rol' : 'Descripción del permiso'
                }
              />
            </label>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-[color:var(--color-border-soft)] px-5 py-4">
            <span className="text-[11.5px] text-[color:var(--color-text-muted)]">
              {editor?.mode === 'translation'
                ? 'El locale se normaliza en backend.'
                : 'El code no se edita desde esta pantalla.'}
            </span>
            <div className="flex items-center gap-2">
              <Dialog.Close asChild>
                <button
                  type="button"
                  className="rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[12px] font-semibold text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-primary)]"
                >
                  Cancelar
                </button>
              </Dialog.Close>
              <button
                type="button"
                onClick={() => void onSave()}
                disabled={
                  saving ||
                  !draftValue.trim() ||
                  (editor?.mode === 'translation' && !draftLocale.trim())
                }
                className={cn(
                  'rounded-lg bg-[color:var(--color-primary)] px-3 py-2 text-[12px] font-semibold text-[color:var(--color-on-primary)] transition-colors hover:bg-[color:var(--color-primary-deep)]',
                  (saving ||
                    !draftValue.trim() ||
                    (editor?.mode === 'translation' && !draftLocale.trim())) &&
                    'cursor-not-allowed opacity-60',
                )}
              >
                {saving ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function RoleUsersDialog({
  open,
  roleUsersDialog,
  onOpenChange,
  loading,
  saving,
  loadingMore,
  currentError,
  candidatesError,
  message,
  currentUsers,
  candidateUsers,
  selectedCount,
  selectedIds,
  canLoadMore,
  query,
  onQueryChange,
  onToggleSelected,
  onLoadMore,
  onAssignSelected,
  onRevokeUser,
  currentUserId,
}: {
  open: boolean;
  roleUsersDialog: RoleUsersDialogState | null;
  onOpenChange: (open: boolean) => void;
  loading: boolean;
  saving: boolean;
  loadingMore: boolean;
  currentError: string | null;
  candidatesError: string | null;
  message: string | null;
  currentUsers: AdminUserListItem[];
  candidateUsers: AdminUserListItem[];
  selectedCount: number;
  selectedIds: Set<string>;
  canLoadMore: boolean;
  query: string;
  onQueryChange: (value: string) => void;
  onToggleSelected: (userId: string) => void;
  onLoadMore: () => void;
  onAssignSelected: () => void;
  onRevokeUser: (userId: string) => void;
  currentUserId: string | null;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[color:var(--color-text-strong)]/40 backdrop-blur-[2px]" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 flex max-h-[90vh] w-[min(94vw,1080px)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)]">
          <div className="flex items-start justify-between gap-4 border-b border-[color:var(--color-border-soft)] px-5 py-4">
            <div>
              <Dialog.Title className="font-[family-name:var(--font-display)] text-[18px] font-semibold leading-tight tracking-[-0.015em] text-[color:var(--color-text-strong)]">
                Usuarios del rol {roleUsersDialog?.displayName ?? ''}
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-[12.5px] text-[color:var(--color-text-muted)]">
                Consulta los miembros actuales del rol y añade varios usuarios a la vez desde el
                multiselector.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                className="rounded-full border border-[color:var(--color-border)] p-2 text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-olive)]"
              >
                <Icon name="x" size={14} strokeWidth={2.25} />
              </button>
            </Dialog.Close>
          </div>

          <div className="grid gap-4 overflow-auto px-5 py-4 lg:grid-cols-[1.1fr_1fr]">
            <section className="flex flex-col gap-3 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-[13px] font-semibold text-[color:var(--color-text-strong)]">
                    Usuarios asignados
                  </h3>
                  <p className="mt-0.5 text-[11.5px] text-[color:var(--color-text-muted)]">
                    Miembros activos en este rol.
                  </p>
                </div>
                <span className="rounded-full bg-[color:color-mix(in_srgb,var(--color-primary)_10%,transparent)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[color:var(--color-olive)]">
                  {currentUsers.length} usuarios
                </span>
              </div>

              <div className="max-h-[360px] overflow-auto rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)]">
                {loading ? (
                  <div className="px-4 py-10 text-center text-[12px] text-[color:var(--color-text-muted)]">
                    Cargando usuarios...
                  </div>
                ) : currentError ? (
                  <div className="px-4 py-10 text-center text-[12px] text-[color:var(--color-danger)]">
                    {currentError}
                  </div>
                ) : currentUsers.length === 0 ? (
                  <div className="px-4 py-10 text-center text-[12px] text-[color:var(--color-text-muted)]">
                    El rol no tiene usuarios asignados.
                  </div>
                ) : (
                  <table className="w-full text-[12px]">
                    <thead className="sticky top-0 bg-[color:var(--color-surface-muted)]">
                      <tr>
                        <Th>Usuario</Th>
                        <Th>Email</Th>
                        <Th>Estado</Th>
                        <Th align="right">Acción</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {currentUsers.map((user) => (
                        <tr
                          key={user.id}
                          className="border-t border-[color:var(--color-border-soft)]"
                        >
                          <Td>
                            <div className="flex flex-col gap-0.5">
                              <span className="font-semibold text-[color:var(--color-text-strong)]">
                                {user.name}
                              </span>
                              <span className="font-mono text-[10.5px] text-[color:var(--color-text-faint)]">
                                {user.id}
                              </span>
                            </div>
                          </Td>
                          <Td>
                            <div className="flex flex-col gap-0.5">
                              <span className="text-[color:var(--color-text)]">{user.email}</span>
                              <span className="text-[10.5px] text-[color:var(--color-text-faint)]">
                                Último login:{' '}
                                {user.lastLoginAt
                                  ? new Date(user.lastLoginAt).toLocaleString('es-ES')
                                  : 'Sin dato'}
                              </span>
                            </div>
                          </Td>
                          <Td>
                            <span
                              className={cn(
                                'inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em]',
                                user.isActive
                                  ? 'bg-[color:color-mix(in_srgb,var(--color-accent)_12%,transparent)] text-[color:var(--color-olive)]'
                                  : 'bg-[color:color-mix(in_srgb,var(--color-primary)_12%,transparent)] text-[color:var(--color-olive)]',
                              )}
                            >
                              {user.isActive ? 'Activo' : 'Suspendido'}
                            </span>
                          </Td>
                          <Td align="right">
                            {roleUsersDialog?.code === 'super_admin' &&
                            user.id === currentUserId ? (
                              <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[color:var(--color-text-faint)]">
                                Bloqueado
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onRevokeUser(user.id)}
                                disabled={saving}
                                className="inline-flex items-center gap-1 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1.5 text-[11px] font-semibold text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                <Icon name="x" size={11} strokeWidth={2.5} />
                                Quitar
                              </button>
                            )}
                          </Td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </section>

            <section className="flex flex-col gap-3 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-4">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-[13px] font-semibold text-[color:var(--color-text-strong)]">
                      Añadir usuarios
                    </h3>
                    <p className="mt-0.5 text-[11.5px] text-[color:var(--color-text-muted)]">
                      Filtra, selecciona varios usuarios y aplica el rol en bloque.
                    </p>
                  </div>
                  <span className="rounded-full bg-[color:color-mix(in_srgb,var(--color-accent)_10%,transparent)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[color:var(--color-olive)]">
                    {selectedCount} seleccionados
                  </span>
                </div>

                <label className="flex items-center gap-2 rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2">
                  <Icon name="search" size={12} strokeWidth={2.5} />
                  <input
                    type="search"
                    value={query}
                    onChange={(event) => onQueryChange(event.target.value)}
                    placeholder="Buscar por email, username o id"
                    className="min-w-0 flex-1 bg-transparent text-[12px] outline-none placeholder:text-[color:var(--color-text-faint)]"
                  />
                </label>
              </div>

              {message && (
                <div className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-3 py-2 text-[12px] text-[color:var(--color-text)]">
                  {message}
                </div>
              )}
              {candidatesError && (
                <div className="rounded-xl border border-[color:var(--color-primary)]/25 bg-[color:color-mix(in_srgb,var(--color-primary)_8%,white)] px-3 py-2 text-[12px] text-[color:var(--color-olive)]">
                  {candidatesError}
                </div>
              )}

              <div className="max-h-[300px] overflow-auto rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)]">
                {loading ? (
                  <div className="px-4 py-10 text-center text-[12px] text-[color:var(--color-text-muted)]">
                    Cargando candidatos...
                  </div>
                ) : candidateUsers.length === 0 ? (
                  <div className="px-4 py-10 text-center text-[12px] text-[color:var(--color-text-muted)]">
                    No hay usuarios para mostrar con ese filtro.
                  </div>
                ) : (
                  <div className="divide-y divide-[color:var(--color-border-soft)]">
                    {candidateUsers.map((user) => (
                      <label
                        key={user.id}
                        className={cn(
                          'flex cursor-pointer items-start gap-3 px-4 py-3 transition-colors hover:bg-[color:var(--color-surface-muted)]',
                          selectedIds.has(user.id) &&
                            'bg-[color:color-mix(in_srgb,var(--color-primary)_6%,white)]',
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={selectedIds.has(user.id)}
                          onChange={() => onToggleSelected(user.id)}
                          className="mt-1 h-4 w-4 rounded border-[color:var(--color-border)] text-[color:var(--color-olive)] focus:ring-[color:var(--color-primary)]"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-[color:var(--color-text-strong)]">
                              {user.name}
                            </span>
                            <span className="rounded-full bg-[color:color-mix(in_srgb,var(--color-border)_30%,transparent)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[color:var(--color-text-muted)]">
                              {user.isActive ? 'Activo' : 'Suspendido'}
                            </span>
                          </div>
                          <div className="mt-1 text-[11.5px] text-[color:var(--color-text-muted)]">
                            {user.email}
                          </div>
                          <div className="mt-1 font-mono text-[10.5px] text-[color:var(--color-text-faint)]">
                            {user.id}
                          </div>
                        </div>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-3">
                {canLoadMore ? (
                  <button
                    type="button"
                    onClick={() => void onLoadMore()}
                    disabled={loadingMore || loading}
                    className={cn(
                      'inline-flex items-center gap-2 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[12px] font-semibold text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-primary)]',
                      (loadingMore || loading) && 'cursor-not-allowed opacity-60',
                    )}
                  >
                    <Icon name="plus" size={12} strokeWidth={2.5} />
                    {loadingMore ? 'Cargando...' : 'Cargar más'}
                  </button>
                ) : (
                  <span className="text-[11.5px] text-[color:var(--color-text-faint)]">
                    No hay más usuarios para cargar.
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => void onAssignSelected()}
                  disabled={saving || selectedCount === 0}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-lg bg-[color:var(--color-primary)] px-3 py-2 text-[12px] font-semibold text-[color:var(--color-on-primary)] transition-colors hover:bg-[color:var(--color-primary-deep)]',
                    (saving || selectedCount === 0) && 'cursor-not-allowed opacity-60',
                  )}
                >
                  <Icon name="users" size={12} strokeWidth={2.5} />
                  {saving
                    ? 'Asignando...'
                    : `Añadir ${selectedCount > 0 ? selectedCount : ''}`.trim()}
                </button>
              </div>
            </section>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-[color:var(--color-border-soft)] px-5 py-4">
            <div className="text-[11.5px] text-[color:var(--color-text-muted)]">
              {roleUsersDialog?.code ? (
                <>
                  Rol técnico: <span className="font-mono">{roleUsersDialog.code}</span>
                </>
              ) : (
                'Selecciona un rol para gestionar sus usuarios.'
              )}
            </div>
            <div className="flex items-center gap-2">
              <Dialog.Close asChild>
                <button
                  type="button"
                  className="rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[12px] font-semibold text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-primary)]"
                >
                  Cerrar
                </button>
              </Dialog.Close>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function RolePermissionsDialog({
  open,
  rolePermissionsDialog,
  onOpenChange,
  loading,
  saving,
  currentError,
  candidatesError,
  message,
  currentPermissions,
  candidatePermissions,
  selectedCount,
  selectedCodes,
  query,
  onQueryChange,
  onToggleSelected,
  onAssignSelected,
  onRevokePermission,
}: {
  open: boolean;
  rolePermissionsDialog: RolePermissionsDialogState | null;
  onOpenChange: (open: boolean) => void;
  loading: boolean;
  saving: boolean;
  currentError: string | null;
  candidatesError: string | null;
  message: string | null;
  currentPermissions: RolePermissionAssignment[];
  candidatePermissions: PermissionCatalogTextRecord[];
  selectedCount: number;
  selectedCodes: Set<string>;
  query: string;
  onQueryChange: (value: string) => void;
  onToggleSelected: (permissionCode: string) => void;
  onAssignSelected: () => void;
  onRevokePermission: (permissionCode: string) => void;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[color:var(--color-text-strong)]/40 backdrop-blur-[2px]" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 flex max-h-[90vh] w-[min(94vw,1100px)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)]">
          <div className="flex items-start justify-between gap-4 border-b border-[color:var(--color-border-soft)] px-5 py-4">
            <div>
              <Dialog.Title className="font-[family-name:var(--font-display)] text-[18px] font-semibold leading-tight tracking-[-0.015em] text-[color:var(--color-text-strong)]">
                Permisos del rol {rolePermissionsDialog?.displayName ?? ''}
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-[12.5px] text-[color:var(--color-text-muted)]">
                Gestiona la relación N:M entre roles y permisos desde el back-office. Puedes añadir
                varios permisos a la vez y revocarlos uno a uno.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                className="rounded-full border border-[color:var(--color-border)] p-2 text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-olive)]"
              >
                <Icon name="x" size={14} strokeWidth={2.25} />
              </button>
            </Dialog.Close>
          </div>

          <div className="grid gap-4 overflow-auto px-5 py-4 lg:grid-cols-[1fr_1.1fr]">
            <section className="flex flex-col gap-3 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-[13px] font-semibold text-[color:var(--color-text-strong)]">
                    Permisos asignados
                  </h3>
                  <p className="mt-0.5 text-[11.5px] text-[color:var(--color-text-muted)]">
                    Permisos activos sobre este rol.
                  </p>
                </div>
                <span className="rounded-full bg-[color:color-mix(in_srgb,var(--color-primary)_10%,transparent)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[color:var(--color-olive)]">
                  {currentPermissions.filter((permission) => permission.isActive).length} permisos
                </span>
              </div>

              <div className="max-h-[360px] overflow-auto rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)]">
                {loading ? (
                  <div className="px-4 py-10 text-center text-[12px] text-[color:var(--color-text-muted)]">
                    Cargando permisos...
                  </div>
                ) : currentError ? (
                  <div className="px-4 py-10 text-center text-[12px] text-[color:var(--color-danger)]">
                    {currentError}
                  </div>
                ) : currentPermissions.filter((permission) => permission.isActive).length === 0 ? (
                  <div className="px-4 py-10 text-center text-[12px] text-[color:var(--color-text-muted)]">
                    El rol no tiene permisos activos.
                  </div>
                ) : (
                  <table className="w-full text-[12px]">
                    <thead className="sticky top-0 bg-[color:var(--color-surface-muted)]">
                      <tr>
                        <Th>Permiso</Th>
                        <Th>Módulo</Th>
                        <Th>Estado</Th>
                        <Th align="right">Acción</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {currentPermissions
                        .filter((permission) => permission.isActive)
                        .map((permission) => (
                          <tr
                            key={`${permission.permissionCode}-${permission.assignedAt}`}
                            className="border-t border-[color:var(--color-border-soft)]"
                          >
                            <Td>
                              <div className="flex flex-col gap-0.5">
                                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[color:var(--color-text-strong)]">
                                  {permission.permissionCode}
                                </span>
                                <span className="font-mono text-[10.5px] text-[color:var(--color-text-faint)]">
                                  {formatRolePermissionPeriod(permission)}
                                </span>
                              </div>
                            </Td>
                            <Td>
                              <span className="rounded-full bg-[color:color-mix(in_srgb,var(--color-accent)_12%,transparent)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[color:var(--color-olive)]">
                                {permission.permissionCode.split('.')[0] ?? 'general'}
                              </span>
                            </Td>
                            <Td>
                              <span className="inline-flex rounded-full bg-[color:color-mix(in_srgb,var(--color-accent)_12%,transparent)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[color:var(--color-olive)]">
                                Activo
                              </span>
                            </Td>
                            <Td align="right">
                              <button
                                type="button"
                                onClick={() => onRevokePermission(permission.permissionCode)}
                                disabled={saving}
                                className="inline-flex items-center gap-1 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1.5 text-[11px] font-semibold text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                <Icon name="x" size={11} strokeWidth={2.5} />
                                Quitar
                              </button>
                            </Td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                )}
              </div>

              {currentPermissions.some((permission) => !permission.isActive) && (
                <div className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-3 py-2">
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                    Historial
                  </div>
                  <div className="mt-2 flex flex-col gap-1.5">
                    {currentPermissions
                      .filter((permission) => !permission.isActive)
                      .map((permission) => (
                        <div
                          key={`${permission.permissionCode}-${permission.assignedAt}`}
                          className="flex items-center justify-between gap-3 rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-3 py-2"
                        >
                          <div className="min-w-0">
                            <div className="truncate font-mono text-[11px] uppercase tracking-[0.08em] text-[color:var(--color-text)]">
                              {permission.permissionCode}
                            </div>
                            <div className="mt-0.5 text-[11px] text-[color:var(--color-text-muted)]">
                              {formatRolePermissionPeriod(permission)}
                            </div>
                          </div>
                          <span className="rounded-sm bg-[color:var(--color-surface)] px-2 py-1 font-mono text-[9px] uppercase tracking-[0.08em] text-[color:var(--color-text-faint)]">
                            Revocado
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </section>

            <section className="flex flex-col gap-3 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-4">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-[13px] font-semibold text-[color:var(--color-text-strong)]">
                      Añadir permisos
                    </h3>
                    <p className="mt-0.5 text-[11.5px] text-[color:var(--color-text-muted)]">
                      Filtra permisos del catálogo y aplícalos en bloque sobre este rol.
                    </p>
                  </div>
                  <span className="rounded-full bg-[color:color-mix(in_srgb,var(--color-accent)_10%,transparent)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[color:var(--color-olive)]">
                    {selectedCount} seleccionados
                  </span>
                </div>

                <label className="flex items-center gap-2 rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2">
                  <Icon name="search" size={12} strokeWidth={2.5} />
                  <input
                    type="search"
                    value={query}
                    onChange={(event) => onQueryChange(event.target.value)}
                    placeholder="Buscar por código, módulo o descripción"
                    className="min-w-0 flex-1 bg-transparent text-[12px] outline-none placeholder:text-[color:var(--color-text-faint)]"
                  />
                </label>
              </div>

              {message && (
                <div className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-3 py-2 text-[12px] text-[color:var(--color-text)]">
                  {message}
                </div>
              )}
              {candidatesError && (
                <div className="rounded-xl border border-[color:var(--color-primary)]/25 bg-[color:color-mix(in_srgb,var(--color-primary)_8%,white)] px-3 py-2 text-[12px] text-[color:var(--color-olive)]">
                  {candidatesError}
                </div>
              )}

              <div className="max-h-[450px] overflow-auto rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)]">
                {loading ? (
                  <div className="px-4 py-10 text-center text-[12px] text-[color:var(--color-text-muted)]">
                    Cargando catálogo...
                  </div>
                ) : candidatePermissions.length === 0 ? (
                  <div className="px-4 py-10 text-center text-[12px] text-[color:var(--color-text-muted)]">
                    No hay permisos para mostrar con ese filtro.
                  </div>
                ) : (
                  <div className="divide-y divide-[color:var(--color-border-soft)]">
                    {candidatePermissions.map((permission) => (
                      <label
                        key={permission.code}
                        className={cn(
                          'flex cursor-pointer items-start gap-3 px-4 py-3 transition-colors hover:bg-[color:var(--color-surface-muted)]',
                          selectedCodes.has(permission.code) &&
                            'bg-[color:color-mix(in_srgb,var(--color-primary)_6%,white)]',
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={selectedCodes.has(permission.code)}
                          onChange={() => onToggleSelected(permission.code)}
                          className="mt-1 h-4 w-4 rounded border-[color:var(--color-border)] text-[color:var(--color-olive)] focus:ring-[color:var(--color-primary)]"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[color:var(--color-text-strong)]">
                              {permission.code}
                            </span>
                            <span className="rounded-full bg-[color:color-mix(in_srgb,var(--color-border)_30%,transparent)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[color:var(--color-text-muted)]">
                              {permission.module}
                            </span>
                          </div>
                          <div className="mt-1 text-[11.5px] text-[color:var(--color-text-muted)]">
                            {permission.description}
                          </div>
                        </div>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-[11.5px] text-[color:var(--color-text-faint)]">
                  {rolePermissionsDialog?.code ? (
                    <>
                      Rol técnico: <span className="font-mono">{rolePermissionsDialog.code}</span>
                    </>
                  ) : (
                    'Selecciona un rol para gestionar sus permisos.'
                  )}
                </span>

                <button
                  type="button"
                  onClick={() => void onAssignSelected()}
                  disabled={saving || selectedCount === 0}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-lg bg-[color:var(--color-primary)] px-3 py-2 text-[12px] font-semibold text-[color:var(--color-on-primary)] transition-colors hover:bg-[color:var(--color-primary-deep)]',
                    (saving || selectedCount === 0) && 'cursor-not-allowed opacity-60',
                  )}
                >
                  <Icon name="shield" size={12} strokeWidth={2.5} />
                  {saving
                    ? 'Asignando...'
                    : `Añadir ${selectedCount > 0 ? selectedCount : ''}`.trim()}
                </button>
              </div>
            </section>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-[color:var(--color-border-soft)] px-5 py-4">
            <Dialog.Close asChild>
              <button
                type="button"
                className="rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[12px] font-semibold text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-primary)]"
              >
                Cerrar
              </button>
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function TabButton({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'rounded-lg px-3 py-1.5 text-[11.5px] font-semibold transition-colors',
        active
          ? 'bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)]'
          : 'text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text)]',
      )}
    >
      {label}
    </button>
  );
}

function MetricCard({
  label,
  value,
  helper,
  tone = 'default',
}: {
  label: string;
  value: string;
  helper: string;
  tone?: 'default' | 'warning' | 'success';
}) {
  const toneClass =
    tone === 'warning'
      ? 'border-[color:var(--color-primary)]/25 bg-[color:color-mix(in_srgb,var(--color-primary)_8%,white)]'
      : tone === 'success'
        ? 'border-[color:var(--color-accent)]/25 bg-[color:color-mix(in_srgb,var(--color-accent)_8%,white)]'
        : 'border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]';

  return (
    <div className={cn('rounded-xl border p-3', toneClass)}>
      <div className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
        {label}
      </div>
      <div className="mt-1 text-[19px] font-semibold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
        {value}
      </div>
      <div className="mt-1 text-[11.5px] text-[color:var(--color-text-muted)]">{helper}</div>
    </div>
  );
}

function DriftList({ label, items }: { label: string; items: string[] }) {
  return (
    <div className="rounded-xl border border-[color:var(--color-border-soft)] bg-white/70 p-3">
      <div className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
        {label}
      </div>
      <div className="mt-1 flex flex-wrap gap-1.5">
        {items.length > 0 ? (
          items.map((item) => (
            <span
              key={item}
              className="rounded-full bg-[color:color-mix(in_srgb,var(--color-primary)_10%,transparent)] px-2 py-0.5 font-mono text-[10.5px] text-[color:var(--color-olive)]"
            >
              {item}
            </span>
          ))
        ) : (
          <span className="text-[11.5px] text-[color:var(--color-text-muted)]">Sin elementos</span>
        )}
      </div>
    </div>
  );
}

function Th({ children, align = 'left' }: { children: ReactNode; align?: 'left' | 'right' }) {
  return (
    <th
      className={cn(
        'px-3 py-2 text-left font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]',
        align === 'right' && 'text-right',
      )}
    >
      {children}
    </th>
  );
}

function Td({
  children,
  className,
  align = 'left',
}: {
  children: ReactNode;
  className?: string;
  align?: 'left' | 'right';
}) {
  return (
    <td className={cn('px-3 py-2 align-top', align === 'right' && 'text-right', className)}>
      {children}
    </td>
  );
}

function PageButton({
  onClick,
  disabled,
  label,
  rotate,
}: {
  onClick: () => void;
  disabled: boolean;
  label: string;
  rotate?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="flex h-7 items-center gap-1 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 text-[11px] font-semibold transition-colors hover:border-[color:var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-40"
    >
      <Icon name="chevron" size={11} strokeWidth={2.25} className={cn(rotate && 'rotate-180')} />
      {label}
    </button>
  );
}

function formatAssignmentPeriod(assignment: UserRoleAssignment): string {
  const assignedAt = new Date(assignment.assignedAt).toLocaleString('es-ES', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

  if (!assignment.deactivatedAt) {
    return `Asignado ${assignedAt}`;
  }

  const deactivatedAt = new Date(assignment.deactivatedAt).toLocaleString('es-ES', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
  return `Asignado ${assignedAt} · Revocado ${deactivatedAt}`;
}

function formatRolePermissionPeriod(permission: RolePermissionAssignment): string {
  const assignedAt = new Date(permission.assignedAt).toLocaleString('es-ES', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

  if (!permission.deactivatedAt) {
    return `Asignado ${assignedAt}`;
  }

  const deactivatedAt = new Date(permission.deactivatedAt).toLocaleString('es-ES', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
  return `Asignado ${assignedAt} · Revocado ${deactivatedAt}`;
}

function buildFullName(firstName: string, lastName: string): string | null {
  const full = [firstName.trim(), lastName.trim()].filter(Boolean).join(' ');
  return full.length > 0 ? full : null;
}

function getUserInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || 'A';
}

function formatIp(ip: string | null): string {
  if (!ip) return '—';
  return ip.replace(/^::ffff:/i, '');
}
