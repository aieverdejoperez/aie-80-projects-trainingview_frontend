'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAdminPermissionStore } from './permission-store';
import { ADMIN_ROUTES } from './routes';
import type { AdminPermission } from './types';

// Hook · client-side gating UI. Server enforce SIEMPRE en API (cliente solo affordance).
// Detalle: R025_BACKOFFICE_SPEC.md §2 matriz roles · ADR admin-001 server-of-truth.

export function useRequirePermission(
  permission: AdminPermission,
  redirect = ADMIN_ROUTES.forbidden(),
) {
  const router = useRouter();
  const has = useAdminPermissionStore((s) => s.has);
  const role = useAdminPermissionStore((s) => s.role);

  useEffect(() => {
    // role===null = aún no hidratado (AdminShell hidrata en mount). NO redirigir prematuro.
    if (role === null) return;
    if (!has(permission)) {
      router.replace(`${redirect}?missing=${permission}`);
    }
  }, [role, permission, has, redirect, router]);

  return { allowed: role !== null && has(permission), hydrated: role !== null };
}

/** Variante que solo retorna boolean sin redirect (para mostrar/ocultar acciones inline). */
export function useHasPermission(permission: AdminPermission): boolean {
  return useAdminPermissionStore((s) => s.has(permission));
}

/** Múltiples permisos en OR. */
export function useHasAnyPermission(...permissions: AdminPermission[]): boolean {
  return useAdminPermissionStore((s) => s.hasAny(...permissions));
}
