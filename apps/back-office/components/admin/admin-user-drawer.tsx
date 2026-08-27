'use client';

import { AdminConfirmDestructiveModal } from '@/components/admin/admin-confirm-destructive-modal';
import { AdminForcePasswordResetModal } from '@/components/admin/admin-force-password-reset-modal';
import { AdminSubscriptionGrantModal } from '@/components/admin/admin-subscription-grant-modal';
import {
  type BillingPlan,
  postSubscriptionGrant,
} from '@/features/admin/api/contracts/comm-billing.contract';
import {
  type RoleCatalogTextRecord,
  fetchRoleCatalog,
} from '@/features/admin/api/contracts/identity-catalog.contract';
import {
  type RolePermissionAssignment,
  fetchRolePermissionAssignments,
} from '@/features/admin/api/contracts/role-permissions.contract';
import {
  type PushPermissionResponseView,
  type PushSubscriptionView,
  type UserAuditLogPageResponse,
  type UserDetailUnavailableTabResponse,
  type UserDeviceView,
  type UserProfileTabResponse,
  type UserRoleAssignment,
  type UserRoleAssignmentsTabResponse,
  type UserSubscriptionsTabResponse,
  fetchAdminUserAuditLogPage,
  fetchAdminUserDevices,
  fetchAdminUserNotesTab,
  fetchAdminUserProfileTab,
  fetchAdminUserPushPermissionResponses,
  fetchAdminUserPushSubscriptions,
  fetchAdminUserRoleAssignmentsTab,
  fetchAdminUserSubscriptionsTab,
  sendAdminUserPushNotification,
} from '@/features/admin/api/contracts/user-detail.contract';
import type { AdminUserListItem } from '@/features/admin/api/contracts/users.contract';
import {
  adminUserAssignRole,
  adminUserBulkAnonymize,
  adminUserForce2FAReset,
  adminUserForcePasswordReset,
  adminUserRevokeRole,
} from '@/features/admin/api/contracts/users.contract';
import { emitAudit } from '@/lib/admin/audit-client';
import { useAdminPermissionStore } from '@/lib/admin/permission-store';
import { useAdminSessionStore } from '@/lib/admin/session-store';
import { useHasPermission } from '@/lib/admin/use-require-permission';
import { logError } from '@/lib/log-error';
import * as Dialog from '@radix-ui/react-dialog';
import { AutoSkeleton } from '@shared/ui';
import { Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { type ReactNode, useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  type EffectivePermissionRow,
  aggregateEffectivePermissions,
  getActiveBackofficeAssignments,
  getPermissionRoleCodes,
} from './admin-user-roles';

interface AdminUserDrawerProps {
  userId: string | null;
  summaryUser: AdminUserListItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUserChanged?: () => void;
}

type Tab = 'profile' | 'roles' | 'subscriptions' | 'push' | 'audit' | 'notes';
type LoadStatus = 'idle' | 'loading' | 'ready' | 'error';

type LoadState<T> = {
  status: LoadStatus;
  data: T | null;
  error: string | null;
};

const AUDIT_PAGE_SIZE = 10;

function createLoadState<T>(): LoadState<T> {
  return { status: 'idle', data: null, error: null };
}

function parseDeviceAndBrowser(userAgent: string): string {
  if (!userAgent) return 'Desconocido';
  let os = 'Desconocido';
  if (/Windows/.test(userAgent)) os = 'Windows';
  else if (/iPhone/.test(userAgent)) os = 'iPhone';
  else if (/iPad/.test(userAgent)) os = 'iPad';
  else if (/Mac OS X/.test(userAgent)) os = 'Mac';
  else if (/Android/.test(userAgent)) os = 'Android';
  else if (/Linux/.test(userAgent)) os = 'Linux';

  let browser = '';
  if (/Edg\//.test(userAgent)) browser = 'Edge';
  else if (/OPR\//.test(userAgent)) browser = 'Opera';
  else if (/Chrome\//.test(userAgent) || /CriOS\//.test(userAgent)) browser = 'Chrome';
  else if (/Firefox\//.test(userAgent) || /FxiOS\//.test(userAgent)) browser = 'Firefox';
  else if (/Safari\//.test(userAgent)) browser = 'Safari';

  return browser ? `${os} · ${browser}` : os;
}

export function AdminUserDrawer({
  userId,
  summaryUser,
  open,
  onOpenChange,
  onUserChanged,
}: AdminUserDrawerProps) {
  const [tab, setTab] = useState<Tab>('profile');
  const [profileState, setProfileState] = useState<LoadState<UserProfileTabResponse>>(() =>
    createLoadState<UserProfileTabResponse>(),
  );
  const [roleAssignmentsState, setRoleAssignmentsState] = useState<
    LoadState<UserRoleAssignmentsTabResponse>
  >(() => createLoadState<UserRoleAssignmentsTabResponse>());
  const [subscriptionsState, setSubscriptionsState] = useState<
    LoadState<UserSubscriptionsTabResponse>
  >(() => createLoadState<UserSubscriptionsTabResponse>());
  const [auditState, setAuditState] = useState<LoadState<UserAuditLogPageResponse>>(() =>
    createLoadState<UserAuditLogPageResponse>(),
  );
  const [pushPermissionState, setPushPermissionState] = useState<
    LoadState<PushPermissionResponseView[]>
  >(() => createLoadState<PushPermissionResponseView[]>());
  const [pushState, setPushState] = useState<LoadState<PushSubscriptionView[]>>(() =>
    createLoadState<PushSubscriptionView[]>(),
  );
  const [devicesState, setDevicesState] = useState<LoadState<UserDeviceView[]>>(() =>
    createLoadState<UserDeviceView[]>(),
  );
  const [notesState, setNotesState] = useState<LoadState<UserDetailUnavailableTabResponse>>(() =>
    createLoadState<UserDetailUnavailableTabResponse>(),
  );
  const [roleCatalogState, setRoleCatalogState] = useState<LoadState<RoleCatalogTextRecord[]>>(() =>
    createLoadState<RoleCatalogTextRecord[]>(),
  );
  const [effectivePermissionsState, setEffectivePermissionsState] = useState<
    LoadState<EffectivePermissionRow[]>
  >(() => createLoadState<EffectivePermissionRow[]>());
  const [auditPage, setAuditPage] = useState(0);
  const [profileReloadKey, setProfileReloadKey] = useState(0);
  const [selectedRoleCode, setSelectedRoleCode] = useState('');
  const [roleMutationError, setRoleMutationError] = useState<string | null>(null);
  const [roleMutationBusy, setRoleMutationBusy] = useState(false);
  const [force2FAResetOpen, setForce2FAResetOpen] = useState(false);
  const [forcePasswordResetOpen, setForcePasswordResetOpen] = useState(false);
  const [anonymizeOpen, setAnonymizeOpen] = useState(false);
  const [anonymizeBusy, setAnonymizeBusy] = useState(false);
  const [anonymizeError, setAnonymizeError] = useState<string | null>(null);
  const [grantSubscriptionOpen, setGrantSubscriptionOpen] = useState(false);
  const [subscriptionsReloadKey, setSubscriptionsReloadKey] = useState(0);
  const canForce2FAReset = useHasPermission('users.write');
  const canManageRoles = useHasPermission('users.manage');
  const canManageBilling = useHasPermission('billing.subscription_override');
  const currentRole = useAdminPermissionStore((s) => s.role);
  const currentUserId = useAdminSessionStore((s) => s.user?.id ?? null);

  useEffect(() => {
    if (!open) {
      setTab('profile');
      setProfileState(createLoadState<UserProfileTabResponse>());
      setRoleAssignmentsState(createLoadState<UserRoleAssignmentsTabResponse>());
      setSubscriptionsState(createLoadState<UserSubscriptionsTabResponse>());
      setPushState(createLoadState<PushSubscriptionView[]>());
      setPushPermissionState(createLoadState<PushPermissionResponseView[]>());
      setDevicesState(createLoadState<UserDeviceView[]>());
      setAuditState(createLoadState<UserAuditLogPageResponse>());
      setNotesState(createLoadState<UserDetailUnavailableTabResponse>());
      setRoleCatalogState(createLoadState<RoleCatalogTextRecord[]>());
      setEffectivePermissionsState(createLoadState<EffectivePermissionRow[]>());
      setAuditPage(0);
      setProfileReloadKey(0);
      setSelectedRoleCode('');
      setRoleMutationError(null);
      setRoleMutationBusy(false);
      setForce2FAResetOpen(false);
      setForcePasswordResetOpen(false);
      setAnonymizeOpen(false);
      setAnonymizeBusy(false);
      setAnonymizeError(null);
      setGrantSubscriptionOpen(false);
      return;
    }

    if (!userId) {
      setProfileState(createLoadState<UserProfileTabResponse>());
      setRoleAssignmentsState(createLoadState<UserRoleAssignmentsTabResponse>());
      setSubscriptionsState(createLoadState<UserSubscriptionsTabResponse>());
      setPushState(createLoadState<PushSubscriptionView[]>());
      setPushPermissionState(createLoadState<PushPermissionResponseView[]>());
      setAuditState(createLoadState<UserAuditLogPageResponse>());
      setNotesState(createLoadState<UserDetailUnavailableTabResponse>());
      setRoleCatalogState(createLoadState<RoleCatalogTextRecord[]>());
      setEffectivePermissionsState(createLoadState<EffectivePermissionRow[]>());
      setAuditPage(0);
      setProfileReloadKey(0);
      setSelectedRoleCode('');
      setRoleMutationError(null);
      setRoleMutationBusy(false);
      setForce2FAResetOpen(false);
      setForcePasswordResetOpen(false);
      setAnonymizeOpen(false);
      setAnonymizeBusy(false);
      setAnonymizeError(null);
      setGrantSubscriptionOpen(false);
    }
  }, [open, userId]);

  useEffect(() => {
    if (!open || !userId) return;

    let cancelled = false;
    setProfileState({ status: 'loading', data: null, error: null });
    void fetchAdminUserProfileTab(userId)
      .then((data) => {
        if (!cancelled) {
          setProfileState({ status: 'ready', data, error: null });
        }
      })
      .catch((err) => {
        logError('admin-user-profile-tab', err);
        if (!cancelled) {
          setProfileState({
            status: 'error',
            data: null,
            error: err instanceof Error ? err.message : 'No se pudo cargar la pestaña Perfil.',
          });
        }
      });

    setRoleAssignmentsState({ status: 'loading', data: null, error: null });
    void fetchAdminUserRoleAssignmentsTab(userId)
      .then((data) => {
        if (!cancelled) {
          setRoleAssignmentsState({ status: 'ready', data, error: null });
        }
      })
      .catch((err) => {
        logError('admin-user-role-assignments-tab', err);
        if (!cancelled) {
          setRoleAssignmentsState({
            status: 'error',
            data: null,
            error: err instanceof Error ? err.message : 'No se pudo cargar la pestaña Roles.',
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, userId, profileReloadKey]);

  useEffect(() => {
    if (!open || !userId) return;

    let cancelled = false;
    setRoleCatalogState({ status: 'loading', data: null, error: null });
    void fetchRoleCatalog()
      .then((data) => {
        if (!cancelled) {
          setRoleCatalogState({ status: 'ready', data, error: null });
        }
      })
      .catch((err) => {
        logError('admin-user-role-catalog', err);
        if (!cancelled) {
          setRoleCatalogState({
            status: 'error',
            data: null,
            error: err instanceof Error ? err.message : 'No se pudo cargar el catálogo de roles.',
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, userId]);

  useEffect(() => {
    if (!open || !userId || tab !== 'roles') return;
    if (roleAssignmentsState.status !== 'ready' || roleCatalogState.status !== 'ready') return;

    const assignments = roleAssignmentsState.data?.roleAssignments ?? [];
    const roleCatalog = roleCatalogState.data ?? [];
    const activeRoleCodes = getPermissionRoleCodes(assignments, roleCatalog);

    if (activeRoleCodes.length === 0) {
      setEffectivePermissionsState({ status: 'ready', data: [], error: null });
      return;
    }

    let cancelled = false;
    setEffectivePermissionsState({
      status: 'loading',
      data: null,
      error: null,
    });

    void Promise.all(
      activeRoleCodes.map(async (roleCode) => ({
        roleCode,
        permissions: await fetchRolePermissionAssignments(roleCode),
      })),
    )
      .then((results) => {
        if (cancelled) return;

        setEffectivePermissionsState({
          status: 'ready',
          data: aggregateEffectivePermissions(results, roleCatalog),
          error: null,
        });
      })
      .catch((err) => {
        logError('admin-user-effective-permissions', err);
        if (!cancelled) {
          setEffectivePermissionsState({
            status: 'error',
            data: null,
            error:
              err instanceof Error
                ? err.message
                : 'No se pudo cargar la visión efectiva de permisos.',
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    open,
    userId,
    tab,
    roleAssignmentsState.status,
    roleAssignmentsState.data,
    roleCatalogState.status,
    roleCatalogState.data,
  ]);

  useEffect(() => {
    if (!open || !userId) return;

    let cancelled = false;
    setSubscriptionsState({ status: 'loading', data: null, error: null });
    void fetchAdminUserSubscriptionsTab(userId)
      .then((data) => {
        if (!cancelled) {
          setSubscriptionsState({ status: 'ready', data, error: null });
        }
      })
      .catch((err) => {
        logError('admin-user-subscriptions-tab', err);
        if (!cancelled) {
          setSubscriptionsState({
            status: 'error',
            data: null,
            error:
              err instanceof Error ? err.message : 'No se pudo cargar la pestaña Suscripciones.',
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, userId, subscriptionsReloadKey]);

  useEffect(() => {
    if (!open || !userId) return;

    let cancelled = false;
    setPushState({ status: 'loading', data: null, error: null });
    setPushPermissionState({ status: 'loading', data: null, error: null });
    setDevicesState({ status: 'loading', data: null, error: null });

    void Promise.all([
      fetchAdminUserPushPermissionResponses(userId).catch((err) => {
        logError('admin-user-push-permission', err);
        if (!cancelled) {
          setPushPermissionState({
            status: 'error',
            data: null,
            error: err instanceof Error ? err.message : 'Error cargando permisos push',
          });
        }
        return null;
      }),
      fetchAdminUserPushSubscriptions(userId).catch((err) => {
        logError('admin-user-push-tab', err);
        return [];
      }),
      fetchAdminUserDevices(userId).catch((err) => {
        logError('admin-user-devices-tab', err);
        return [];
      }),
    ]).then(([permissionsData, pushData, devicesData]) => {
      if (!cancelled) {
        if (permissionsData !== null) {
          setPushPermissionState({
            status: 'ready',
            data: permissionsData,
            error: null,
          });
        }
        setPushState({ status: 'ready', data: pushData, error: null });
        setDevicesState({ status: 'ready', data: devicesData, error: null });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [open, userId]);

  useEffect(() => {
    if (!open || !userId) return;

    let cancelled = false;
    setNotesState({ status: 'loading', data: null, error: null });
    void fetchAdminUserNotesTab(userId)
      .then((data) => {
        if (!cancelled) {
          setNotesState({ status: 'ready', data, error: null });
        }
      })
      .catch((err) => {
        logError('admin-user-notes-tab', err);
        if (!cancelled) {
          setNotesState({
            status: 'error',
            data: null,
            error: err instanceof Error ? err.message : 'No se pudo cargar la pestaña Notas.',
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, userId]);

  useEffect(() => {
    if (!open || !userId) return;

    let cancelled = false;
    setAuditState({ status: 'loading', data: null, error: null });
    void fetchAdminUserAuditLogPage(userId, {
      skip: auditPage * AUDIT_PAGE_SIZE,
      take: AUDIT_PAGE_SIZE,
    })
      .then((data) => {
        if (!cancelled) {
          setAuditState({ status: 'ready', data, error: null });
        }
      })
      .catch((err) => {
        logError('admin-user-audit-tab', err);
        if (!cancelled) {
          setAuditState({
            status: 'error',
            data: null,
            error: err instanceof Error ? err.message : 'No se pudo cargar la pestaña Audit log.',
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, userId, auditPage]);

  async function handleForce2FAReset() {
    if (!userId) return;

    await adminUserForce2FAReset(userId);
    await emitAudit({
      action: 'admin.users.force_2fa_reset',
      entity: { type: 'user', id: userId },
      severity: 'WARN',
      reason: `Force 2FA reset ${summaryUser?.email ?? userId}`,
    });
    setForce2FAResetOpen(false);
    onUserChanged?.();
    setProfileReloadKey((value) => value + 1);
  }

  async function handleForcePasswordReset(newPassword: string, reason: string) {
    if (!userId) return;

    try {
      await adminUserForcePasswordReset(userId, { newPassword, reason });
      await emitAudit({
        action: 'admin.users.force_password_reset',
        entity: { type: 'user', id: userId },
        severity: 'WARN',
        reason: `Contraseña reseteada forzosamente a ${summaryUser?.email ?? userId}. Motivo: ${reason}`,
      });
      setForcePasswordResetOpen(false);
      onUserChanged?.();
      setProfileReloadKey((value) => value + 1);
      toast.success('Contraseña cambiada correctamente.');
    } catch (err) {
      logError('admin-user-force-password-reset', err);
      toast.error(err instanceof Error ? err.message : 'No se pudo cambiar la contraseña.');
    }
  }

  async function handleAnonymize(reason: string) {
    if (!userId) return;

    setAnonymizeBusy(true);
    setAnonymizeError(null);

    try {
      await adminUserBulkAnonymize([userId], reason);
      await emitAudit({
        action: 'admin.users.anonymize',
        entity: { type: 'user', id: userId },
        severity: 'WARN',
        reason: `Borrado usuario ${summaryUser?.email ?? userId}: ${reason}`,
      });
      setAnonymizeOpen(false);
      onUserChanged?.();
      onOpenChange(false);
    } catch (err) {
      logError('admin-user-anonymize', err);
      setAnonymizeError(err instanceof Error ? err.message : 'No se pudo borrar el usuario.');
    } finally {
      setAnonymizeBusy(false);
    }
  }

  async function handleAssignRole() {
    if (!userId || !selectedRoleCode) return;

    setRoleMutationBusy(true);
    setRoleMutationError(null);

    try {
      await adminUserAssignRole(userId, selectedRoleCode);
      await emitAudit({
        action: 'admin.users.assign_role',
        entity: { type: 'user', id: userId },
        severity: 'WARN',
        reason: `Asignado rol ${selectedRoleCode} a ${summaryUser?.email ?? userId}`,
      });
      onUserChanged?.();
      setProfileReloadKey((value) => value + 1);
    } catch (err) {
      logError('admin-user-assign-role', err);
      setRoleMutationError(err instanceof Error ? err.message : 'No se pudo asignar el rol.');
    } finally {
      setRoleMutationBusy(false);
    }
  }

  async function handleRevokeRole(roleCode: string) {
    if (!userId) return;

    setRoleMutationBusy(true);
    setRoleMutationError(null);

    try {
      await adminUserRevokeRole(userId, roleCode);
      await emitAudit({
        action: 'admin.users.revoke_role',
        entity: { type: 'user', id: userId },
        severity: 'WARN',
        reason: `Revocado rol ${roleCode} de ${summaryUser?.email ?? userId}`,
      });
      onUserChanged?.();
      setProfileReloadKey((value) => value + 1);
    } catch (err) {
      logError('admin-user-revoke-role', err);
      setRoleMutationError(err instanceof Error ? err.message : 'No se pudo revocar el rol.');
    } finally {
      setRoleMutationBusy(false);
    }
  }

  async function handleGrantSubscription(params: {
    plan: BillingPlan;
    reason: string;
  }) {
    if (!userId) return;
    await postSubscriptionGrant(userId, {
      plan: params.plan,
      reason: params.reason,
    });
    await emitAudit({
      action: 'admin.billing.subscription_grant',
      entity: { type: 'user', id: userId },
      severity: 'WARN',
      reason: `Suscripción manual concedida (${params.plan}) a ${summaryUser?.email ?? userId}: ${params.reason}`,
    });
    setGrantSubscriptionOpen(false);
    setSubscriptionsReloadKey((k) => k + 1);
  }

  const profile = profileState.data;
  const roleAssignments = roleAssignmentsState.data?.roleAssignments ?? [];
  const isSelfTarget = summaryUser?.id != null && summaryUser.id === currentUserId;
  const activeRoleCodes = new Set(
    getActiveBackofficeAssignments(roleAssignments, roleCatalogState.data ?? []).map(
      (assignment) => assignment.roleCode,
    ),
  );
  const availableRoles = (roleCatalogState.data ?? [])
    .filter((role) => role.isBackofficeRole)
    .filter((role) => currentRole === 'super_admin' || role.code !== 'super_admin')
    .filter((role) => !activeRoleCodes.has(role.code));

  useEffect(() => {
    if (!canManageRoles) {
      return;
    }

    if (availableRoles.length === 0) {
      if (selectedRoleCode) {
        setSelectedRoleCode('');
      }
      return;
    }

    if (!availableRoles.some((role) => role.code === selectedRoleCode)) {
      setSelectedRoleCode(availableRoles[0]?.code ?? '');
    }
  }, [availableRoles, canManageRoles, selectedRoleCode]);

  const headerName = getHeaderName(profile, summaryUser);
  const headerEmail = profile?.access.email ?? summaryUser?.email ?? null;

  return (
    <>
      <Dialog.Root open={open} onOpenChange={onOpenChange}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[color:var(--color-text-strong)]/30 backdrop-blur-[1px]" />
          <Dialog.Content
            className="fixed right-0 top-0 z-50 flex h-screen w-full max-w-[720px] flex-col bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)]"
            aria-describedby={undefined}
            data-component-id="CMP-R025.C02-UserDrawer"
          >
            <header className="flex items-start justify-between gap-3 border-b border-[color:var(--color-border-soft)] px-5 py-3.5">
              <div className="flex flex-col gap-1">
                <Dialog.Title className="font-[family-name:var(--font-display)] text-[16px] font-semibold leading-tight tracking-[-0.015em] text-[color:var(--color-text-strong)]">
                  {headerName}
                </Dialog.Title>
                {headerEmail && (
                  <span className="font-mono text-[11px] text-[color:var(--color-text-muted)]">
                    {headerEmail}
                  </span>
                )}
              </div>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Cerrar drawer"
                  className="flex h-8 w-8 items-center justify-center rounded-md text-[color:var(--color-text-muted)] transition-colors hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-olive)]"
                >
                  <Icon name="x" size={14} strokeWidth={2.25} />
                </button>
              </Dialog.Close>
            </header>

            <nav
              className="flex border-b border-[color:var(--color-border-soft)] px-5"
              aria-label="Secciones detalle usuario"
            >
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={cn(
                    'relative px-3 py-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] transition-colors',
                    tab === t.id
                      ? 'text-[color:var(--color-olive)]'
                      : 'text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text)]',
                  )}
                  aria-current={tab === t.id ? 'page' : undefined}
                  data-component-id={`CMP-R025.C02-UserDrawer-Tab-${t.id}`}
                >
                  {t.label}
                  {tab === t.id && (
                    <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[color:var(--color-primary)]" />
                  )}
                </button>
              ))}
            </nav>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              {!userId && <EmptyState>Sin usuario seleccionado</EmptyState>}

              {userId && tab === 'profile' && (
                <ProfileTab
                  state={profileState}
                  summaryUser={summaryUser}
                  canForce2FAReset={canForce2FAReset}
                  canManageRoles={canManageRoles}
                  currentRole={currentRole}
                  selectedRoleCode={selectedRoleCode}
                  availableRoles={availableRoles}
                  roleAssignments={roleAssignmentsState.data?.roleAssignments ?? []}
                  roleMutationBusy={roleMutationBusy}
                  roleMutationError={roleMutationError}
                  isSelfTarget={isSelfTarget}
                  anonymizeError={anonymizeError}
                  onForce2FAReset={() => setForce2FAResetOpen(true)}
                  onForcePasswordReset={() => setForcePasswordResetOpen(true)}
                  onDeleteUser={() => setAnonymizeOpen(true)}
                  onAssignRole={handleAssignRole}
                  onRevokeRole={handleRevokeRole}
                  onSelectedRoleCodeChange={setSelectedRoleCode}
                />
              )}

              {userId && tab === 'roles' && (
                <RolesTab
                  profileState={profileState}
                  roleAssignmentsState={roleAssignmentsState}
                  permissionsState={effectivePermissionsState}
                  roleCatalogState={roleCatalogState}
                  canManageRoles={canManageRoles}
                  currentRole={currentRole}
                  selectedRoleCode={selectedRoleCode}
                  availableRoles={availableRoles}
                  roleMutationBusy={roleMutationBusy}
                  roleMutationError={roleMutationError}
                  isSelfTarget={isSelfTarget}
                  onAssignRole={handleAssignRole}
                  onRevokeRole={handleRevokeRole}
                  onSelectedRoleCodeChange={setSelectedRoleCode}
                />
              )}

              {userId && tab === 'subscriptions' && (
                <SubscriptionsTab
                  state={subscriptionsState}
                  canManageBilling={canManageBilling}
                  onGrantSubscription={() => setGrantSubscriptionOpen(true)}
                />
              )}

              {userId && tab === 'push' && (
                <PushTab
                  state={pushState}
                  permissionState={pushPermissionState}
                  devicesState={devicesState}
                  userId={userId}
                />
              )}

              {userId && tab === 'audit' && (
                <AuditTab
                  state={auditState}
                  page={auditPage}
                  onPrev={() => setAuditPage((prev) => Math.max(0, prev - 1))}
                  onNext={() => setAuditPage((prev) => prev + 1)}
                />
              )}

              {userId && tab === 'notes' && <UnavailableTab state={notesState} />}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <AdminConfirmDestructiveModal
        open={force2FAResetOpen}
        onOpenChange={setForce2FAResetOpen}
        title="Forzar reinicio de 2FA"
        description="Se reiniciará la configuración de 2FA de este usuario y quedará registrado en audit_log. El usuario tendrá que volver a configurar su segundo factor en el próximo acceso."
        confirmWord="RESET2FA"
        confirmLabel="Resetear 2FA"
        tone="danger"
        onConfirm={handleForce2FAReset}
      />
      <AdminForcePasswordResetModal
        open={forcePasswordResetOpen}
        onOpenChange={setForcePasswordResetOpen}
        title={`Cambiar contraseña · ${summaryUser?.email ?? userId}`}
        onConfirm={handleForcePasswordReset}
      />
      <AdminConfirmDestructiveModal
        open={anonymizeOpen}
        onOpenChange={setAnonymizeOpen}
        title="Borrar usuario"
        description="Esta acción es irreversible. Se eliminará el acceso del usuario y sus datos personales serán ofuscados, manteniendo un registro anónimo para métricas (RGPD)."
        confirmWord="BORRAR"
        confirmLabel={anonymizeBusy ? 'Borrando...' : 'Borrar usuario'}
        tone="danger"
        requireReason
        minReasonLength={10}
        reasonLabel="Motivo del borrado (mín. 10 caracteres)"
        onConfirm={(reason) => handleAnonymize(reason ?? '')}
      />
      <AdminSubscriptionGrantModal
        open={grantSubscriptionOpen}
        onOpenChange={setGrantSubscriptionOpen}
        title={`Añadir suscripción manual · ${summaryUser?.email ?? userId}`}
        description="Otorga una suscripción activa sin procesar pagos en Stripe. El MRR será de €0.00."
        targetUser={userId && summaryUser ? { userId, userEmail: summaryUser.email } : null}
        onConfirm={handleGrantSubscription}
      />
    </>
  );
}

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'profile', label: 'Perfil' },
  { id: 'roles', label: 'Roles' },
  { id: 'subscriptions', label: 'Suscripciones' },
  { id: 'push', label: 'Push' },
  { id: 'audit', label: 'Audit log' },
  { id: 'notes', label: 'Notas' },
];

function ProfileTab({
  state,
  summaryUser,
  canForce2FAReset,
  canManageRoles,
  currentRole,
  selectedRoleCode,
  availableRoles,
  roleAssignments,
  roleMutationBusy,
  roleMutationError,
  isSelfTarget,
  anonymizeError,
  onForce2FAReset,
  onForcePasswordReset,
  onDeleteUser,
  onAssignRole,
  onRevokeRole,
  onSelectedRoleCodeChange,
}: {
  state: LoadState<UserProfileTabResponse>;
  summaryUser: AdminUserListItem | null;
  canForce2FAReset: boolean;
  canManageRoles: boolean;
  currentRole: string | null;
  selectedRoleCode: string;
  availableRoles: RoleCatalogTextRecord[];
  roleAssignments: UserRoleAssignment[];
  roleMutationBusy: boolean;
  roleMutationError: string | null;
  isSelfTarget: boolean;
  anonymizeError: string | null;
  onForce2FAReset: () => void;
  onForcePasswordReset: () => void;
  onDeleteUser: () => void;
  onAssignRole: () => void;
  onRevokeRole: (roleCode: string) => void;
  onSelectedRoleCodeChange: (roleCode: string) => void;
}) {
  if (state.status === 'loading' || state.status === 'idle') {
    return <SectionLoader label="Cargando perfil..." />;
  }

  if (state.status === 'error') {
    return <SectionError message={state.error ?? 'No se pudo cargar el perfil.'} />;
  }

  if (!state.data) {
    return <EmptyState>Sin datos de perfil</EmptyState>;
  }

  const { access, profile } = state.data;
  const fullName = profile
    ? (buildFullName(profile.firstName, profile.lastName) ??
      access.username ??
      summaryUser?.name ??
      '—')
    : (access.username ?? summaryUser?.name ?? '—');
  const avatarUrl = summaryUser?.avatarUrl ?? profile?.avatarUrl ?? null;
  const lastLoginAt = summaryUser?.lastLoginAt ?? null;

  return (
    <div className="flex flex-col gap-6">
      {anonymizeError && (
        <div
          role="alert"
          className="rounded-md border border-[color:var(--color-primary-deep)]/25 bg-[color:color-mix(in_srgb,var(--color-primary-deep)_8%,white)] px-3 py-2 text-[12px] text-[color:var(--color-olive)]"
        >
          {anonymizeError}
        </div>
      )}

      {/* Header card */}
      <div className="flex items-center justify-between rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-4 py-4 shadow-[var(--shadow-xs)]">
        <div className="flex items-center gap-4">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={fullName}
              className="h-12 w-12 rounded-full object-cover shadow-sm"
            />
          ) : (
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[color:var(--color-primary)]/10 font-mono text-[13px] font-semibold uppercase text-[color:var(--color-olive)] shadow-sm">
              {getUserInitials(fullName)}
            </div>
          )}
          <div className="flex flex-col">
            <h2 className="text-[15px] font-bold tracking-tight text-[color:var(--color-text-strong)]">
              {fullName}
            </h2>
            <div className="mt-0.5 flex items-center gap-2 font-mono text-[11px] text-[color:var(--color-text-muted)]">
              <span>{access.email}</span>
              {access.emailVerified && (
                <span className="flex items-center gap-1 rounded-sm bg-green-500/10 px-1.5 py-0.5 font-sans text-[10px] font-bold uppercase tracking-widest text-green-700">
                  <Icon name="check" size={10} strokeWidth={3} />
                  Verificado
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {canForce2FAReset && (
            <button
              type="button"
              onClick={onForcePasswordReset}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 text-[11px] font-semibold text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-olive)]"
            >
              <Icon name="shield" size={12} strokeWidth={2.5} />
              Reset Pass
            </button>
          )}
          {canForce2FAReset && (
            <button
              type="button"
              onClick={onForce2FAReset}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 text-[11px] font-semibold text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-olive)]"
            >
              <Icon name="shield" size={12} strokeWidth={2.5} />
              Reset 2FA
            </button>
          )}
          {canForce2FAReset && !isSelfTarget && (
            <button
              type="button"
              onClick={onDeleteUser}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-red-500/30 bg-red-50/50 px-2.5 text-[11px] font-semibold text-red-600 transition-colors hover:border-red-500 hover:bg-red-50"
            >
              <Icon name="trash" size={12} strokeWidth={2.5} />
              Borrar
            </button>
          )}
        </div>
      </div>

      {/* Info grid */}
      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-3 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-xs)]">
          <h3 className="font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-[color:var(--color-text-faint)]">
            Identidad
          </h3>
          <dl className="flex flex-col gap-2 text-[12px]">
            <Field label="ID usuario">
              <code className="font-mono text-[11px] text-[color:var(--color-text-muted)]">
                {access.userId}
              </code>
            </Field>
            <Field label="Username">{access.username}</Field>
            <Field label="Alta en sistema">
              {summaryUser?.createdAt ? (
                new Date(summaryUser.createdAt).toLocaleDateString('es-ES', {
                  year: 'numeric',
                  month: 'short',
                  day: '2-digit',
                })
              ) : (
                <Unavailable />
              )}
            </Field>
            {profile?.phone && <Field label="Teléfono">{profile.phone}</Field>}
            {profile?.timeZone && <Field label="Zona horaria">{profile.timeZone}</Field>}
            {(profile?.city || profile?.country) && (
              <Field label="Ubicación">
                {[profile.city, profile.country].filter(Boolean).join(', ')}
              </Field>
            )}
          </dl>
        </div>

        <div className="flex flex-col gap-3 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-xs)]">
          <h3 className="font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-[color:var(--color-text-faint)]">
            Acceso
          </h3>
          <dl className="flex flex-col gap-2 text-[12px]">
            <Field label="Estado cuenta">
              <span
                className={cn(
                  'inline-flex font-medium',
                  access.accountStatus.toLowerCase() === 'active'
                    ? 'text-[color:var(--color-success)]'
                    : 'text-[color:var(--color-warning)]',
                )}
              >
                {access.accountStatus}
              </span>
            </Field>
            <Field label="Último login">
              {lastLoginAt ? (
                <span className="font-mono text-[11px] text-[color:var(--color-text-muted)]">
                  {new Date(lastLoginAt).toLocaleString('es-ES', {
                    year: 'numeric',
                    month: '2-digit',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              ) : (
                <Unavailable />
              )}
            </Field>
            {profile?.bio && (
              <Field label="Biografía">
                <span className="italic text-[color:var(--color-text-muted)]">{profile.bio}</span>
              </Field>
            )}
          </dl>
        </div>
      </div>

      {!profile && (
        <div className="rounded-md border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-3 text-[12px] text-[color:var(--color-text-muted)]">
          Este usuario no tiene perfil extendido todavía. Se muestran los datos base de acceso.
        </div>
      )}

      {profile && profile.sports && profile.sports.length > 0 && (
        <div className="rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-3 py-3">
          <div className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
            Deportes
          </div>
          <div className="flex flex-col gap-2">
            {profile.sports.map((sport) => (
              <SportRow key={sport.sportProfileId} sport={sport} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function RolesTab({
  profileState,
  roleAssignmentsState,
  permissionsState,
  roleCatalogState,
  canManageRoles,
  currentRole,
  selectedRoleCode,
  availableRoles,
  roleMutationBusy,
  roleMutationError,
  isSelfTarget,
  onAssignRole,
  onRevokeRole,
  onSelectedRoleCodeChange,
}: {
  profileState: LoadState<UserProfileTabResponse>;
  roleAssignmentsState: LoadState<UserRoleAssignmentsTabResponse>;
  permissionsState: LoadState<EffectivePermissionRow[]>;
  roleCatalogState: LoadState<RoleCatalogTextRecord[]>;
  canManageRoles: boolean;
  currentRole: string | null;
  selectedRoleCode: string;
  availableRoles: RoleCatalogTextRecord[];
  roleMutationBusy: boolean;
  roleMutationError: string | null;
  isSelfTarget: boolean;
  onAssignRole: () => void;
  onRevokeRole: (roleCode: string) => void;
  onSelectedRoleCodeChange: (roleCode: string) => void;
}) {
  if (profileState.status === 'loading' || profileState.status === 'idle') {
    return <SectionLoader label="Cargando roles..." />;
  }

  if (profileState.status === 'error') {
    return <SectionError message={profileState.error ?? 'No se pudo cargar los roles.'} />;
  }

  if (!profileState.data) {
    return <EmptyState>Sin datos de roles</EmptyState>;
  }

  if (roleAssignmentsState.status === 'loading' || roleAssignmentsState.status === 'idle') {
    return <SectionLoader label="Cargando roles..." />;
  }

  if (roleAssignmentsState.status === 'error') {
    return <SectionError message={roleAssignmentsState.error ?? 'No se pudo cargar los roles.'} />;
  }

  if (!roleAssignmentsState.data) {
    return <EmptyState>Sin datos de roles</EmptyState>;
  }

  const roleAssignments = getActiveBackofficeAssignments(
    roleAssignmentsState.data.roleAssignments,
    roleCatalogState.data ?? [],
  );
  const permissions = permissionsState.data;
  if (!permissions) {
    return <EmptyState>Sin permisos efectivos</EmptyState>;
  }

  const roleLabelByCode = new Map(
    (roleCatalogState.data ?? []).map((role) => [role.code, role.displayName] as const),
  );
  const sortedAssignments = [...roleAssignments].sort((a, b) => {
    const diff = new Date(b.assignedAt).getTime() - new Date(a.assignedAt).getTime();
    if (diff !== 0) return diff;
    return a.roleCode.localeCompare(b.roleCode);
  });
  const activeAssignments = sortedAssignments.filter((assignment) => assignment.isActive);

  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col gap-3 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-3 py-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
              Asignación de roles
            </div>
            <div className="mt-1 text-[12px] text-[color:var(--color-text-muted)]">
              El selector de asignación se mantiene sobre el historial de altas y bajas.
            </div>
          </div>
          <span className="rounded-full bg-[color:color-mix(in_srgb,var(--color-primary)_10%,transparent)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[color:var(--color-olive)]">
            {activeAssignments.length} activos
          </span>
        </div>

        {canManageRoles ? (
          <div className="flex flex-col gap-2 rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-3">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
              Añadir rol
            </div>
            {roleCatalogState.status === 'loading' || roleCatalogState.status === 'idle' ? (
              <SectionLoader label="Cargando catálogo de roles..." />
            ) : roleCatalogState.status === 'error' ? (
              <SectionError
                message={roleCatalogState.error ?? 'No se pudo cargar el catálogo de roles.'}
              />
            ) : (
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <select
                  value={selectedRoleCode}
                  onChange={(event) => onSelectedRoleCodeChange(event.target.value)}
                  disabled={availableRoles.length === 0}
                  className="h-9 min-w-0 flex-1 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 font-mono text-[12px] text-[color:var(--color-text)] outline-none transition-colors focus:border-[color:var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {availableRoles.length === 0 ? (
                    <option value="">No hay roles disponibles</option>
                  ) : (
                    availableRoles.map((role) => (
                      <option key={role.code} value={role.code}>
                        {role.displayName} ({role.code})
                      </option>
                    ))
                  )}
                </select>
                <button
                  type="button"
                  onClick={onAssignRole}
                  disabled={!selectedRoleCode || roleMutationBusy || availableRoles.length === 0}
                  className="inline-flex h-9 items-center justify-center rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-primary)] px-3 text-[12px] font-semibold text-[color:var(--color-on-primary)] transition-colors hover:bg-[color:var(--color-primary-deep)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Asignar
                </button>
              </div>
            )}
            {selectedRoleCode && (
              <RolePreviewCard
                roleCode={selectedRoleCode}
                roleInfo={availableRoles.find((r) => r.code === selectedRoleCode)}
              />
            )}
            {roleMutationError && (
              <p className="text-[11.5px] text-[color:var(--color-danger)]">{roleMutationError}</p>
            )}
          </div>
        ) : (
          <div className="rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-3 py-3 text-[12px] text-[color:var(--color-text-muted)]">
            No tienes permisos para asignar o revocar roles.
          </div>
        )}

        <div className="overflow-x-auto rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)]">
          <table className="w-full min-w-[620px] text-[12px]">
            <thead className="bg-[color:var(--color-surface-muted)]">
              <tr>
                <Th>Rol</Th>
                <Th className="w-20">Estado</Th>
                <Th className="w-28">Asignado</Th>
                <Th className="w-28">Revocado</Th>
                <Th className="w-20" align="right">
                  Acción
                </Th>
              </tr>
            </thead>
            <tbody>
              {sortedAssignments.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-3 py-8 text-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]"
                  >
                    Sin asignaciones de roles registradas
                  </td>
                </tr>
              ) : (
                sortedAssignments.map((assignment) => {
                  const locked =
                    assignment.roleCode === 'super_admin' &&
                    (currentRole !== 'super_admin' || isSelfTarget);
                  const roleLabel = roleLabelByCode.get(assignment.roleCode) ?? assignment.roleCode;

                  return (
                    <tr
                      key={`${assignment.roleCode}-${assignment.assignedAt}`}
                      className="border-t border-[color:var(--color-border-soft)]"
                    >
                      <Td>
                        <div className="flex flex-col gap-0.5">
                          <span className="font-semibold text-[color:var(--color-text-strong)]">
                            {roleLabel}
                          </span>
                          <span className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[color:var(--color-text-faint)]">
                            {assignment.roleCode}
                          </span>
                        </div>
                      </Td>
                      <Td>
                        <span
                          className={cn(
                            'inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em]',
                            assignment.isActive
                              ? 'bg-[color:var(--color-primary)]/10 text-[color:var(--color-olive)]'
                              : 'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-faint)]',
                          )}
                        >
                          {assignment.isActive ? 'Activo' : 'Revocado'}
                        </span>
                      </Td>
                      <Td>
                        <span className="font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
                          {formatDateTime(assignment.assignedAt)}
                        </span>
                      </Td>
                      <Td>
                        <span className="font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
                          {formatDateTime(assignment.deactivatedAt)}
                        </span>
                      </Td>
                      <Td align="right">
                        {assignment.isActive ? (
                          locked ? (
                            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[color:var(--color-text-faint)]">
                              Bloqueado
                            </span>
                          ) : canManageRoles ? (
                            <button
                              type="button"
                              onClick={() => onRevokeRole(assignment.roleCode)}
                              disabled={roleMutationBusy}
                              className="inline-flex items-center gap-1 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1.5 text-[11px] font-semibold text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              Revocar
                            </button>
                          ) : (
                            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[color:var(--color-text-faint)]">
                              —
                            </span>
                          )
                        ) : (
                          <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[color:var(--color-text-faint)]">
                            —
                          </span>
                        )}
                      </Td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="flex flex-col gap-3 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-3 py-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
              Visión de permisos efectivos
            </div>
            <div className="mt-1 text-[12px] text-[color:var(--color-text-muted)]">
              Permisos derivados de los roles activos y los roles que los habilitan.
            </div>
          </div>
          <span className="rounded-full bg-[color:color-mix(in_srgb,var(--color-accent)_10%,transparent)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[color:var(--color-olive)]">
            {permissions.length}
          </span>
        </div>

        {permissionsState.status === 'loading' || permissionsState.status === 'idle' ? (
          <SectionLoader label="Cargando permisos efectivos..." />
        ) : permissionsState.status === 'error' ? (
          <SectionError
            message={permissionsState.error ?? 'No se pudo cargar la visión de permisos.'}
          />
        ) : permissions.length === 0 ? (
          <EmptyState>Sin permisos efectivos</EmptyState>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)]">
            <table className="w-full min-w-[720px] text-[12px]">
              <thead className="bg-[color:var(--color-surface-muted)]">
                <tr>
                  <Th className="w-36">Permiso</Th>
                  <Th className="w-24">Módulo</Th>
                  <Th>Qué puede hacer</Th>
                  <Th className="w-64">Mediante roles</Th>
                </tr>
              </thead>
              <tbody>
                {permissions.map((permission) => (
                  <tr
                    key={permission.permissionCode}
                    className="border-t border-[color:var(--color-border-soft)]"
                  >
                    <Td>
                      <code className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[color:var(--color-text-strong)]">
                        {permission.permissionCode}
                      </code>
                    </Td>
                    <Td>
                      <span className="rounded-full bg-[color:color-mix(in_srgb,var(--color-primary)_10%,transparent)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[color:var(--color-olive)]">
                        {permission.module}
                      </span>
                    </Td>
                    <Td>
                      <span className="text-[11.5px] text-[color:var(--color-text)]">
                        {permission.description}
                      </span>
                    </Td>
                    <Td>
                      <div className="flex flex-wrap gap-1.5">
                        {permission.sourceRoles.map((role) => (
                          <span
                            key={`${permission.permissionCode}-${role}`}
                            className="rounded-sm bg-[color:var(--color-surface-muted)] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[color:var(--color-text-muted)]"
                            title={role}
                          >
                            {role}
                          </span>
                        ))}
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function AuditTab({
  state,
  page,
  onPrev,
  onNext,
}: {
  state: LoadState<UserAuditLogPageResponse>;
  page: number;
  onPrev: () => void;
  onNext: () => void;
}) {
  if (state.status === 'loading' || state.status === 'idle') {
    return <SectionLoader label="Cargando audit log..." />;
  }

  if (state.status === 'error') {
    return <SectionError message={state.error ?? 'No se pudo cargar el audit log.'} />;
  }

  if (!state.data) {
    return <EmptyState>Sin entradas de audit log</EmptyState>;
  }

  const { items, hasMore, skip, take } = state.data;
  const hasPrev = page > 0;
  const from = items.length === 0 ? 0 : skip + 1;
  const to = skip + items.length;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-3 py-2">
        <span className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[color:var(--color-text-muted)]">
          Mostrando {from.toLocaleString('es-ES')}–{to.toLocaleString('es-ES')} de página {page + 1}
        </span>
        <div className="flex items-center gap-1">
          <PageButton onClick={onPrev} disabled={!hasPrev} label="Anterior" rotate />
          <span className="px-1 font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
            {page + 1}
          </span>
          <PageButton
            onClick={onNext}
            disabled={!hasMore || items.length < take}
            label="Siguiente"
          />
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]">
        <table className="w-full min-w-[620px] text-[12px]">
          <thead className="bg-[color:var(--color-surface-muted)]">
            <tr>
              <Th className="w-24">Fecha</Th>
              <Th className="w-20">Hora</Th>
              <Th className="w-28">Categoría</Th>
              <Th className="w-40">Evento</Th>
              <Th>Mensaje</Th>
              <Th className="w-36">IP</Th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-3 py-8 text-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]"
                >
                  Sin entradas en esta página
                </td>
              </tr>
            ) : (
              items.map((entry) => (
                <tr
                  key={entry.auditId}
                  className="border-t border-[color:var(--color-border-soft)] hover:bg-[color:var(--color-surface-muted)]"
                  data-component-id={`CMP-R025.C02-AuditRow-${entry.auditId}`}
                >
                  <Td>
                    <span className="font-mono text-[11px] tabular-nums text-[color:var(--color-text-muted)]">
                      {new Date(entry.createdAt).toLocaleDateString('es-ES', {
                        year: '2-digit',
                        month: '2-digit',
                        day: '2-digit',
                      })}
                    </span>
                  </Td>
                  <Td>
                    <span className="font-mono text-[11px] tabular-nums text-[color:var(--color-text-muted)]">
                      {new Date(entry.createdAt).toLocaleTimeString('es-ES', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </span>
                  </Td>
                  <Td>
                    <span className="rounded-sm bg-[color:var(--color-surface-muted)] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-[color:var(--color-text-muted)]">
                      {entry.category}
                    </span>
                  </Td>
                  <Td>
                    <code className="font-mono text-[11px] text-[color:var(--color-text)]">
                      {entry.eventType}
                    </code>
                  </Td>
                  <Td>
                    <span className="text-[11.5px] text-[color:var(--color-text)]">
                      {entry.message}
                    </span>
                  </Td>
                  <Td>
                    <span className="font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
                      {formatIp(entry.ipAddress)}
                    </span>
                  </Td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function PushTab({
  state,
  permissionState,
  devicesState,
  userId,
}: {
  state: LoadState<PushSubscriptionView[]>;
  permissionState: LoadState<PushPermissionResponseView[]>;
  devicesState: LoadState<UserDeviceView[]>;
  userId: string;
}) {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [url, setUrl] = useState('');
  const [image, setImage] = useState('');
  const [tag, setTag] = useState('');
  const [vibrationPreset, setVibrationPreset] = useState<
    'standard' | 'urgent' | 'gentle' | 'celebration' | 'none'
  >('standard');
  const [isSilent, setIsSilent] = useState(false);
  const [requireInteraction, setRequireInteraction] = useState(false);
  const [renotify, setRenotify] = useState(false);
  const [badgeCount, setBadgeCount] = useState<string>('');
  const [action1Title, setAction1Title] = useState('');
  const [action1Url, setAction1Url] = useState('');
  const [action2Title, setAction2Title] = useState('');
  const [action2Url, setAction2Url] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (state.status === 'loading' || state.status === 'idle' || devicesState.status === 'loading') {
    return <SectionLoader label="Cargando suscripciones push y dispositivos..." />;
  }

  if (state.status === 'error') {
    return <SectionError message={state.error ?? 'No se pudo cargar la pestaña Push.'} />;
  }

  const subscriptions = state.data ?? [];
  const devices = devicesState.data ?? [];

  const QUICK_EMOJIS = ['🚨', '🏆', '🚴‍♂️', '🏃‍♀️', '🏊‍♂️', '⚡', '💬', '🔔', '📅', '🎯', '🔥'];

  const VIBRATION_MAP: Record<string, number[] | undefined> = {
    standard: [100, 50, 100],
    urgent: [300, 100, 300, 100, 600],
    gentle: [80, 40, 80],
    celebration: [100, 50, 100, 50, 200],
    none: undefined,
  };

  function applyPreset(type: 'urgent' | 'workout' | 'achievement' | 'coach' | 'siku' | 'silent') {
    switch (type) {
      case 'urgent':
        setTitle('🚨 Aviso Urgente de Entrenamiento');
        setMessage('Se ha modificado la planificación de hoy. Por favor revisa los cambios.');
        setUrl('/training/calendar');
        setVibrationPreset('urgent');
        setRequireInteraction(true);
        setRenotify(true);
        setTag('urgent-alert');
        setIsSilent(false);
        break;
      case 'workout':
        setTitle('🚴‍♂️ Nueva Sesión Asignada');
        setMessage('Tu entrenador ha planificado una nueva sesión en tu calendario.');
        setUrl('/training/calendar');
        setVibrationPreset('standard');
        setTag('workout-schedule');
        setIsSilent(false);
        break;
      case 'achievement':
        setTitle('🏆 ¡Nuevo Récord Personal!');
        setMessage('¡Enhorabuena! Has superado tu mejor marca en el último test.');
        setUrl('/performance');
        setVibrationPreset('celebration');
        setTag('achievement');
        setIsSilent(false);
        break;
      case 'coach':
        setTitle('💬 Mensaje de tu Entrenador');
        setMessage('Tienes un nuevo comentario pendiente de lectura.');
        setUrl('/messages');
        setVibrationPreset('gentle');
        setTag('coach-message');
        setIsSilent(false);
        break;
      case 'siku':
        setTitle('⚡ Siku: Zonas de Entrenamiento Actualizadas');
        setMessage(
          'Hemos recalculado tus zonas de potencia y ritmo basadas en tu última actividad.',
        );
        setUrl('/settings/profile');
        setVibrationPreset('standard');
        setTag('siku-insight');
        setIsSilent(false);
        break;
      case 'silent':
        setTitle('🔄 Sincronización Completada');
        setMessage('Tus actividades recientes se han actualizado correctamente.');
        setUrl('/');
        setVibrationPreset('none');
        setIsSilent(true);
        setTag('sync-silent');
        break;
    }
  }

  function addEmoji(emoji: string) {
    setTitle((prev) => `${emoji} ${prev.replace(/^[^\w\s]+/, '').trim()}`);
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;

    setSending(true);
    setError(null);
    setSuccess(null);

    const actions = [];
    const actionUrls: Record<string, string> = {};

    if (action1Title.trim()) {
      actions.push({ action: 'action_1', title: action1Title.trim() });
      if (action1Url.trim()) {
        actionUrls.action_1 = action1Url.trim();
      }
    }

    if (action2Title.trim()) {
      actions.push({ action: 'action_2', title: action2Title.trim() });
      if (action2Url.trim()) {
        actionUrls.action_2 = action2Url.trim();
      }
    }

    const command = {
      title: title.trim(),
      message: message.trim(),
      url: url.trim() || undefined,
      image: image.trim() || undefined,
      tag: tag.trim() || undefined,
      vibrate: isSilent ? undefined : VIBRATION_MAP[vibrationPreset],
      silent: isSilent || undefined,
      requireInteraction: requireInteraction || undefined,
      renotify: renotify || undefined,
      badgeCount: badgeCount ? Number.parseInt(badgeCount, 10) : undefined,
      actions: actions.length > 0 ? actions : undefined,
      actionUrls: Object.keys(actionUrls).length > 0 ? actionUrls : undefined,
    };

    try {
      await sendAdminUserPushNotification(userId, command);
      toast.success('Notificación push enviada con éxito a los dispositivos del usuario.');
    } catch (err) {
      logError('admin-user-send-push', err);
      toast.error(err instanceof Error ? err.message : 'No se pudo enviar la notificación.');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Sección 1: Dispositivos e Instalaciones PWA */}
      <section className="flex flex-col gap-3 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-3 py-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
              Dispositivos e Instalaciones PWA
            </div>
            <div className="mt-1 text-[12px] text-[color:var(--color-text-muted)]">
              Hardware, navegadores e historial de instalación capturados por telemetría.
            </div>
          </div>
          <span className="rounded-full bg-[color:color-mix(in_srgb,var(--color-primary)_10%,transparent)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[color:var(--color-olive)]">
            {devices.length} {devices.length === 1 ? 'dispositivo' : 'dispositivos'}
          </span>
        </div>

        {devices.length === 0 ? (
          <EmptyState>Sin dispositivos registrados aún</EmptyState>
        ) : (
          <div className="grid grid-cols-1 gap-2.5">
            {devices.map((device) => {
              const wasInstalledBeforeRegistration =
                device.installedAt && device.linkedAt
                  ? new Date(device.installedAt).getTime() < new Date(device.linkedAt).getTime()
                  : false;

              return (
                <div
                  key={device.id}
                  className="flex flex-col gap-2 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-3 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">
                        {device.platform === 'iOS' || device.deviceType === 'mobile'
                          ? '📱'
                          : device.deviceType === 'tablet'
                            ? '📟'
                            : '💻'}
                      </span>
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-[13px] text-[color:var(--color-text-strong)]">
                            {device.platform} · {device.browser}
                          </span>
                          {device.isStandalone ? (
                            <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                              ⚡ PWA Standalone (Instalada)
                            </span>
                          ) : (
                            <span className="rounded-full bg-slate-500/10 px-2 py-0.5 text-[10px] font-medium text-[color:var(--color-text-muted)]">
                              🌐 Navegador Web
                            </span>
                          )}
                        </div>
                        <span className="font-mono text-[10.5px] text-[color:var(--color-text-faint)]">
                          ID: {device.deviceId}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {device.pushEndpoint && (
                        <button
                          type="button"
                          onClick={() => {
                            const command = {
                              title: 'Test Notificación',
                              message: 'Test específico al dispositivo.',
                              targetEndpoint: device.pushEndpoint!,
                            };
                            toast.promise(sendAdminUserPushNotification(userId, command), {
                              loading: 'Enviando push...',
                              success: 'Push enviado',
                              error: (err) => err instanceof Error ? err.message : 'Error al enviar',
                            });
                          }}
                          className="rounded bg-blue-500/10 px-2 py-0.5 text-[10px] font-semibold text-blue-600 hover:bg-blue-500/20 dark:text-blue-400 transition-colors"
                        >
                          🧪 Test
                        </button>
                      )}
                      {device.pushEndpoint && (
                        <span className="rounded bg-purple-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-purple-600 dark:text-purple-400">
                          🔔 Push Activo
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-[color:var(--color-border-soft)] text-[11.5px] text-[color:var(--color-text-muted)]">
                    <div>
                      <span className="text-[color:var(--color-text-faint)] block text-[10px]">
                        Instalación PWA:
                      </span>
                      <span className="font-medium text-[color:var(--color-text)]">
                        {device.installedAt
                          ? new Date(device.installedAt).toLocaleString('es-ES')
                          : 'No instalada'}
                      </span>
                      {device.installedAt && (
                        <span className="block text-[10px] text-[color:var(--color-text-faint)]">
                          {wasInstalledBeforeRegistration
                            ? '⚡ Instalada ANTES de registrarse'
                            : `Vía ${device.installationSource || 'App'}`}
                        </span>
                      )}
                    </div>

                    <div>
                      <span className="text-[color:var(--color-text-faint)] block text-[10px]">
                        Primer acceso:
                      </span>
                      <span className="font-medium text-[color:var(--color-text)]">
                        {new Date(device.firstSeenAt).toLocaleString('es-ES')}
                      </span>
                    </div>

                    <div>
                      <span className="text-[color:var(--color-text-faint)] block text-[10px]">
                        Última actividad:
                      </span>
                      <span className="font-medium text-[color:var(--color-text)]">
                        {new Date(device.lastSeenAt).toLocaleString('es-ES')}
                      </span>
                    </div>

                    <div>
                      <span className="text-[color:var(--color-text-faint)] block text-[10px]">
                        Pantalla y Región:
                      </span>
                      <span className="font-medium text-[color:var(--color-text)]">
                        {device.screenResolution || '—'} · {device.language || 'es'}
                      </span>
                      <span className="block text-[10px] text-[color:var(--color-text-faint)] truncate">
                        {device.timeZone || '—'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Sección 2: Suscripciones Push */}
      <section className="flex flex-col gap-3 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-3 py-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
              Suscripciones Push del Usuario
            </div>
            <div className="mt-1 text-[12px] text-[color:var(--color-text-muted)]">
              Dispositivos activos vinculados para recibir notificaciones web push.
            </div>
          </div>
          <span className="rounded-full bg-[color:color-mix(in_srgb,var(--color-accent)_10%,transparent)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[color:var(--color-olive)]">
            {subscriptions.length} {subscriptions.length === 1 ? 'dispositivo' : 'dispositivos'}
          </span>
        </div>

        {subscriptions.length === 0 ? (
          <EmptyState>Sin suscripciones push activas</EmptyState>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)]">
            <table className="w-full text-[12px]">
              <thead className="bg-[color:var(--color-surface-muted)]">
                <tr>
                  <Th>Endpoint / Navegador</Th>
                  <Th className="w-40">Registrado el</Th>
                </tr>
              </thead>
              <tbody>
                {subscriptions.map((sub, i) => (
                  <tr key={i} className="border-t border-[color:var(--color-border-soft)]">
                    <Td>
                      <span className="break-all font-mono text-[10px] text-[color:var(--color-text)]">
                        {sub.endpoint}
                      </span>
                    </Td>
                    <Td>
                      <span className="font-mono text-[11px] text-[color:var(--color-text-muted)]">
                        {new Date(sub.createdAt).toLocaleString('es-ES')}
                      </span>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-3 py-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
              Respuestas a Prompts Push (PWA)
            </div>
            <div className="mt-1 text-[12px] text-[color:var(--color-text-muted)]">
              Registro de usuarios que han aceptado o denegado el prompt nativo.
            </div>
          </div>
          <span className="rounded-full bg-[color:color-mix(in_srgb,var(--color-accent)_10%,transparent)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[color:var(--color-olive)]">
            {permissionState.data?.length ?? 0}{' '}
            {(permissionState.data?.length ?? 0) === 1 ? 'respuesta' : 'respuestas'}
          </span>
        </div>

        {permissionState.status === 'loading' ? (
          <SectionLoader label="Cargando respuestas..." />
        ) : permissionState.status === 'error' ? (
          <SectionError message={permissionState.error ?? 'Error cargando respuestas'} />
        ) : (permissionState.data?.length ?? 0) === 0 ? (
          <EmptyState>Sin respuestas registradas</EmptyState>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)]">
            <table className="w-full text-[12px]">
              <thead className="bg-[color:var(--color-surface-muted)]">
                <tr>
                  <Th className="w-24">Permiso</Th>
                  <Th>Dispositivo / User-Agent</Th>
                  <Th className="w-40">Respondido el</Th>
                </tr>
              </thead>
              <tbody>
                {permissionState.data!.map((resp) => (
                  <tr key={resp.id} className="border-t border-[color:var(--color-border-soft)]">
                    <Td>
                      <span
                        className={cn(
                          'inline-flex rounded-sm px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider',
                          resp.permission === 'granted'
                            ? 'bg-green-500/10 text-green-700'
                            : resp.permission === 'denied'
                              ? 'bg-red-500/10 text-red-700'
                              : 'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)]',
                        )}
                      >
                        {resp.permission}
                      </span>
                    </Td>
                    <Td>
                      <div className="font-mono text-[10px] text-[color:var(--color-text)]">
                        {resp.deviceId}
                      </div>
                      {resp.userAgent && (
                        <>
                          <div className="mt-0.5 text-[11px] font-medium text-[color:var(--color-text)]">
                            {parseDeviceAndBrowser(resp.userAgent)}
                          </div>
                          <div
                            className="mt-0.5 text-[10px] text-[color:var(--color-text-muted)] truncate max-w-[300px]"
                            title={resp.userAgent}
                          >
                            {resp.userAgent}
                          </div>
                        </>
                      )}
                    </Td>
                    <Td>
                      <span className="font-mono text-[11px] text-[color:var(--color-text-muted)]">
                        {new Date(resp.respondedAt).toLocaleString('es-ES')}
                      </span>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="flex flex-col gap-4 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-4 mt-4">
        <div className="flex items-center justify-between">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
            Compositor de Notificación Push
          </div>
          <span className="text-[11px] text-[color:var(--color-text-muted)]">
            Enriquecida con vibración, acciones e imágenes
          </span>
        </div>

        {/* Plantillas / Presets rápidos */}
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-medium text-[color:var(--color-text-muted)]">
            Plantillas Rápidas:
          </span>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => applyPreset('urgent')}
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 text-[11px] font-medium text-[color:var(--color-text)] transition-colors hover:border-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
            >
              🚨 Alerta Urgente
            </button>
            <button
              type="button"
              onClick={() => applyPreset('workout')}
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 text-[11px] font-medium text-[color:var(--color-text)] transition-colors hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/30"
            >
              🚴‍♂️ Nueva Sesión
            </button>
            <button
              type="button"
              onClick={() => applyPreset('achievement')}
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 text-[11px] font-medium text-[color:var(--color-text)] transition-colors hover:border-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/30"
            >
              🏆 Logro / Récord
            </button>
            <button
              type="button"
              onClick={() => applyPreset('coach')}
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 text-[11px] font-medium text-[color:var(--color-text)] transition-colors hover:border-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
            >
              💬 Entrenador
            </button>
            <button
              type="button"
              onClick={() => applyPreset('siku')}
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 text-[11px] font-medium text-[color:var(--color-text)] transition-colors hover:border-purple-500 hover:bg-purple-50 dark:hover:bg-purple-950/30"
            >
              ⚡ Siku Insight
            </button>
            <button
              type="button"
              onClick={() => applyPreset('silent')}
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 text-[11px] font-medium text-[color:var(--color-text)] transition-colors hover:border-slate-500 hover:bg-slate-50 dark:hover:bg-slate-900"
            >
              🔄 Silenciosa
            </button>
          </div>
        </div>

        {/* Previsualización en Vivo Permanente */}
        <div className="flex flex-col gap-2 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-3.5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              Previsualización en Dispositivo (En tiempo real)
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              {isSilent ? (
                <span className="rounded bg-slate-500/10 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-400">
                  🔕 Silenciosa
                </span>
              ) : (
                <span className="rounded bg-[color:var(--color-accent)]/10 px-1.5 py-0.5 text-[10px] font-medium text-[color:var(--color-olive)]">
                  {vibrationPreset === 'urgent' && '🚨 Vibración: Urgente'}
                  {vibrationPreset === 'standard' && '🔔 Vibración: Estándar'}
                  {vibrationPreset === 'gentle' && '💬 Vibración: Suave'}
                  {vibrationPreset === 'celebration' && '🏆 Vibración: Festiva'}
                  {vibrationPreset === 'none' && '🔕 Sin Vibración'}
                </span>
              )}
              {requireInteraction && (
                <span className="rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-400">
                  📌 Fijada
                </span>
              )}
              {tag && (
                <span className="rounded bg-purple-500/10 px-1.5 py-0.5 text-[10px] font-mono text-purple-600 dark:text-purple-400">
                  #{tag}
                </span>
              )}
            </div>
          </div>

          {/* Tarjeta de Notificación Móvil */}
          <div className="rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/50 p-3 flex flex-col gap-2.5 transition-all">
            <div className="flex items-start gap-3">
              <div className="relative h-9 w-9 rounded-xl bg-gradient-to-br from-black to-zinc-800 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-sm border border-white/10">
                TV
                {badgeCount && Number.parseInt(badgeCount, 10) > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white shadow">
                    {badgeCount}
                  </span>
                )}
              </div>
              <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      'text-[13px] font-semibold truncate',
                      title
                        ? 'text-[color:var(--color-text-strong)]'
                        : 'text-[color:var(--color-text-faint)] italic',
                    )}
                  >
                    {title || 'Título de la notificación...'}
                  </span>
                  <span className="text-[10.5px] text-[color:var(--color-text-muted)] font-mono shrink-0">
                    Ahora
                  </span>
                </div>
                <p
                  className={cn(
                    'text-[12px] leading-snug line-clamp-2',
                    message
                      ? 'text-[color:var(--color-text)]'
                      : 'text-[color:var(--color-text-faint)] italic',
                  )}
                >
                  {message ||
                    'El texto del mensaje aparecerá aquí en la pantalla de bloqueo del móvil...'}
                </p>
                {url && (
                  <span className="text-[10px] font-mono text-[color:var(--color-olive)] truncate mt-0.5">
                    Destino: {url}
                  </span>
                )}
              </div>
            </div>

            {image && (
              <div className="rounded-lg overflow-hidden border border-[color:var(--color-border-soft)] max-h-36 bg-black/5 flex items-center justify-center">
                <img
                  src={image}
                  alt="Banner Preview"
                  className="w-full h-full object-cover max-h-36"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
              </div>
            )}

            {(action1Title || action2Title) && (
              <div className="flex items-center gap-2 pt-2 border-t border-[color:var(--color-border-soft)]">
                {action1Title && (
                  <div className="flex-1 text-center px-3 py-1.5 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[11.5px] font-medium text-[color:var(--color-text-strong)] shadow-xs">
                    {action1Title}
                  </div>
                )}
                {action2Title && (
                  <div className="flex-1 text-center px-3 py-1.5 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[11.5px] font-medium text-[color:var(--color-text-strong)] shadow-xs">
                    {action2Title}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <form onSubmit={handleSend} className="flex flex-col gap-3">
          {/* Selector de Emoticono rápido */}
          <div className="flex items-center gap-1">
            <span className="text-[11px] text-[color:var(--color-text-muted)] mr-1">
              Añadir emoji:
            </span>
            {QUICK_EMOJIS.map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => addEmoji(e)}
                className="flex h-6 w-6 items-center justify-center rounded hover:bg-[color:var(--color-surface)] text-[13px] transition-transform active:scale-125"
                title={`Insertar ${e}`}
              >
                {e}
              </button>
            ))}
          </div>

          {/* Título */}
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-semibold text-[color:var(--color-text-strong)]">
              Título de la Notificación *
            </label>
            <input
              type="text"
              placeholder="Ej. 🚨 ¡Sesión modificada por tu entrenador!"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[13px] text-[color:var(--color-text)] focus:border-[color:var(--color-primary)] focus:outline-none"
            />
          </div>

          {/* Mensaje */}
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-semibold text-[color:var(--color-text-strong)]">
              Cuerpo del Mensaje *
            </label>
            <textarea
              placeholder="Escribe el texto detallado de la alerta..."
              required
              rows={2}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full resize-none rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[13px] text-[color:var(--color-text)] focus:border-[color:var(--color-primary)] focus:outline-none"
            />
          </div>

          {/* URL Destino */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-semibold text-[color:var(--color-text-strong)]">
                URL al Pulsar (Ruta App)
              </label>
              <input
                type="text"
                placeholder="Ej. /training/calendar o /messages"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-[12.5px] text-[color:var(--color-text)] focus:border-[color:var(--color-primary)] focus:outline-none"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-semibold text-[color:var(--color-text-strong)]">
                Patrón de Vibración
              </label>
              <select
                value={vibrationPreset}
                disabled={isSilent}
                onChange={(e) =>
                  setVibrationPreset(
                    e.target.value as 'standard' | 'urgent' | 'gentle' | 'celebration' | 'none',
                  )
                }
                className="w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-[12.5px] text-[color:var(--color-text)] focus:border-[color:var(--color-primary)] focus:outline-none disabled:opacity-50"
              >
                <option value="standard">🔔 Estándar (100ms - 50ms - 100ms)</option>
                <option value="urgent">🚨 Urgente / Alarma (300ms - 100ms - 600ms)</option>
                <option value="gentle">💬 Suave / Doble toque (80ms - 40ms - 80ms)</option>
                <option value="celebration">🏆 Festivo / Récord (100ms - 50ms - 200ms)</option>
                <option value="none">🔕 Sin Vibración</option>
              </select>
            </div>
          </div>

          {/* Toggle de Opciones Avanzadas */}
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="flex items-center gap-1.5 text-[11px] font-semibold text-[color:var(--color-olive)] hover:underline self-start mt-1"
          >
            <Icon name="chevron" size={12} className={cn(showAdvanced && 'rotate-90')} />
            {showAdvanced
              ? 'Ocultar Opciones Avanzadas'
              : 'Mostrar Opciones Avanzadas (Imágenes, Botones, Tags)'}
          </button>

          {showAdvanced && (
            <div className="flex flex-col gap-3 rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)]/60 p-3 mt-1">
              {/* Imagen Banner */}
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-semibold text-[color:var(--color-text-strong)]">
                  Imagen / Banner Grande (URL)
                </label>
                <input
                  type="url"
                  placeholder="https://.../banner-workout.jpg"
                  value={image}
                  onChange={(e) => setImage(e.target.value)}
                  className="w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-[12.5px] text-[color:var(--color-text)] focus:border-[color:var(--color-primary)] focus:outline-none"
                />
              </div>

              {/* Tag y Badge */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-semibold text-[color:var(--color-text-strong)]">
                    Etiqueta de Agrupación (Tag)
                  </label>
                  <input
                    type="text"
                    placeholder="Ej. workout-alert-123"
                    value={tag}
                    onChange={(e) => setTag(e.target.value)}
                    className="w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-[12.5px] text-[color:var(--color-text)]"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-semibold text-[color:var(--color-text-strong)]">
                    Globo Contador en Icono (Badge count)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="99"
                    placeholder="Ej. 1"
                    value={badgeCount}
                    onChange={(e) => setBadgeCount(e.target.value)}
                    className="w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-[12.5px] text-[color:var(--color-text)]"
                  />
                </div>
              </div>

              {/* Botones de Acción Interactiva */}
              <div className="flex flex-col gap-2 pt-1 border-t border-[color:var(--color-border-soft)]">
                <span className="text-[11px] font-semibold text-[color:var(--color-text-strong)]">
                  Botones de Acción Interactiva en la Notificación:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1">
                    <input
                      type="text"
                      placeholder="Botón 1: Texto (ej. Ver Sesión)"
                      value={action1Title}
                      onChange={(e) => setAction1Title(e.target.value)}
                      className="rounded border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 text-[12px]"
                    />
                    <input
                      type="text"
                      placeholder="Botón 1: URL (ej. /training/calendar)"
                      value={action1Url}
                      onChange={(e) => setAction1Url(e.target.value)}
                      className="rounded border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 text-[11.5px]"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <input
                      type="text"
                      placeholder="Botón 2: Texto (ej. Confirmar)"
                      value={action2Title}
                      onChange={(e) => setAction2Title(e.target.value)}
                      className="rounded border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 text-[12px]"
                    />
                    <input
                      type="text"
                      placeholder="Botón 2: URL (ej. /training/confirm)"
                      value={action2Url}
                      onChange={(e) => setAction2Url(e.target.value)}
                      className="rounded border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 text-[11.5px]"
                    />
                  </div>
                </div>
              </div>

              {/* Toggles de Comportamiento */}
              <div className="flex flex-wrap items-center gap-4 pt-1 border-t border-[color:var(--color-border-soft)] text-[12px]">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isSilent}
                    onChange={(e) => setIsSilent(e.target.checked)}
                    className="rounded"
                  />
                  <span>🔕 Notificación Silenciosa</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={requireInteraction}
                    onChange={(e) => setRequireInteraction(e.target.checked)}
                    className="rounded"
                  />
                  <span>📌 Fijada en Pantalla</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={renotify}
                    onChange={(e) => setRenotify(e.target.checked)}
                    className="rounded"
                  />
                  <span>🔁 Re-notificar al reemplazar</span>
                </label>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={sending || !title.trim() || !message.trim()}
            className="self-end mt-2 flex items-center gap-2 rounded-md bg-[color:var(--color-primary)] px-5 py-2 text-[12.5px] font-semibold text-[color:var(--color-on-primary)] transition-opacity hover:opacity-90 disabled:opacity-50 shadow-sm"
          >
            {sending ? 'Enviando Notificación...' : 'Enviar Notificación Push 🚀'}
          </button>
        </form>
      </section>
    </div>
  );
}

function UnavailableTab({
  state,
}: {
  state: LoadState<UserDetailUnavailableTabResponse>;
}) {
  if (state.status === 'loading' || state.status === 'idle') {
    return <SectionLoader label="Cargando pestaña..." />;
  }

  if (state.status === 'error') {
    return <SectionError message={state.error ?? 'No se pudo cargar la pestaña.'} />;
  }

  if (!state.data) {
    return <EmptyState>Sin datos</EmptyState>;
  }

  return (
    <div className="rounded-md border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-4 text-center">
      <p className="text-[12.5px] text-[color:var(--color-text-muted)]">
        Notas: {state.data.message}
      </p>
    </div>
  );
}

function SectionLoader({ label }: { label?: string }) {
  return (
    <div className="py-4" role="status">
      <AutoSkeleton variant="text" lines={3} className="w-full" />
    </div>
  );
}

function SectionError({ message }: { message: string }) {
  return (
    <div className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-[12.5px] text-[color:var(--color-text)]">
      {message}
    </div>
  );
}

function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-32 items-center justify-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
      {children}
    </div>
  );
}

function SportRow({
  sport,
}: {
  sport: {
    sportProfileId: string;
    sportCode: string;
    isPrimary: boolean;
    level: string | null;
    weeklySessionsTarget: number | null;
    preferredSessionDurationMin: number | null;
    primaryGoal: string | null;
    experienceYears: number | null;
  };
}) {
  return (
    <div className="rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-3 py-2">
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold text-[color:var(--color-text-strong)]">
          {sport.sportCode}
        </span>
        {sport.isPrimary && (
          <span className="rounded-sm bg-[color:var(--color-primary)]/10 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[color:var(--color-olive)]">
            Principal
          </span>
        )}
      </div>
      <div className="mt-1 grid grid-cols-2 gap-x-4 gap-y-1 text-[11.5px] text-[color:var(--color-text-muted)]">
        <span>Nivel: {sport.level ?? '—'}</span>
        <span>Sesiones/semana: {sport.weeklySessionsTarget ?? '—'}</span>
        <span>Duracion: {sport.preferredSessionDurationMin ?? '—'} min</span>
        <span>Experiencia: {sport.experienceYears ?? '—'} anos</span>
        <span className="col-span-2">Objetivo: {sport.primaryGoal ?? '—'}</span>
      </div>
    </div>
  );
}

function getHeaderName(
  profile: UserProfileTabResponse | null,
  summaryUser: AdminUserListItem | null,
): string {
  if (profile?.profile) {
    return (
      buildFullName(profile.profile.firstName, profile.profile.lastName) ?? profile.access.username
    );
  }
  return summaryUser?.name ?? '—';
}

function formatDateTime(value: string | null): string {
  if (!value) {
    return '—';
  }

  return new Date(value).toLocaleString('es-ES', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatAssignmentPeriod(assignment: UserRoleAssignment): string {
  const assignedAt = formatDateTime(assignment.assignedAt);

  if (!assignment.deactivatedAt) {
    return `Asignado ${assignedAt}`;
  }

  const deactivatedAt = formatDateTime(assignment.deactivatedAt);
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

function Th({
  children,
  className,
  align = 'left',
}: {
  children: ReactNode;
  className?: string;
  align?: 'left' | 'center' | 'right';
}) {
  return (
    <th
      style={{ textAlign: align }}
      className={cn(
        'px-3 py-2 text-left font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]',
        className,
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
  align?: 'left' | 'center' | 'right';
}) {
  return (
    <td
      style={{ textAlign: align }}
      className={cn('px-3 py-2 align-top text-[color:var(--color-text)]', className)}
    >
      {children}
    </td>
  );
}

function TagList({ values }: { values: string[] }) {
  return (
    <div className="flex flex-wrap gap-1">
      {values.map((value) => (
        <span
          key={value}
          className="rounded-sm bg-[color:var(--color-surface-muted)] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em]"
        >
          {value}
        </span>
      ))}
    </div>
  );
}

function Unavailable() {
  return <span className="text-[color:var(--color-text-faint)]">—</span>;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
        {label}
      </dt>
      <dd className="text-[color:var(--color-text)]">{children}</dd>
    </>
  );
}

function RolePreviewCard({
  roleCode,
  roleInfo,
}: {
  roleCode: string;
  roleInfo?: RoleCatalogTextRecord;
}) {
  const [permissions, setPermissions] = useState<RolePermissionAssignment[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!roleCode) {
      setPermissions([]);
      return;
    }

    let cancelled = false;
    setLoading(true);
    fetchRolePermissionAssignments(roleCode)
      .then((data) => {
        if (!cancelled) {
          setPermissions(data.filter((p) => p.isActive));
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPermissions([]);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [roleCode]);

  const ROLE_DESCRIPTIONS: Record<string, string> = {
    super_admin:
      'Acceso total y sin restricciones a todas las funciones de la plataforma, logs de auditoría, operaciones sensibles y gestión super-administrativa.',
    platform_admin:
      'Administración del backoffice: administración de usuarios, feature flags, moderación de contenidos y diccionarios deportivos (requiere 2FA).',
    compliance_officer:
      'Gestión de cumplimiento RGPD/LOPDGDD, consulta de audit_log, resolución de solicitudes DSR (exportación/borrado) y registro de incidentes de seguridad.',
    support_agent:
      'Atención operativa de tickets de soporte técnico, notas internas y visualización de perfiles básicos de usuario.',
    support_supervisor:
      'Gestión del equipo de soporte, métricas de SLA, escalado y reasignación de tickets.',
    dpo: 'Supervisión del Delegado de Protección de Datos (DPO) y auditoría de privacidad.',
    media_ops: 'Gestión de recursos multimedia, imágenes de catálogo y assets de plataforma.',
    partner_ops: 'Operaciones con partners institucionales, distribuidores y acuerdos comerciales.',
    sales_internal: 'Gestión de ventas internas, licencias y cuentas corporativas.',
  };

  const description =
    ROLE_DESCRIPTIONS[roleCode] ?? 'Rol interno de administración del backoffice.';

  return (
    <div className="mt-2.5 flex flex-col gap-2 rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-3 text-[12px] transition-all">
      <div className="flex items-center justify-between gap-2 border-b border-[color:var(--color-border-soft)] pb-2">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-[color:var(--color-text-strong)]">
            {roleInfo?.displayName ?? roleCode}
          </span>
          <code className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[color:var(--color-text-faint)]">
            {roleCode}
          </code>
        </div>
        <div className="flex items-center gap-1">
          {roleInfo?.isBackofficeRole && (
            <span className="rounded bg-[color:var(--color-primary)]/10 px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.08em] text-[color:var(--color-olive)]">
              Backoffice
            </span>
          )}
          {roleInfo?.requiresVerification && (
            <span className="rounded bg-amber-500/10 px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.08em] text-amber-600">
              KYC Requerido
            </span>
          )}
        </div>
      </div>

      <p className="text-[11.5px] leading-relaxed text-[color:var(--color-text-muted)]">
        {description}
      </p>

      <div className="mt-1">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
            Permisos habilitados previa asignación ({permissions.length})
          </span>
        </div>

        {loading ? (
          <div className="font-mono text-[10.5px] text-[color:var(--color-text-muted)] animate-pulse">
            Cargando alcance de permisos...
          </div>
        ) : permissions.length > 0 ? (
          <div className="flex max-h-36 flex-wrap gap-1 overflow-y-auto pr-1">
            {permissions.map((p) => (
              <span
                key={p.permissionCode}
                className="inline-flex items-center gap-1 rounded border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-2 py-1 font-mono text-[10px] text-[color:var(--color-text)]"
                title={`${p.module}: ${p.description}`}
              >
                <span className="font-bold text-[color:var(--color-olive)]">•</span>
                <span className="font-semibold">{p.permissionCode}</span>
                <span className="text-[color:var(--color-text-faint)]">({p.module})</span>
              </span>
            ))}
          </div>
        ) : (
          <div className="font-mono text-[10.5px] text-[color:var(--color-text-faint)]">
            Sin permisos individuales específicos codificados.
          </div>
        )}
      </div>
    </div>
  );
}

function SubscriptionsTab({
  state,
  canManageBilling,
  onGrantSubscription,
}: {
  state: LoadState<UserSubscriptionsTabResponse>;
  canManageBilling: boolean;
  onGrantSubscription: () => void;
}) {
  if (state.status === 'loading' || state.status === 'idle') {
    return <SectionLoader label="Cargando suscripciones..." />;
  }

  if (state.status === 'error') {
    return <SectionError message={state.error ?? 'No se pudieron cargar las suscripciones.'} />;
  }

  const subscriptions = state.data?.subscriptions ?? [];

  if (subscriptions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-12">
        <EmptyState>No hay suscripciones para este usuario.</EmptyState>
        {canManageBilling && (
          <button
            type="button"
            onClick={onGrantSubscription}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 text-[11px] font-semibold text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-olive)]"
          >
            <Icon name="plus" size={12} strokeWidth={2.5} />
            Añadir suscripción manualmente
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {canManageBilling && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onGrantSubscription}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 text-[11px] font-semibold text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-olive)]"
          >
            <Icon name="plus" size={12} strokeWidth={2.5} />
            Añadir suscripción manualmente
          </button>
        </div>
      )}
      <div className="overflow-hidden rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-xs)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]">
                <th className="px-4 py-2.5 font-semibold text-[color:var(--color-text-strong)]">
                  Plan
                </th>
                <th className="px-4 py-2.5 font-semibold text-[color:var(--color-text-strong)]">
                  Estado
                </th>
                <th className="px-4 py-2.5 font-semibold text-[color:var(--color-text-strong)]">
                  MRR
                </th>
                <th className="px-4 py-2.5 font-semibold text-[color:var(--color-text-strong)]">
                  Inicio
                </th>
                <th className="px-4 py-2.5 font-semibold text-[color:var(--color-text-strong)]">
                  Renovación / Fin
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[color:var(--color-border-soft)]">
              {subscriptions.map((sub) => {
                const isCancelled = sub.status === 'cancelled';
                const isPastDue = sub.status === 'past_due';
                const statusColor = isCancelled
                  ? 'bg-[color:var(--color-danger)]/10 text-[color:var(--color-danger)]'
                  : isPastDue
                    ? 'bg-amber-500/10 text-amber-700'
                    : sub.status === 'active' || sub.status === 'trial'
                      ? 'bg-green-500/10 text-green-700'
                      : 'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)]';

                return (
                  <tr
                    key={sub.id}
                    className="transition-colors hover:bg-[color:var(--color-surface-muted)]/50"
                  >
                    <td className="px-4 py-3 align-top">
                      <div className="font-semibold text-[color:var(--color-text-strong)]">
                        {sub.plan.replace('_', ' ')}
                      </div>
                      <div className="mt-0.5 font-mono text-[10px] text-[color:var(--color-text-muted)]">
                        ID: {sub.id.split('-')[0]}
                      </div>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <span
                        className={cn(
                          'inline-flex rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider',
                          statusColor,
                        )}
                      >
                        {sub.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 align-top font-mono text-[12px]">
                      {new Intl.NumberFormat('es-ES', {
                        style: 'currency',
                        currency: 'EUR',
                      }).format(sub.mrrEur)}
                    </td>
                    <td className="px-4 py-3 align-top font-mono text-[11px] text-[color:var(--color-text-muted)]">
                      {new Date(sub.startedAt).toLocaleDateString('es-ES')}
                    </td>
                    <td className="px-4 py-3 align-top font-mono text-[11px] text-[color:var(--color-text-muted)]">
                      {sub.renewsAt
                        ? new Date(sub.renewsAt).toLocaleDateString('es-ES')
                        : sub.cancelledAt
                          ? new Date(sub.cancelledAt).toLocaleDateString('es-ES')
                          : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
