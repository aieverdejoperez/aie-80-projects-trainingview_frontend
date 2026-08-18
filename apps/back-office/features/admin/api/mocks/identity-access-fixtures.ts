import type {
  BackofficeCatalogSyncResult,
  BackofficeCatalogSyncStatus,
  PermissionCatalogTextRecord,
  PermissionCatalogTranslation,
  RoleCatalogTextRecord,
  RoleCatalogTranslation,
} from '@/features/admin/api/contracts/identity-catalog.contract';
import { ADMIN_ROLE_PERMISSIONS, type AdminPermission, type AdminRole } from '@/lib/admin/types';

type RoleState = RoleCatalogTextRecord;
type PermissionState = PermissionCatalogTextRecord;
type RolePermissionState = {
  permissionCode: string;
  isActive: boolean;
  assignedAt: string;
  deactivatedAt: string | null;
};

const nowIso = () => new Date().toISOString();

function humanizeCode(code: string): string {
  return code
    .replace(/[._-]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())
    .trim();
}

function buildRoleTranslations(displayName: string): RoleCatalogTranslation[] {
  return [
    {
      locale: 'es',
      displayName,
      updatedAt: nowIso(),
    },
  ];
}

function buildPermissionTranslations(description: string): PermissionCatalogTranslation[] {
  return [
    {
      locale: 'es',
      description,
      updatedAt: nowIso(),
    },
  ];
}

const ROLE_FIXTURES: Record<AdminRole, RoleCatalogTextRecord> = {
  super_admin: {
    id: 1,
    code: 'super_admin',
    displayName: 'Super Admin',
    isEntityScoped: false,
    requiresVerification: true,
    isDefault: false,
    isBackofficeRole: true,
    translations: buildRoleTranslations('Superadministrador'),
  },
  platform_admin: {
    id: 2,
    code: 'platform_admin',
    displayName: 'Platform Admin',
    isEntityScoped: false,
    requiresVerification: true,
    isDefault: false,
    isBackofficeRole: true,
    translations: buildRoleTranslations('Administrador de plataforma'),
  },
  compliance_officer: {
    id: 3,
    code: 'compliance_officer',
    displayName: 'Compliance Officer',
    isEntityScoped: false,
    requiresVerification: true,
    isDefault: false,
    isBackofficeRole: true,
    translations: buildRoleTranslations('Oficial de cumplimiento'),
  },
  dpo: {
    id: 4,
    code: 'dpo',
    displayName: 'DPO',
    isEntityScoped: false,
    requiresVerification: true,
    isDefault: false,
    isBackofficeRole: true,
    translations: buildRoleTranslations('Delegado de protección de datos'),
  },
  media_ops: {
    id: 5,
    code: 'media_ops',
    displayName: 'Media Ops',
    isEntityScoped: true,
    requiresVerification: false,
    isDefault: false,
    isBackofficeRole: true,
    translations: buildRoleTranslations('Operaciones de medios'),
  },
  partner_ops: {
    id: 6,
    code: 'partner_ops',
    displayName: 'Partner Ops',
    isEntityScoped: true,
    requiresVerification: false,
    isDefault: false,
    isBackofficeRole: true,
    translations: buildRoleTranslations('Operaciones de partners'),
  },
  sales_internal: {
    id: 7,
    code: 'sales_internal',
    displayName: 'Sales Internal',
    isEntityScoped: true,
    requiresVerification: false,
    isDefault: false,
    isBackofficeRole: true,
    translations: buildRoleTranslations('Ventas internas'),
  },
};

const canonicalRoleOrder: AdminRole[] = [
  'super_admin',
  'platform_admin',
  'compliance_officer',
  'dpo',
  'media_ops',
  'partner_ops',
  'sales_internal',
];

const canonicalRoles = canonicalRoleOrder.map((roleCode) => ROLE_FIXTURES[roleCode]);

const canonicalPermissionCodes = Array.from(
  new Set<AdminPermission>([
    ...ADMIN_ROLE_PERMISSIONS.super_admin,
    ...ADMIN_ROLE_PERMISSIONS.platform_admin,
    ...ADMIN_ROLE_PERMISSIONS.compliance_officer,
    ...ADMIN_ROLE_PERMISSIONS.dpo,
    ...ADMIN_ROLE_PERMISSIONS.media_ops,
    ...ADMIN_ROLE_PERMISSIONS.partner_ops,
    ...ADMIN_ROLE_PERMISSIONS.sales_internal,
  ]),
).sort();

const canonicalPermissions: PermissionState[] = canonicalPermissionCodes.map((code, index) => {
  const module = code.split('.')[0] ?? 'general';
  const description = humanizeCode(code);
  return {
    id: index + 1,
    code,
    module,
    description,
    translations: buildPermissionTranslations(description),
  };
});

