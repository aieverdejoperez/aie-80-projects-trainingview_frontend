// API contract — GET train-link/network
// Marketplace de coaching: descubrir coaches disponibles para contratar.
//
// FRONTEND-FIRST: el backend (AppApi) NO expone esta ruta. El contrato Zod
// (.strict()) + el mock MSW SON la spec ejecutable (doctrina API-ready §6).
//
// ⚠️ SHAPE PRELIMINAR — validar con diseño (Laurent) antes de wirear UI real.
// Los campos reflejan la pantalla R036 (descubrir coaches); pueden afinarse al
// cerrar el diseño. Dinero SIEMPRE en *Cents (int) + currency ISO-4217 length(3).

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

export const CoachCardSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    avatarUrl: z.string().url().nullable().optional(),
    sports: z.array(z.string().min(1)),
    /** Valoración media 0–5 (un decimal en el wire). */
    rating: z.number().min(0).max(5),
    reviewCount: z.number().int().min(0),
    /** Tarifa por hora en céntimos de la divisa (int, nunca float de dinero). */
    hourlyRateCents: z.number().int().min(0),
    /** ISO-4217, p.ej. "EUR". */
    currency: z.string().length(3),
    verified: z.boolean(),
    bio: z.string().optional(),
  })
  .strict();
export type CoachCard = z.infer<typeof CoachCardSchema>;

export const NetworkResponseSchema = z
  .object({
    coaches: z.array(CoachCardSchema),
  })
  .strict();
export type NetworkResponse = z.infer<typeof NetworkResponseSchema>;

/**
 * GET train-link/network — lista de coaches descubribles del marketplace.
 * Parsea la respuesta con el schema strict.
 */
export async function getNetwork(): Promise<NetworkResponse> {
  const response = await apiClient.get('train-link/network').json();
  return NetworkResponseSchema.parse(response);
}
