// API contract — GET train-link/contracts
// Marketplace de coaching: contratos activos entre coach y atleta.
//
// FRONTEND-FIRST: el backend (AppApi) NO expone esta ruta. El contrato Zod
// (.strict()) + el mock MSW SON la spec ejecutable (doctrina API-ready §6).
//
// ⚠️ SHAPE PRELIMINAR — validar con diseño (Laurent) antes de wirear UI real.
// Campos derivados de la pantalla R038 (contratos). Dinero SIEMPRE en *Cents
// (int) + currency ISO-4217 length(3); fechas en ISO-8601 UTC (offset Z).
//
// NOTA: "contract" aquí es el DOMINIO (acuerdo coach↔atleta), no confundir con
// los contratos Zod de transporte. Por eso el sub-feature se llama `contracts`.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

export const CoachingContractStatusSchema = z.enum(['active', 'paused', 'ended']);
export type CoachingContractStatus = z.infer<typeof CoachingContractStatusSchema>;

export const CoachingContractSchema = z
  .object({
    id: z.string().min(1),
    coachId: z.string().min(1),
    athleteId: z.string().min(1),
    status: CoachingContractStatusSchema,
    startAtUtc: z.string().datetime({ offset: true }),
    /** Fin del contrato; ausente mientras siga vigente. */
    endAtUtc: z.string().datetime({ offset: true }).optional(),
    /** Cuota mensual en céntimos de la divisa (int). */
    monthlyCents: z.number().int().min(0),
    /** ISO-4217, p.ej. "EUR". */
    currency: z.string().length(3),
  })
  .strict();
export type CoachingContract = z.infer<typeof CoachingContractSchema>;

export const ContractsResponseSchema = z
  .object({
    contracts: z.array(CoachingContractSchema),
  })
  .strict();
export type ContractsResponse = z.infer<typeof ContractsResponseSchema>;

/** GET train-link/contracts — contratos de coaching del usuario. */
export async function getContracts(): Promise<ContractsResponse> {
  const response = await apiClient.get('train-link/contracts').json();
  return ContractsResponseSchema.parse(response);
}
