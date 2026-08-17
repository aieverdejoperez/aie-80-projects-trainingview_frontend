// API contract — CONCESIONES DE ACCESO (quién puede ver qué de quién).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND TOTAL ⚠️
// El AppApi no expone nada de esto. Este contrato es la SPEC EJECUTABLE; el mock
// (`access-grants.handlers.ts`) implementa la semántica y sus tests son la batería de
// aceptación. Guía completa: `apps/web/docs/specs/PERMISSIONS_BACKEND_ALIGNMENT.md`.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ EXISTE ESTE CONTRATO (el agujero que tapa)
// ─────────────────────────────────────────────────────────────────────────────
//
// Hoy un entrenador ve el calendario, el plan, la carga, el wellness y las facturas de
// cualquier persona de su roster escribiendo `?athlete=<id>` en la URL. No hay ningún
// permiso por medio: `lib/coaching/subject.ts` lee ese parámetro y lo reenvía al
// servidor sin comprobar nada, y la única "puerta" del cliente (`useViewerRole`) decide
// si eres entrenador leyendo `localStorage['tv_active_role_v1']` — es decir, se abre
// editando una clave del navegador.
//
// Al mismo tiempo, el atleta SÍ tenía una pantalla donde declarar qué cede a cada coach
// (`CoachAccess`: plan, actividades, métricas, salud), con su formulario, su guardado y
// su botón de retirar. Pero ese permiso no lo leía nadie: los dos modelos —lo que el
// atleta consiente y lo que el entrenador puede leer— NO SE CITABAN EN NINGÚN FICHERO.
// El consentimiento era un formulario decorativo.
//
// Este contrato es el puente: una CONCESIÓN es un objeto de primera clase, con sujeto,
// destinatario, ámbitos, origen, inicio y fin, que se puede listar, cambiar y revocar,
// y del que queda RASTRO cuando lo que se lee es categoría especial (salud).
//
// ─────────────────────────────────────────────────────────────────────────────
// RUTAS PREVISTAS (el prefijo `/api/v1` lo pone `apiClient`)
// ─────────────────────────────────────────────────────────────────────────────
//   GET    access/grants                → { granted: [], received: [] }   200
//   POST   access/grants                → AccessGrant                     201 · 409 duplicada
//   PATCH  access/grants/{id}           → AccessGrant                     200 · 403 · 404
//   DELETE access/grants/{id}           → 204 (REVOCAR)                   404
//   GET    access/grants/{id}/audit     → { entries: [] }                 200 · 403
//
// DECISIONES DE FORMA QUE NO SON COSMÉTICAS
//
// 1. `granted` y `received` en la MISMA respuesta. Son las dos caras del mismo hecho y
//    la pregunta que se hace la gente es siempre doble: "¿quién me ve?" y "¿a quién veo
//    yo?". Dos endpoints obligarían a la pantalla a pedir los dos y a cruzarlos.
// 2. `scopes` es un ARRAY del vocabulario compartido (`shared/permissions`), no cuatro
//    booleanos. Un array se puede comparar, intersecar y registrar en el rastro; cuatro
//    booleanos hay que enumerarlos a mano en cada sitio y siempre falta uno.
// 3. `expiresAtUtc` es NULLABLE PERO NO OPCIONAL. Un permiso sin caducidad es una puerta
//    abierta para siempre, y eso hay que poder DECIRLO en la interfaz. Con el campo
//    opcional, "sin caducidad" y "el backend no lo mandó" serían indistinguibles.
// 4. `origin` + `originRef`: de dónde nació el permiso. Sin esto, revocar una invitación
//    no sabe qué concesión matar, y una concesión huérfana sobrevive a la relación que
//    la justificaba — que es exactamente cómo se acumulan accesos que nadie recuerda.
// 5. `status` lo calcula el SERVIDOR. Deducir "caducada" en el cliente comparando con
//    `Date.now()` significa que un reloj mal puesto concede acceso.
//
// ENDURECIDO strict-by-default: todos los objetos `.strict()`, camelCase end-to-end,
// fechas ISO 8601 con offset.

import { apiClient } from '@/lib/api/client';
import { AccessScopeSchema } from '@/shared/permissions';
import { z } from 'zod';

const IsoDateTime = z.string().datetime({ offset: true });

/**
 * Papel con el que alguien recibe el acceso. NO es un permiso: es la razón por la que lo
 * tiene, y es lo que la pantalla enseña para que "por qué me ve esta persona" tenga
 * respuesta sin tener que recordarlo.
 */
export const GranteeRoleSchema = z.enum(['coach', 'assistant_coach', 'staff', 'group_owner']);
export type GranteeRole = z.infer<typeof GranteeRoleSchema>;

