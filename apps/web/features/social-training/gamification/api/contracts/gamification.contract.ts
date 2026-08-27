import { z } from 'zod';
import { respaldoDeDesarrollo } from '../../../api/respaldo-de-desarrollo';
// API contract — SOCIAL TRAINING · GAMIFICACIÓN (R027).
//
// ⚠️ FRONTEND-FIRST (social-training) · GAP BACKEND ⚠️
// El AppApi NO expone hoy ningún endpoint del dominio social-training. Este
// contrato es la SPEC EJECUTABLE que el FE espera y que el backend implementará
// después. El mock/fixture (gamification.handlers.ts + fixtures/gamification.json)
// ES la spec; el response schema hace strict-match a él. Ruta prevista (prefijo
// /api/v1 lo añade apiClient):
//   GET social-training/gamification → resumen de progreso del usuario
//
// Shape preliminar — VALIDAR CON DISEÑO (Laurent). Modelo social endurance lean:
// nivel + XP + insignias + racha; es una pantalla de lectura (sin mutaciones). El
// avance se deriva de la actividad del usuario en el backend.
//
// ENDURECIDO strict-by-default: response schema `.strict()`, casing único camelCase
// end-to-end. `rank` y los campos de insignia (iconUrl / earnedAtUtc) son
// `.optional()` (rank puede no estar calculado; insignias no ganadas no llevan fecha).

import { apiClient } from '@/lib/api/client';

import fixture from '../mocks/fixtures/gamification.json';

// ─── Insignia ───────────────────────────────────────────────────────
export const GamificationBadgeSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    iconUrl: z.string().url().nullable().optional(),
    /** Fecha de obtención; ausente si la insignia aún no se ha ganado. */
    earnedAtUtc: z.string().datetime({ offset: true }).optional(),
  })
  .strict();
export type GamificationBadge = z.infer<typeof GamificationBadgeSchema>;

// ─── GET social-training/gamification ───────────────────────────────
export const GamificationSummaryResponseSchema = z
  .object({
    level: z.number().int().min(0),
    xp: z.number().int().min(0),
    /**
     * XP que falta para el siguiente nivel.
     *
     * `.nullish()` y no requerido porque el backend NO LO MANDA: su respuesta
     * (`SocialTrainingEndpoints.cs:26-34`) trae `level, xp, badges, streakDays, rank` y
     * nada mas. Exigirlo hacia que el `.parse()` lanzara SIEMPRE, y con el respaldo
     * silencioso que habia, esta pantalla llevaba desde el primer dia sirviendo el
     * fixture — en beta tambien, sin que saltara nada.
     */
    xpToNext: z.number().int().min(0).nullish(),
    badges: z.array(GamificationBadgeSchema),
    streakDays: z.number().int().min(0),
    /** Posición en el ranking social; opcional si no está calculada. */
    rank: z.number().int().min(1).optional(),
  })
  .strict();
export type GamificationSummaryResponse = z.infer<typeof GamificationSummaryResponseSchema>;

export async function getGamificationSummary(): Promise<GamificationSummaryResponse> {
  try {
    const response = await apiClient.get('social-training/gamification').json();
    return GamificationSummaryResponseSchema.parse(response);
  } catch (error) {
    return respaldoDeDesarrollo(error, fixture as GamificationSummaryResponse, 'gamification');
  }
}
