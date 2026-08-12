// API contract — invitación del primer deportista del coach (R005.C009).
//
// TODO(Pedro): backend transport-only stub (branch TV-NNN_MOCK_FRONTEND) per CLAUDE.md §4.
//   Dominio aparte del onboarding `responses`. Aún NO existe en el backend
//   (revisado en OnboardingEndpoints.cs). El contrato Zod + mock MSW son la spec
//   ejecutable; la app funciona con NEXT_PUBLIC_MOCK_API=true y Pedro implementa la
//   transport real contra esta forma (request + response + error).
//
//   Forma esperada del backend real:
//     POST /onboarding/coach/invite-link  → CoachInviteLinkView   (genera enlace + QR)
//     POST /onboarding/coach/invite-email → { sent: true }        (envía invitación)

import { z } from 'zod';

import { normalizeApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';

export const CoachInviteLinkViewSchema = z
  .object({
    // URL pública de invitación. Resuelve contra la landing de token de
    // `features/invitations`, que es la pantalla que el enlace necesita para no morir en un
    // 404 (antes apuntaba a un `/inv/{code}` que no existía en la aplicación).
    invite_url: z.string().url(),
    code: z.string().min(4).max(40),
    // Data-URL o ruta del QR generado.
    qr_data_url: z.string().min(1),
    expires_at: z.string().min(1),
    accepted_count: z.number().int().min(0),
  })
  .strict();
export type CoachInviteLinkView = z.infer<typeof CoachInviteLinkViewSchema>;

export const CoachInviteEmailRequestSchema = z
  .object({
    email: z.string().email(),
  })
  .strict();
export type CoachInviteEmailRequest = z.infer<typeof CoachInviteEmailRequestSchema>;

export const CoachInviteEmailResponseSchema = z.object({ sent: z.literal(true) }).strict();
export type CoachInviteEmailResponse = z.infer<typeof CoachInviteEmailResponseSchema>;

/** POST /onboarding/coach/invite-link — genera (o recupera) el enlace + QR del coach. */
export async function createCoachInviteLink(): Promise<CoachInviteLinkView> {
  try {
    const response = await apiClient.post('onboarding/coach/invite-link').json();
    return CoachInviteLinkViewSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}

/** POST /onboarding/coach/invite-email — envía la invitación a un email concreto. */
export async function sendCoachInviteEmail(
  body: CoachInviteEmailRequest,
): Promise<CoachInviteEmailResponse> {
  const parsed = CoachInviteEmailRequestSchema.parse(body);
  try {
    const response = await apiClient.post('onboarding/coach/invite-email', { json: parsed }).json();
    return CoachInviteEmailResponseSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}
