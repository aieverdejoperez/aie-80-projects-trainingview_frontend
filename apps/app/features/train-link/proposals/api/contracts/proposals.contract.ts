// API contract — train-link/proposals (GET listado · POST crear · PATCH responder)
// Marketplace de coaching: propuestas de servicio entre coach y atleta.
//
// FRONTEND-FIRST: el backend (AppApi) NO expone estas rutas. El contrato Zod
// (.strict()) + el mock MSW SON la spec ejecutable (doctrina API-ready §6).
//
// ⚠️ SHAPE PRELIMINAR — validar con diseño (Laurent) antes de wirear UI real.
// Campos derivados de la pantalla R037 (propuestas). Dinero SIEMPRE en *Cents
// (int) + currency ISO-4217 length(3); fechas en ISO-8601 UTC (offset Z).

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

export const ProposalStatusSchema = z.enum(['sent', 'accepted', 'rejected', 'expired']);
export type ProposalStatus = z.infer<typeof ProposalStatusSchema>;

export const ProposalSchema = z
  .object({
    id: z.string().min(1),
    coachId: z.string().min(1),
    athleteId: z.string().min(1),
    status: ProposalStatusSchema,
    serviceName: z.string().min(1),
    /** Precio del servicio en céntimos de la divisa (int). */
    priceCents: z.number().int().min(0),
    /** ISO-4217, p.ej. "EUR". */
    currency: z.string().length(3),
    createdAtUtc: z.string().datetime({ offset: true }),
  })
  .strict();
export type Proposal = z.infer<typeof ProposalSchema>;

export const ProposalsResponseSchema = z
  .object({
    proposals: z.array(ProposalSchema),
  })
  .strict();
export type ProposalsResponse = z.infer<typeof ProposalsResponseSchema>;

/** GET train-link/proposals — propuestas del usuario (coach o atleta). */
export async function getProposals(): Promise<ProposalsResponse> {
  const response = await apiClient.get('train-link/proposals').json();
  return ProposalsResponseSchema.parse(response);
}

// ── POST train-link/proposals — crear propuesta ──────────────────────────────
export const CreateProposalRequestSchema = z
  .object({
    coachId: z.string().min(1),
    athleteId: z.string().min(1),
    serviceName: z.string().min(1),
    priceCents: z.number().int().min(0),
    currency: z.string().length(3),
  })
  .strict();
export type CreateProposalRequest = z.infer<typeof CreateProposalRequestSchema>;

/** Una propuesta recién creada nace en estado `sent`. */
export const CreateProposalResponseSchema = ProposalSchema;
export type CreateProposalResponse = z.infer<typeof CreateProposalResponseSchema>;

/**
 * POST train-link/proposals — crea una propuesta de servicio.
 * Valida el body out-bound y parsea la propuesta creada strict.
 */
export async function postProposal(body: CreateProposalRequest): Promise<CreateProposalResponse> {
  const parsed = CreateProposalRequestSchema.parse(body);
  const response = await apiClient.post('train-link/proposals', { json: parsed }).json();
  return CreateProposalResponseSchema.parse(response);
}

// ── PATCH train-link/proposals/{id} — aceptar / rechazar ─────────────────────
export const UpdateProposalRequestSchema = z
  .object({
    /** Acción del receptor sobre la propuesta. */
    status: z.enum(['accepted', 'rejected']),
  })
  .strict();
export type UpdateProposalRequest = z.infer<typeof UpdateProposalRequestSchema>;

export const UpdateProposalResponseSchema = ProposalSchema;
export type UpdateProposalResponse = z.infer<typeof UpdateProposalResponseSchema>;

/**
 * PATCH train-link/proposals/{id} — acepta o rechaza una propuesta.
 * Valida el body out-bound y parsea la propuesta actualizada strict.
 */
export async function patchProposal(
  id: string,
  body: UpdateProposalRequest,
): Promise<UpdateProposalResponse> {
  const parsed = UpdateProposalRequestSchema.parse(body);
  const response = await apiClient.patch(`train-link/proposals/${id}`, { json: parsed }).json();
  return UpdateProposalResponseSchema.parse(response);
}