const roleStore: RoleState[] = structuredClone(canonicalRoles);
const permissionStore: PermissionState[] = structuredClone(canonicalPermissions);
const rolePermissionStore = new Map<AdminRole, RolePermissionState[]>();

for (const roleCode of canonicalRoleOrder) {
  const assignedAt = nowIso();
  rolePermissionStore.set(
    roleCode,
    [...(ADMIN_ROLE_PERMISSIONS[roleCode] ?? [])]
      .map((permissionCode) => ({
        permissionCode,
        isActive: true,
        assignedAt,
        deactivatedAt: null,
      }))
      .sort((a, b) => a.permissionCode.localeCompare(b.permissionCode)),
  );
}

function cloneRole(record: RoleState): RoleState {
  return structuredClone(record);
}

function clonePermission(record: PermissionState): PermissionState {
  return structuredClone(record);
}

function buildRoleStatus(): BackofficeCatalogSyncStatus {
  const canonicalByCode = new Map(canonicalRoles.map((role) => [role.code, role] as const));
  const currentByCode = new Map(roleStore.map((role) => [role.code, role] as const));
  const missingRoleCodes = canonicalRoles
    .filter((role) => !currentByCode.has(role.code))
    .map((role) => role.code);
  const extraRoleCodes = roleStore
    .filter((role) => !canonicalByCode.has(role.code))
    .map((role) => role.code);
  const driftedRoleCodes = canonicalRoles
    .filter((role) => {
      const current = currentByCode.get(role.code);
      return (
        current !== undefined &&
        (current.isEntityScoped !== role.isEntityScoped ||
          current.requiresVerification !== role.requiresVerification ||
          current.isDefault !== role.isDefault)
      );
    })
    .map((role) => role.code);

  const canonicalPermissionByCode = new Map(
    canonicalPermissions.map((permission) => [permission.code, permission] as const),
  );
  const currentPermissionByCode = new Map(
    permissionStore.map((permission) => [permission.code, permission] as const),
  );
  const missingPermissionCodes = canonicalPermissions
    .filter((permission) => !currentPermissionByCode.has(permission.code))
    .map((permission) => permission.code);
  const extraPermissionCodes = permissionStore
    .filter((permission) => !canonicalPermissionByCode.has(permission.code))
    .map((permission) => permission.code);
  const driftedPermissionCodes = canonicalPermissions
    .filter((permission) => {
      const current = currentPermissionByCode.get(permission.code);
      return current !== undefined && current.module !== permission.module;
    })
    .map((permission) => permission.code);

  return {
    hasDrift:
      missingRoleCodes.length > 0 ||
      missingPermissionCodes.length > 0 ||
      driftedRoleCodes.length > 0 ||
      driftedPermissionCodes.length > 0 ||
      extraRoleCodes.length > 0 ||
      extraPermissionCodes.length > 0,
    missingRoleCodes,
    missingPermissionCodes,
    driftedRoleCodes,
    driftedPermissionCodes,
    extraRoleCodes,
    extraPermissionCodes,
  };
}

export function getRoleCatalogFixtures(): RoleCatalogTextRecord[] {
  return roleStore.map(cloneRole);
}

export function getPermissionCatalogFixtures(): PermissionCatalogTextRecord[] {
  return permissionStore.map(clonePermission);
}

export function getCatalogSyncStatusFixture(): BackofficeCatalogSyncStatus {
  return buildRoleStatus();
}

export function syncCatalogFixtures(syncedAtUtc: string): BackofficeCatalogSyncResult {
  const before = buildRoleStatus();
  let upsertedRoleCount = 0;
  let upsertedPermissionCount = 0;

  const currentRoleByCode = new Map(roleStore.map((role) => [role.code, role] as const));
  for (const role of canonicalRoles) {
    const current = currentRoleByCode.get(role.code);
    if (!current) {
      roleStore.push(cloneRole(role));
      upsertedRoleCount += 1;
      continue;
    }
    const hasChanges =
      current.isEntityScoped !== role.isEntityScoped ||
      current.requiresVerification !== role.requiresVerification ||
      current.isDefault !== role.isDefault;
    if (!hasChanges) {
      continue;
    }
    current.isEntityScoped = role.isEntityScoped;
    current.requiresVerification = role.requiresVerification;
    current.isDefault = role.isDefault;
    upsertedRoleCount += 1;
  }

  const currentPermissionByCode = new Map(
    permissionStore.map((permission) => [permission.code, permission] as const),
  );
  for (const permission of canonicalPermissions) {
    const current = currentPermissionByCode.get(permission.code);
    if (!current) {
      permissionStore.push(clonePermission(permission));
      upsertedPermissionCount += 1;
      continue;
    }
    if (current.module === permission.module) {
      continue;
    }
    current.module = permission.module;
    upsertedPermissionCount += 1;
  }

  return {
    syncedAtUtc,
    upsertedRoleCount,
    upsertedPermissionCount,
    before,
    after: buildRoleStatus(),
  };
}

