// API contract — INVITAR A UN DEPORTISTA.
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️
// El AppApi no expone todavía el alta de invitaciones. Este contrato es la SPEC EJECUTABLE
// y el mock la implementa. Ruta prevista (el prefijo `/api/v1` lo pone `apiClient`):
//   POST athletes/invitations  → AthleteRequest (la invitación, ya en la lista de enviadas)
//
// POR QUÉ ESTE CONTRATO Y NO UNO NUEVO PARA "ATLETA"
// "Añadir atleta" no crea un atleta: crea una INVITACIÓN. La persona existe o no en
// TrainingView, y en los dos casos hay que pedirle permiso — nadie entra en el roster de
// otro sin aceptar. Por eso la respuesta es un `AthleteRequest` con `status: 'pending'`:
// exactamente lo que la pantalla de Solicitudes ya sabe pintar en "Invitaciones enviadas".
// Un endpoint que devolviera un `AthleteSummary` estaría mintiendo sobre lo que pasó.
//
// Decisiones de forma:
//
// 1. SE INVITA POR EMAIL O POR HANDLE, nunca por id: quien invita no conoce el id interno
//    de alguien que a lo mejor ni está registrado. `identifier` es una sola cadena y el
//    servidor decide qué es — validar "esto parece un email" en dos sitios acaba con dos
//    reglas distintas.
// 2. EL DESTINO ES EXPLÍCITO. `coaching` = entrenar contigo · `group` = uno de tus grupos.
//    Sin esto, un entrenador con tres grupos no sabe a qué está invitando, que es el mismo
//    agujero que ya se tapó en `AthleteRequest.target`.
// 3. El mensaje es OPCIONAL y viaja tal cual. Es lo que más se lee al recibir una
//    invitación de un desconocido.

import { apiClient } from '@/lib/api/client';
import { AccessScopeSchema, DEFAULT_ACCESS_SCOPES } from '@/shared/permissions';
import { z } from 'zod';
import { AthleteRequestSchema } from './athletes.contract';

/** A qué se invita. Mismo vocabulario que `RequestTarget`, que es el mismo hecho al revés. */
export const InvitationTargetSchema = z
  .object({
    kind: z.enum(['coaching', 'group']),
    /** Obligatorio cuando `kind` es `group`; ignorado si no. */
    groupId: z.string().min(1).nullable().default(null),
  })
  .strict()
  .refine((t) => t.kind !== 'group' || Boolean(t.groupId), {
    message: 'Una invitación a un grupo tiene que decir a qué grupo',
    path: ['groupId'],
  });
export type InvitationTarget = z.infer<typeof InvitationTargetSchema>;

export const AthleteInvitationDraftSchema = z
  .object({
    /**
     * Email o handle (con o sin arroba). Lo resuelve el servidor: es el único que sabe si
     * ese handle existe, y duplicar aquí la regla de "qué es un email" garantiza que
     * dentro de un mes el front acepte algo que el back rechaza.
     */
    identifier: z.string().min(3),
    target: InvitationTargetSchema,
    /**
     * QUÉ ACCESO SE PIDE. Invitar a alguien a entrenar contigo es pedirle que te deje ver
     * su plan, sus actividades, sus umbrales o su salud — y hasta ahora eso no se decía en
     * ninguna parte: se aceptaba la invitación y el entrenador pasaba a verlo todo sin que
     * nadie hubiera consentido nada.
     *
     * Aceptar la invitación es el momento en que se OTORGA: el servidor crea entonces la
     * concesión (`POST access/grants` con `origin: 'invitation'` y `originRef` = el id de
     * esta invitación), y a partir de ahí el atleta puede recortarla o retirarla. Ver
     * `features/permissions/api/contracts/access-grants.contract.ts`.
     *
     * Por defecto, el ACCESO MÍNIMO (`DEFAULT_ACCESS_SCOPES`: plan y actividades). La
     * salud nunca entra por omisión.
     */
    requestedScopes: z.array(AccessScopeSchema).default([...DEFAULT_ACCESS_SCOPES]),
    /**
     * Caducidad de la INVITACIÓN (no del acceso). `null` = no caduca, y hay que decirlo:
     * una invitación sin caducidad es una puerta abierta para siempre, y hoy las
     * invitaciones a deportistas no caducan nunca (ver el informe de auditoría).
     */
    expiresAtUtc: z.string().datetime({ offset: true }).nullable().default(null),
    /** Nota para quien la recibe. Vacío se manda como `null`, no como cadena vacía. */
    message: z.string().max(500).nullable().default(null),
  })
  .strict();
