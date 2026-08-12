// Memoria por atleta (SIKU_LEARNING_SPEC.md §4 — F4): shape estricto del JSONB
// `athlete_memory.facts` + contrato de respuesta de GET /api/siku/memory.
//
// Principios duros (§4.1/§4.3 + guardrails F4):
// - Shape Zod ESTRICTO (.strict() en todos los niveles): ningún campo extra, ningún
//   texto libre sin acotar (todo fact tiene max length), nada de PII de terceros.
// - `restrictions` JAMÁS se infiere: solo entradas declaradas explícitamente por el
//   usuario (declared_by_user: literal true).
// - [Desviación documentada vs §4.1, ver §8 F4] `equipment` y `load_response` llevan
//   `seen`/`last_seen`: sin contador el umbral seen>=3 sería inaplicable a esas
//   categorías, y sin timestamp la retención de 12 meses (§4.3) tampoco.
//   `restrictions` lleva `declared_at` (el prompt de §4.2 muestra la fecha y la
//   retención necesita el timestamp).

import { z } from 'zod';

/** Fact acotado — nunca texto libre ilimitado (guardrail F4). */
const boundedFact = (maxLength: number) => z.string().min(1).max(maxLength);

export const MemoryPreferenceSchema = z
  .object({
    fact: boundedFact(120),
    confidence: z.number().min(0).max(1),
    seen: z.number().int().min(1),
    last_seen: z.string().datetime(),
  })
  .strict();
export type MemoryPreference = z.infer<typeof MemoryPreferenceSchema>;

export const MemoryEquipmentSchema = z
  .object({
    fact: boundedFact(60), // "no usa: pull boya (PB)", "piscina de 50m habitual"
    seen: z.number().int().min(1),
    last_seen: z.string().datetime(),
  })
  .strict();
export type MemoryEquipment = z.infer<typeof MemoryEquipmentSchema>;

export const MemoryLoadResponseSchema = z
  .object({
    fact: boundedFact(120), // "suele recortar el volumen de Z4 un ~20%"
    seen: z.number().int().min(1),
    last_seen: z.string().datetime(),
  })
  .strict();
export type MemoryLoadResponse = z.infer<typeof MemoryLoadResponseSchema>;

export const MemoryRestrictionSchema = z
  .object({
    fact: boundedFact(120),
    /** SOLO declarado explícitamente por el usuario — nunca inferido (§4.1). */
    declared_by_user: z.literal(true),
    declared_at: z.string().datetime(),
  })
  .strict();
export type MemoryRestriction = z.infer<typeof MemoryRestrictionSchema>;

export const AthleteMemoryFactsSchema = z
  .object({
    preferences: z.array(MemoryPreferenceSchema).max(15),
    equipment: z.array(MemoryEquipmentSchema).max(20),
    load_response: z.array(MemoryLoadResponseSchema).max(10),
    restrictions: z.array(MemoryRestrictionSchema).max(10),
  })
  .strict();
export type AthleteMemoryFacts = z.infer<typeof AthleteMemoryFactsSchema>;

export function emptyAthleteMemoryFacts(): AthleteMemoryFacts {
  return { preferences: [], equipment: [], load_response: [], restrictions: [] };
}

/**
 * Respuesta de GET /api/siku/memory (§4.3 transparencia): lo que SIKU sabe de mí,
 * legible. `schema_version` según la decisión §10.4 del LEARNING_SPEC (contratos
 * nuevos de /api/siku/* versionados). `enabled` refleja el gate DPIA
 * (SIKU_ATHLETE_MEMORY_ENABLED): leer/borrar lo propio funciona igual con el gate
 * apagado — es un derecho RGPD independiente de la captura.
 */
export const SikuMemoryResponseSchema = z
  .object({
    schema_version: z.literal('1'),
    enabled: z.boolean(),
    consent_at: z.string().datetime().nullable(),
    updated_at: z.string().datetime().nullable(),
    facts: AthleteMemoryFactsSchema,
  })
  .strict();
export type SikuMemoryResponse = z.infer<typeof SikuMemoryResponseSchema>;

/** Respuesta de DELETE /api/siku/memory (§4.3 borrado total inmediato, RGPD). */
export const SikuMemoryDeleteResponseSchema = z
  .object({
    schema_version: z.literal('1'),
    deleted: z.literal(true),
  })
  .strict();
export type SikuMemoryDeleteResponse = z.infer<typeof SikuMemoryDeleteResponseSchema>;