/**
 * De dónde nació la concesión. Cada origen tiene una forma distinta de morir, y por eso
 * hay que guardarlo:
 *  · `invitation` — invité a alguien y aceptó → muere al terminar la relación.
 *  · `request`    — alguien me lo pidió y acepté → igual.
 *  · `group`      — soy miembro de un grupo y su propietario ve mi cumplimiento → muere
 *                   al salir del grupo, sin que nadie tenga que acordarse.
 *  · `team`       — asistente del equipo de una temporada → muere al salir del equipo.
 */
export const GrantOriginSchema = z.enum(['invitation', 'request', 'group', 'team']);
export type GrantOrigin = z.infer<typeof GrantOriginSchema>;

/** Estado de la concesión. Lo calcula el servidor (ver decisión 5). */
export const GrantStatusSchema = z.enum(['active', 'expired', 'revoked']);
export type GrantStatus = z.infer<typeof GrantStatusSchema>;

/**
 * UNA CONCESIÓN: quién puede ver qué de quién, desde cuándo y hasta cuándo.
 *
 * Se lee siempre igual sea cual sea el lado: en `granted` el `subject` eres tú y el
 * `grantee` es el otro; en `received` al revés. Que el objeto sea el MISMO en los dos
 * lados es lo que permite que la pantalla de "quién me ve" y la de "a quién veo" usen la
 * misma fila y no puedan discrepar.
 */
export const AccessGrantSchema = z
  .object({
    id: z.string().min(1),

    /** DE QUIÉN son los datos. El dueño del consentimiento. */
    subjectId: z.string().min(1),
    subjectName: z.string().min(1),

    /** A QUIÉN se le conceden. */
    granteeId: z.string().min(1),
    granteeName: z.string().min(1),
    granteeRole: GranteeRoleSchema,

    /**
     * SOBRE QUÉ. Vacío es legítimo y significa "no ve nada": una relación que sigue viva
     * con todos los permisos retirados. No se modela como `null` porque entonces habría
     * dos formas de decir lo mismo y la interfaz tendría que tratar las dos.
     */
    scopes: z.array(AccessScopeSchema),

    origin: GrantOriginSchema,
    /** Id de la invitación, solicitud, grupo o equipo que la originó. */
    originRef: z.string().min(1).nullable(),

    /** DESDE CUÁNDO. */
    grantedAtUtc: IsoDateTime,
    /** HASTA CUÁNDO. `null` = sin caducidad, y la pantalla lo dice con esas palabras. */
    expiresAtUtc: IsoDateTime.nullable(),
    /** Cuándo se retiró. Sólo con `status: 'revoked'`. */
    revokedAtUtc: IsoDateTime.nullable(),

    /**
     * Última vez que el destinatario LEYÓ algo con esta concesión, o `null` si nunca.
     *
     * Es el dato que convierte la pantalla de permisos en algo accionable: un acceso
     * concedido hace ocho meses que nadie ha usado se retira sin pensarlo, y uno que se
     * usó ayer no. Sin él, la lista es un inventario y no una decisión.
     */
    lastAccessAtUtc: IsoDateTime.nullable(),

    status: GrantStatusSchema,
  })
  .strict();
export type AccessGrant = z.infer<typeof AccessGrantSchema>;

export const AccessGrantsResponseSchema = z
  .object({
    /** Concesiones que YO he dado: quién me ve. */
    granted: z.array(AccessGrantSchema),
    /** Concesiones que HE RECIBIDO: a quién veo yo. */
    received: z.array(AccessGrantSchema),
  })
  .strict();
export type AccessGrantsResponse = z.infer<typeof AccessGrantsResponseSchema>;

// ─── Rastro de acceso (categoría especial) ──────────────────────────
/**
 * UNA LECTURA registrada. Sólo se registran los ámbitos sensibles
 * (`SENSITIVE_SCOPES`): auditar cada consulta del calendario sería un volumen enorme
 * para responder una pregunta que nadie hace, mientras que "quién ha mirado mi peso y
 * mi sueño, y cuándo" es exactamente la pregunta que hoy no tiene respuesta.
 */
export const AccessAuditEntrySchema = z
  .object({
    id: z.string().min(1),
    grantId: z.string().min(1),
    /** Ámbito consumido por esa lectura. */
    scope: AccessScopeSchema,
    /** Quién leyó. Se guarda el nombre además del id: un id no se lee en una auditoría. */
    actorId: z.string().min(1),
    actorName: z.string().min(1),
    accessedAtUtc: IsoDateTime,
    /** Qué se leyó, en el vocabulario del contrato ("wellness", "athletes/{id}"). */
    resource: z.string().min(1),
  })
  .strict();
export type AccessAuditEntry = z.infer<typeof AccessAuditEntrySchema>;

