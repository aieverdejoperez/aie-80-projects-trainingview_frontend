// API contract — KYC del coach (R005.C004 upload · C005 processing · C006 verified).
//
// TODO(Pedro): backend transport-only stub (branch TV-NNN_MOCK_FRONTEND) per CLAUDE.md §4.
//   El KYC real corre sobre Stripe Identity y es un DOMINIO APARTE del onboarding
//   (no es un `responses` step). Estos endpoints aún NO existen en el backend
//   (revisado: backend/src/Apps/AppApi/Endpoints/UserProfile/OnboardingEndpoints.cs
//   solo expone progress/step/skip/complete/sport-questionnaire). El contrato Zod +
//   el mock MSW son la spec ejecutable: la app funciona ya con NEXT_PUBLIC_MOCK_API=true
//   y Pedro implementa la transport real contra esta forma (request + response + error).
//
//   Forma esperada del backend real:
//     POST /onboarding/kyc/submit  → KycStatusView  (RequireAuthorization)
//     GET  /onboarding/kyc/status  → KycStatusView
//   `KycStatusView` = estado del proceso Stripe Identity del coach actual.

import { z } from 'zod';

import { normalizeApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';

// Documento que el coach sube (referencia subida — el binario va por separado a
// storage; aquí solo persistimos la referencia + tipo, como hará Stripe Identity).
export const KycDocumentSchema = z
  .object({
    kind: z.enum(['identity', 'activity_proof']),
    file_name: z.string().trim().min(1).max(200),
    size_bytes: z.number().int().min(0).max(10_000_000),
  })
  .strict();
export type KycDocument = z.infer<typeof KycDocumentSchema>;

export const KycSubmitRequestSchema = z
  .object({
    documents: z.array(KycDocumentSchema).min(1).max(6),
  })
  .strict();
export type KycSubmitRequest = z.infer<typeof KycSubmitRequestSchema>;

export const KycStatusSchema = z.enum(['not_started', 'processing', 'verified', 'rejected']);
export type KycStatus = z.infer<typeof KycStatusSchema>;

export const KycStatusViewSchema = z
  .object({
    status: KycStatusSchema,
    // Identificador del proceso Stripe Identity (acct/vs_… en real). Mock: estable.
    session_id: z.string().min(1),
    // Presentes cuando status === 'verified'.
    certificate_id: z.string().nullable(),
    verified_at: z.string().nullable(),
    valid_until: z.string().nullable(),
    estimated_hours: z.number().int().min(0).max(168),
  })
  .strict();
export type KycStatusView = z.infer<typeof KycStatusViewSchema>;

/** POST /onboarding/kyc/submit — envía los documentos a verificación. */
export async function submitKyc(body: KycSubmitRequest): Promise<KycStatusView> {
  const parsed = KycSubmitRequestSchema.parse(body);
  try {
    const response = await apiClient.post('onboarding/kyc/submit', { json: parsed }).json();
    return KycStatusViewSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}

/** GET /onboarding/kyc/status — estado actual del proceso KYC. */
export async function getKycStatus(): Promise<KycStatusView> {
  try {
    const response = await apiClient.get('onboarding/kyc/status').json();
    return KycStatusViewSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}
