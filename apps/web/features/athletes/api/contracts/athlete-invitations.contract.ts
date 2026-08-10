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
    /** Nota para quien la recibe. Vacío se manda como `null`, no como cadena vacía. */
    message: z.string().max(500).nullable().default(null),
  })
  .strict();
export type AthleteInvitationDraft = z.infer<typeof AthleteInvitationDraftSchema>;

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
export async function sendAthleteInvitation(draft: AthleteInvitationDraft) {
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
