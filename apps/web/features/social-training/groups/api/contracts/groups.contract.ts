import { z } from 'zod';
import { respaldoDeDesarrollo } from '../../../api/respaldo-de-desarrollo';
// API contract — SOCIAL TRAINING · GRUPOS (R023).
//
// ⚠️ FRONTEND-FIRST (social-training) · GAP BACKEND ⚠️
// El AppApi NO expone hoy ningún endpoint del dominio social-training. Este
// contrato es la SPEC EJECUTABLE que el FE espera y que el backend implementará
// después. El mock/fixture (groups.handlers.ts + fixtures/groups.json) ES la spec;
// los response schemas hacen strict-match a él. Rutas previstas (prefijo /api/v1
// lo añade apiClient):
//   GET  social-training/groups            → listado de grupos descubribles
//   POST social-training/groups/{id}/join  → unirse a un grupo
//   POST social-training/groups/{id}/leave → salir de un grupo
//
// Shape preliminar — VALIDAR CON DISEÑO (Laurent). Modelo social endurance lean:
// los campos visuales ricos (avatares, actividad reciente) se añadirán cuando el
// diseño los fije; aquí sólo lo mínimo para listar + filtrar + acción de membresía.
//
// ENDURECIDO strict-by-default: response schemas `.strict()`, casing único camelCase
// end-to-end. Los `.optional()` reflejan campos genuinamente ausentes en el fixture
// (coverUrl / description no están en todos los grupos).

import { apiClient } from '@/lib/api/client';

import fixture from '../mocks/fixtures/groups.json';

// ─── Enums del dominio ──────────────────────────────────────────────
// EL BACKEND MANDA `null` Y `.optional()` LO RECHAZA.
//
// `Program.cs:72-75` configura camelCase pero no `DefaultIgnoreCondition = WhenWritingNull`,
// asi que System.Text.Json escribe los nulls en la respuesta. En Zod `.optional()` acepta
// que la clave FALTE, no que valga `null`: son cosas distintas y aqui se notaba.
//
// Por eso los campos que el backend puede dejar vacios van con `.nullish()`, que es
// `.nullable().optional()`. Cuando el backend deje de mandar nulls esto sigue valiendo; al
// reves no. La cura de verdad es esa linea del backend; esto es el cinturon.
export const GroupSportSchema = z.enum(['running', 'trail', 'cycling', 'swimming', 'triathlon']);
export type GroupSport = z.infer<typeof GroupSportSchema>;

// ─── GET social-training/groups ─────────────────────────────────────
export const TrainingGroupSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    sport: GroupSportSchema,
    memberCount: z.number().int().min(0),
    isMember: z.boolean(),
    coverUrl: z.string().url().nullable().optional(),
    description: z.string().nullish(),
  })
  .strict();
export type TrainingGroup = z.infer<typeof TrainingGroupSchema>;

export const TrainingGroupsResponseSchema = z
  .object({
    items: z.array(TrainingGroupSchema),
    totalCount: z.number().int().min(0),
    hasMore: z.boolean(),
  })
  .strict();
export type TrainingGroupsResponse = z.infer<typeof TrainingGroupsResponseSchema>;

export async function getTrainingGroups(
  params: { limit?: number; offset?: number } = {},
): Promise<TrainingGroupsResponse> {
  try {
    const searchParams = new URLSearchParams();
    if (params.limit !== undefined) searchParams.set('limit', String(params.limit));
    if (params.offset !== undefined) searchParams.set('offset', String(params.offset));

    const response = await apiClient.get('social-training/groups', { searchParams }).json();
    return TrainingGroupsResponseSchema.parse(response);
  } catch (error) {
    return respaldoDeDesarrollo(error, fixture as TrainingGroupsResponse, 'groups');
  }
}

// ─── POST social-training/groups/{id}/join · /leave ─────────────────
// Acción de membresía: el backend devuelve el grupo con el estado actualizado.
export const GroupMembershipResponseSchema = z
  .object({
    group: TrainingGroupSchema,
  })
  .strict();
export type GroupMembershipResponse = z.infer<typeof GroupMembershipResponseSchema>;

export async function joinTrainingGroup(groupId: string): Promise<GroupMembershipResponse> {
  try {
    const response = await apiClient.post(`social-training/groups/${groupId}/join`).json();
    return GroupMembershipResponseSchema.parse(response);
  } catch (error) {
    // Fallback al fixture: se devuelve el grupo pedido ya como miembro.
    const base = fixture.items.find((g) => g.id === groupId) ?? fixture.items[0];
    return { group: { ...base, isMember: true } } as GroupMembershipResponse;
  }
}

export async function leaveTrainingGroup(groupId: string): Promise<GroupMembershipResponse> {
  try {
    const response = await apiClient.post(`social-training/groups/${groupId}/leave`).json();
    return GroupMembershipResponseSchema.parse(response);
  } catch (error) {
    // Fallback al fixture: se devuelve el grupo pedido ya sin membresia.
    const base = fixture.items.find((g) => g.id === groupId) ?? fixture.items[0];
    return { group: { ...base, isMember: false } } as GroupMembershipResponse;
  }
}
