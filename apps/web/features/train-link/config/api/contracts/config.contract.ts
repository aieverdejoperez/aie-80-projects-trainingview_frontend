// API contract — train-link/config (GET leer · PATCH actualizar)
// Marketplace de coaching: ajustes del coach (disponibilidad, tarifa, auto-accept).
//
// FRONTEND-FIRST: el backend (AppApi) NO expone estas rutas. El contrato Zod
// (.strict()) + el mock MSW SON la spec ejecutable (doctrina API-ready §6).
//
// ⚠️ SHAPE PRELIMINAR — validar con diseño (Laurent) antes de wirear UI real.
// Campos derivados de la pantalla R041 (config). Dinero SIEMPRE en *Cents (int)
// + currency ISO-4217 length(3).

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

export const TrainLinkConfigSchema = z
  .object({
    /** El coach acepta nuevos clientes (visible en el marketplace). */
    acceptingClients: z.boolean(),
    /** Tarifa por hora en céntimos de la divisa (int). */
    hourlyRateCents: z.number().int().min(0),
    /** ISO-4217, p.ej. "EUR". */
    currency: z.string().length(3),
    sports: z.array(z.string().min(1)),
    /** Aceptar propuestas automáticamente sin revisión manual. */
    autoAcceptProposals: z.boolean(),
  })
  .strict();
export type TrainLinkConfig = z.infer<typeof TrainLinkConfigSchema>;

export const TrainLinkConfigResponseSchema = TrainLinkConfigSchema;
export type TrainLinkConfigResponse = z.infer<typeof TrainLinkConfigResponseSchema>;

/** GET train-link/config — ajustes del marketplace del coach. */
export async function getTrainLinkConfig(): Promise<TrainLinkConfigResponse> {
  const response = await apiClient.get('train-link/config').json();
  return TrainLinkConfigResponseSchema.parse(response);
}

// ── PATCH train-link/config — actualización parcial ──────────────────────────
export const UpdateTrainLinkConfigRequestSchema = TrainLinkConfigSchema.partial().strict();
export type UpdateTrainLinkConfigRequest = z.infer<typeof UpdateTrainLinkConfigRequestSchema>;

export const UpdateTrainLinkConfigResponseSchema = TrainLinkConfigSchema;
export type UpdateTrainLinkConfigResponse = z.infer<typeof UpdateTrainLinkConfigResponseSchema>;

/**
 * PATCH train-link/config — actualiza (parcialmente) los ajustes del coach.
 * Valida el body out-bound y parsea la config resultante strict.
 */
export async function patchTrainLinkConfig(
  body: UpdateTrainLinkConfigRequest,
): Promise<UpdateTrainLinkConfigResponse> {
  const parsed = UpdateTrainLinkConfigRequestSchema.parse(body);
  const response = await apiClient.patch('train-link/config', { json: parsed }).json();
  return UpdateTrainLinkConfigResponseSchema.parse(response);
}