export type AthleteInvitationDraft = z.infer<typeof AthleteInvitationDraftSchema>;
/**
 * Lo que ESCRIBE quien invita, antes de que Zod aplique los `.default()`.
 *
 * Se exporta aparte porque `z.infer` da la forma de SALIDA —con `requestedScopes` y
 * `expiresAtUtc` ya rellenos— y obligar a la pantalla a mandarlos siempre anularía el
 * valor por defecto, que es justo lo que evita que alguien invite sin acceso mínimo o,
 * peor, escribiendo `health` sin pensarlo.
 */
export type AthleteInvitationDraftInput = z.input<typeof AthleteInvitationDraftSchema>;

/**
 * Motivos por los que el servidor puede rechazar una invitación. Se enumeran para que la
 * pantalla pueda decir QUÉ ha pasado en vez de "algo ha ido mal": los cuatro casos tienen
 * salidas distintas y confundirlos deja al entrenador sin saber qué hacer.
 */
export const InvitationErrorCodeSchema = z.enum([
  /** El identificador no es ni un email válido ni un handle conocido. */
  'not_found',
  /** Ya le has mandado una y sigue sin contestar. */
  'already_invited',
  /** Ya entrena contigo (o ya está en ese grupo). */
  'already_member',
  /** Se ha invitado a uno mismo. */
  'self',
]);
export type InvitationErrorCode = z.infer<typeof InvitationErrorCodeSchema>;

export const InvitationErrorSchema = z
  .object({ code: InvitationErrorCodeSchema, message: z.string().optional() })
  .strict();

/** Error tipado de la invitación: lo lanza el contrato y lo traduce la pantalla. */
export class AthleteInvitationError extends Error {
  readonly code: InvitationErrorCode;

  constructor(code: InvitationErrorCode, message?: string) {
    super(message ?? code);
    this.name = 'AthleteInvitationError';
    this.code = code;
  }
}

/**
 * POST athletes/invitations → la invitación creada, ya con forma de solicitud enviada.
 *
 * Un 409/422 con cuerpo tipado se traduce a `AthleteInvitationError` para que la vista
 * pueda decidir el mensaje. Cualquier otro fallo sube tal cual: un 500 no es "ya le has
 * invitado", y taparlo con un texto amable esconde una caída del servidor.
 */
export async function sendAthleteInvitation(draft: AthleteInvitationDraftInput) {
  const body = AthleteInvitationDraftSchema.parse(draft);
  const response = await apiClient
    .post('athletes/invitations', { json: body, throwHttpErrors: false })
    .catch((error: unknown) => {
      throw error;
    });

  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    const parsed = InvitationErrorSchema.safeParse(payload);
    if (parsed.success) throw new AthleteInvitationError(parsed.data.code, parsed.data.message);
    throw new Error(`athletes/invitations respondió ${response.status}`);
  }

  return AthleteRequestSchema.parse(await response.json());
}

// ─── Ciclo de vida de la invitación ENVIADA ─────────────────────────
//
// ⚠️ LO QUE FALTABA, Y ERA UNA ASIMETRÍA. Las invitaciones a coaches
// (`planning/my-coaches`) y a miembros del equipo (`planning/my-team`) SÍ tienen
// caducidad, reenvío y cancelación desde el primer día. Las invitaciones a deportistas no
// tenían ninguna de las tres: una vez enviada, se quedaba pendiente para siempre y no
// había forma de retirarla. Aquí se declaran las dos que faltan.

/**
 * POST athletes/invitations/{id}/resend → nueva fecha de caducidad.
 *
 * ⚠️ BACKEND: 409 si la invitación ya fue aceptada o rechazada — reenviar algo que ya se
 * contestó volvería a preguntar por una decisión que ya se tomó.
 */
export const ResendInvitationResponseSchema = z
  .object({
    createdAtUtc: z.string().datetime({ offset: true }),
    expiresAtUtc: z.string().datetime({ offset: true }).nullable(),
  })
  .strict();
export type ResendInvitationResponse = z.infer<typeof ResendInvitationResponseSchema>;

export async function resendAthleteInvitation(
  invitationId: string,
): Promise<ResendInvitationResponse> {
  const response = await apiClient.post(`athletes/invitations/${invitationId}/resend`).json();
  return ResendInvitationResponseSchema.parse(response);
}

/**
 * DELETE athletes/invitations/{id} → 204. CANCELAR una invitación que sigue pendiente.
 *
 * Es la salida que faltaba: quien se equivoca de correo no tenía forma de retirar la
 * invitación, y quedaba una petición viva a nombre de un desconocido.
 *
 * ⚠️ BACKEND: 409 si ya fue aceptada. Una invitación aceptada no se cancela — lo que se
 * termina entonces es la RELACIÓN, y eso revoca su concesión de acceso
 * (`DELETE access/grants/{id}`), que es una operación distinta y con otras consecuencias.
 */
export async function cancelAthleteInvitation(invitationId: string): Promise<void> {
  await apiClient.delete(`athletes/invitations/${invitationId}`);
}
