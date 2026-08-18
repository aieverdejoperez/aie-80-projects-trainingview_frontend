// Autorización REAL del operador para el proxy BFF del panel SIKU.
//
// El gate por presencia de cookie `tv_admin_sid` NO autentica: la cookie es un
// identificador de sesión sin validación server-side (cualquiera puede enviar una
// fabricada). La única prueba real de sesión en este sistema es el access token del
// operador validado contra el BackofficeApi (`GET /backoffice/me`). Además, el proxy
// reenvía un secreto de servicio fijo al siku-service, así que si el proxy no comprueba
// permisos NADIE lo hace (el enforce del cliente es solo affordance). Por eso aquí:
//   1. Validamos el Bearer del operador contra /backoffice/me (infalsificable).
//   2. Derivamos su rol EXACTAMENTE como el cliente (assignments[].roleCode → matriz)
//      para exigir el permiso siku.* que corresponda a la acción.

import { BackofficeMeResponseSchema } from '@/features/admin/api/contracts/backoffice-auth.contract';
import { mapBackofficeMeToAdminUser } from '@/lib/admin/backoffice-session';
import { ADMIN_ROLE_PERMISSIONS, type AdminPermission } from '@/lib/admin/types';

/** Origin del BackofficeApi resuelto server-side (mismo patrón que app/api/admin/session). */
export function backofficeApiOrigin(): string {
  return (
    process.env.ADMIN_API_INTERNAL_ORIGIN ??
    process.env.NEXT_PUBLIC_API_BASE_URL ??
    ''
  ).replace(/\/api\/v1\/?$/, '');
}

/**
 * Permiso siku.* requerido según método + resto del path (tras `api/siku/admin`).
 * GET = lectura; el kill switch (PUT /settings) exige siku.kill_switch; el resto de
 * mutaciones (retiro de patrón, borrado de memoria) exigen siku.write. Espeja la matriz
 * de permisos que el panel aplica en cliente.
 */
export function requiredPermissionFor(
  method: string,
  restPath: readonly string[],
): AdminPermission {
  if (method.toUpperCase() === 'GET') return 'siku.read';
  if (restPath[0] === 'settings') return 'siku.kill_switch';
  return 'siku.write';
}

export type AuthorizeResult =
  | { ok: true }
  | { ok: false; status: 401 | 403 | 500; error: string; message: string };

/**
 * Valida el access token del operador contra el BackofficeApi y comprueba que su rol
 * tenga el permiso requerido. Fail-closed: cualquier fallo de red/parseo → 401, no 200.
 */
export async function authorizeOperator(
  accessToken: string | undefined,
  required: AdminPermission,
): Promise<AuthorizeResult> {
  const origin = backofficeApiOrigin();
  if (!origin) {
    return {
      ok: false,
      status: 500,
      error: 'bff_misconfigured',
      message: 'Origen del BackofficeApi no configurado',
    };
  }
  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      error: 'bff_siku_unauthorized',
      message: 'Sesión de operador requerida',
    };
  }

  let meRes: Response;
  try {
    meRes = await fetch(`${origin}/api/v1/backoffice/me`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'X-TV-Client': 'bff-siku',
      },
    });
  } catch {
    return {
      ok: false,
      status: 401,
      error: 'bff_siku_unauthorized',
      message: 'No se pudo validar la sesión de operador',
    };
  }
  if (!meRes.ok) {
    return {
      ok: false,
      status: 401,
      error: 'bff_siku_unauthorized',
      message: 'Sesión de operador inválida',
    };
  }

  const me = BackofficeMeResponseSchema.safeParse(await meRes.json().catch(() => null));
  if (!me.success) {
    return {
      ok: false,
      status: 401,
      error: 'bff_siku_unauthorized',
      message: 'Respuesta de sesión no válida',
    };
  }

  const { role } = mapBackofficeMeToAdminUser(me.data, '');
  if (!ADMIN_ROLE_PERMISSIONS[role].has(required)) {
    return {
      ok: false,
      status: 403,
      error: 'bff_siku_forbidden',
      message: `El operador no tiene el permiso ${required}`,
    };
  }
  return { ok: true };
}