export function updateRoleDescriptionFixture(roleId: number, displayName: string) {
  const role = roleStore.find((item) => item.id === roleId);
  if (!role) return null;
  role.displayName = displayName.trim();
  role.translations = role.translations.map((translation) =>
    translation.locale === 'es'
      ? { ...translation, displayName: displayName.trim(), updatedAt: nowIso() }
      : translation,
  );
  return cloneRole(role);
}

export function upsertRoleTranslationFixture(roleId: number, locale: string, displayName: string) {
  const role = roleStore.find((item) => item.id === roleId);
  if (!role) return null;
  const normalizedLocale = locale.trim().toLowerCase();
  const updatedAt = nowIso();
  const translationIndex = role.translations.findIndex((item) => item.locale === normalizedLocale);
  if (translationIndex >= 0) {
    role.translations[translationIndex] = {
      locale: normalizedLocale,
      displayName: displayName.trim(),
      updatedAt,
    };
  } else {
    role.translations.push({
      locale: normalizedLocale,
      displayName: displayName.trim(),
      updatedAt,
    });
  }
  role.translations.sort((a, b) => a.locale.localeCompare(b.locale));
  return cloneRole(role).translations.find((item) => item.locale === normalizedLocale) ?? null;
}

export function updatePermissionDescriptionFixture(permissionId: number, description: string) {
  const permission = permissionStore.find((item) => item.id === permissionId);
  if (!permission) return null;
  permission.description = description.trim();
  permission.translations = permission.translations.map((translation) =>
    translation.locale === 'es'
      ? { ...translation, description: description.trim(), updatedAt: nowIso() }
      : translation,
  );
  return clonePermission(permission);
}

export function upsertPermissionTranslationFixture(
  permissionId: number,
  locale: string,
  description: string,
) {
  const permission = permissionStore.find((item) => item.id === permissionId);
  if (!permission) return null;
  const normalizedLocale = locale.trim().toLowerCase();
  const updatedAt = nowIso();
  const translationIndex = permission.translations.findIndex(
    (item) => item.locale === normalizedLocale,
  );
  if (translationIndex >= 0) {
    permission.translations[translationIndex] = {
      locale: normalizedLocale,
      description: description.trim(),
      updatedAt,
    };
  } else {
    permission.translations.push({
      locale: normalizedLocale,
      description: description.trim(),
      updatedAt,
    });
  }
  permission.translations.sort((a, b) => a.locale.localeCompare(b.locale));
  return (
    clonePermission(permission).translations.find((item) => item.locale === normalizedLocale) ??
    null
  );
}

function cloneRolePermission(record: RolePermissionState): RolePermissionState {
  return structuredClone(record);
}

function getRolePermissionStore(roleCode: string): RolePermissionState[] | null {
  const normalizedRoleCode = roleCode.trim().toLowerCase() as AdminRole;
  return rolePermissionStore.get(normalizedRoleCode) ?? null;
}

export function getRolePermissionAssignmentsFixture(
  roleCode: string,
): RolePermissionState[] | null {
  const assignments = getRolePermissionStore(roleCode);
  return assignments ? assignments.map(cloneRolePermission) : null;
}

export function assignRolePermissionsFixture(roleCode: string, permissionCodes: string[]) {
  const assignments = getRolePermissionStore(roleCode);
  if (!assignments) return null;

  const requested = permissionCodes.map((code) => code.trim()).filter(Boolean);
  const requestedSet = new Set(requested);
  const knownPermissions = new Set(canonicalPermissions.map((permission) => permission.code));
  const assignedAt = nowIso();
  let assignedCount = 0;

  for (const permissionCode of requestedSet) {
    if (!knownPermissions.has(permissionCode)) {
      continue;
    }

    const current = assignments.find(
      (item) => item.permissionCode === permissionCode && item.isActive,
    );
    if (current) {
      continue;
    }

    assignments.push({
      permissionCode,
      isActive: true,
      assignedAt,
      deactivatedAt: null,
    });
    assignedCount += 1;
  }

  assignments.sort((a, b) => {
    if (a.permissionCode === b.permissionCode) {
      return a.assignedAt.localeCompare(b.assignedAt);
    }
    return a.permissionCode.localeCompare(b.permissionCode);
  });

  return {
    roleCode: String(roleCode).trim().toLowerCase(),
    requestedCount: requested.length,
    assignedCount,
    skippedCount: requested.length - assignedCount,
  };
}

export function revokeRolePermissionFixture(roleCode: string, permissionCode: string) {
  const assignments = getRolePermissionStore(roleCode);
  if (!assignments) return null;

  const normalizedPermissionCode = permissionCode.trim();
  const current = [...assignments]
    .reverse()
    .find((item) => item.permissionCode === normalizedPermissionCode && item.isActive);
  if (!current) return null;

  current.isActive = false;
  current.deactivatedAt = nowIso();
  return cloneRolePermission(current);
}