export const AccessAuditResponseSchema = z
  .object({ entries: z.array(AccessAuditEntrySchema) })
  .strict();
export type AccessAuditResponse = z.infer<typeof AccessAuditResponseSchema>;

// ─── Lecturas ───────────────────────────────────────────────────────
/** GET access/grants → lo que he concedido y lo que he recibido. */
export async function getAccessGrants(): Promise<AccessGrantsResponse> {
  const response = await apiClient.get('access/grants').json();
  return AccessGrantsResponseSchema.parse(response);
}

/**
 * GET access/grants/{id}/audit → quién ha leído mis datos sensibles con esa concesión.
 *
 * ⚠️ BACKEND: **403 si quien pregunta no es el SUJETO**. El rastro es del dueño de los
 * datos, no del que los mira: un entrenador no puede consultar el registro de sus
 * propios accesos para saber si le están vigilando.
 */
export async function getAccessAudit(grantId: string): Promise<AccessAuditResponse> {
  const response = await apiClient.get(`access/grants/${grantId}/audit`).json();
  return AccessAuditResponseSchema.parse(response);
}

// ─── Escrituras ─────────────────────────────────────────────────────
/**
 * Conceder. Se manda a QUIÉN, con qué papel, sobre qué y hasta cuándo.
 *
 * No lleva `subjectId`: el sujeto es SIEMPRE el usuario autenticado. Dejar que el cliente
 * declare de quién son los datos que cede es dejarle ceder los de otro.
 */
export const CreateAccessGrantSchema = z
  .object({
    granteeId: z.string().min(1),
    granteeRole: GranteeRoleSchema,
    scopes: z.array(AccessScopeSchema),
    origin: GrantOriginSchema,
    originRef: z.string().min(1).nullable().default(null),
    /** `null` = sin caducidad. Hay que decirlo explícitamente, no omitirlo. */
    expiresAtUtc: IsoDateTime.nullable().default(null),
  })
  .strict();
export type CreateAccessGrant = z.infer<typeof CreateAccessGrantSchema>;

/**
 * POST access/grants → la concesión creada (201).
 *
 * ⚠️ BACKEND: **409 si ya existe una concesión activa para (sujeto, destinatario,
 * origen)**. Sin esa unicidad, aceptar dos veces la misma invitación —doble clic, dos
 * pestañas— deja dos concesiones y revocar una parece no hacer nada porque la otra sigue
 * abierta. Es el mismo problema que resuelve `clientMessageId` en mensajería.
 */
export async function createAccessGrant(body: CreateAccessGrant): Promise<AccessGrant> {
  const response = await apiClient
    .post('access/grants', { json: CreateAccessGrantSchema.parse(body) })
    .json();
  return AccessGrantSchema.parse(response);
}

/**
 * Cambiar una concesión viva: recortar ámbitos o ponerle fecha de fin.
 *
 * PATCH y campos opcionales por el mismo motivo que en los ajustes de grupo: se manda
 * sólo lo que cambia, para que dos pestañas abiertas no se pisen.
 */
export const UpdateAccessGrantSchema = z
  .object({
    scopes: z.array(AccessScopeSchema).optional(),
    expiresAtUtc: IsoDateTime.nullable().optional(),
  })
  .strict()
  .refine((patch) => Object.keys(patch).length > 0, {
    message: 'Un PATCH sin cambios no es una petición',
  });
export type UpdateAccessGrant = z.infer<typeof UpdateAccessGrantSchema>;

/**
 * PATCH access/grants/{id} → la concesión actualizada.
 *
 * ⚠️ BACKEND: **403 si quien lo pide no es el SUJETO.** El destinatario no puede
 * ampliarse el acceso a sí mismo — que es lo que pasaría si sólo se comprobara "estás
 * en la concesión".
 */
export async function updateAccessGrant(
  grantId: string,
  patch: UpdateAccessGrant,
): Promise<AccessGrant> {
  const response = await apiClient
    .patch(`access/grants/${grantId}`, {
      json: UpdateAccessGrantSchema.parse(patch),
    })
    .json();
  return AccessGrantSchema.parse(response);
}

/**
 * DELETE access/grants/{id} → 204. REVOCAR.
 *
 * Revocar no BORRA la concesión: la marca `revoked` con su `revokedAtUtc` y deja de
 * conceder nada. El registro tiene que sobrevivir porque el rastro de accesos apunta a
 * ella: borrarla haría desaparecer la prueba de quién miró qué mientras estuvo viva.
 *
 * Es idempotente: revocar algo ya revocado responde 204 igual. Quien pulsa "Retirar
 * acceso" dos veces quiere lo mismo las dos.
 */
export async function revokeAccessGrant(grantId: string): Promise<void> {
  await apiClient.delete(`access/grants/${grantId}`);
}
