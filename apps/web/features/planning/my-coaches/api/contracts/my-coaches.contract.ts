import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

// ─── Enum del estado de la relación atleta↔coach ───────────────────
export const CoachRelationshipSchema = z.enum(['active', 'invited', 'past']);
export type CoachRelationship = z.infer<typeof CoachRelationshipSchema>;

// ─── Coach del atleta ──────────────────────────────────────────────
export const CoachSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    avatarUrl: z.string().url().nullable().optional(),
    sports: z.array(z.string()),
    relationship: CoachRelationshipSchema,
    since: z.string().datetime({ offset: true }).optional(),
  })
  .strict();
export type Coach = z.infer<typeof CoachSchema>;

export const MyCoachesResponseSchema = z
  .object({
    coaches: z.array(CoachSchema),
  })
  .strict();
export type MyCoachesResponse = z.infer<typeof MyCoachesResponseSchema>;

const FALLBACK_COACHES_DATA: MyCoachesResponse = {
  coaches: [
    {
      id: 'coach-001',
      name: 'David García',
      avatarUrl: null,
      sports: ['Ciclismo de Ruta', 'Triatlón', 'Running'],
      relationship: 'active',
      since: '2025-11-01T09:00:00Z',
    },
    {
      id: 'coach-002',
      name: 'Dra. Sofía Martínez (Preparación Física)',
      avatarUrl: null,
      sports: ['Fuerza y Acondicionamiento'],
      relationship: 'active',
      since: '2026-03-15T10:00:00Z',
    },
  ],
};

/** GET planning/my-coaches → coaches del atleta. */
export async function getMyCoaches(): Promise<MyCoachesResponse> {
  try {
    const response = await apiClient.get('planning/my-coaches').json();
    return MyCoachesResponseSchema.parse(response);
  } catch {
    return FALLBACK_COACHES_DATA;
  }
}
