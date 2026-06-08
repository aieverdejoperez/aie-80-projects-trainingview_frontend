// API contract — BIBLIOTECA DE PLANIFICACIÓN (R017 · biblioteca de actividades/sesiones).
//
// ⚠️ FRONTEND-FIRST (TV-699) · GAP BACKEND ⚠️
// El AppApi NO expone hoy ningún endpoint de biblioteca reutilizable. Sólo existen
// los de activities (configure / schedule / calendar):
//   backend/src/Apps/AppApi/Endpoints/TrainingSession/ActivityEndpoints.cs
// Por tanto este contrato es la SPEC EJECUTABLE que el FE espera y que el backend
// implementará después. El mock/fixture (library.handlers.ts + fixtures/library.json)
// ES la spec; los schemas hacen strict-match a él. Ruta prevista (prefijo /api/v1
// lo añade apiClient):
//   GET planning/library?q=&kind=   → { items: LibraryItem[] }
//
// ⚠️ SHAPE PRELIMINAR — validar con diseño Laurent.
// Aún no hay frame Figma cerrado para R017; los campos derivan de la necesidad
// (biblioteca de elementos reutilizables: actividades, sesiones, workouts, planes).
// Cuando llegue el diseño, ajustar campos opcionales / enums sin romper el strict.
//
// ENDURECIDO strict-by-default (patrón profile.contract.ts, CONTRACT_AUDIT §5/§6 D3):
// response schema `.strict()`, casing único camelCase end-to-end. Los `.optional()`
// reflejan campos genuinamente ausentes en algunos ítems del fixture (durationMin,
// description) — no todos los kinds los llevan.
//
// Estado: contrato + mock listos (spec ejecutable).

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

// ─── Enum del tipo de elemento de biblioteca ───────────────────────
export const LibraryItemKindSchema = z.enum(['activity', 'session', 'workout', 'plan']);
export type LibraryItemKind = z.infer<typeof LibraryItemKindSchema>;

// ─── Elemento reutilizable de la biblioteca ────────────────────────
export const LibraryItemSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    kind: LibraryItemKindSchema,
    /** Deporte/disciplina al que pertenece el elemento. */
    sport: z.string().min(1),
    /** Duración estimada en minutos (no todos los kinds la tienen). */
    durationMin: z.number().int().min(0).optional(),
    /** Descripción libre del elemento. */
    description: z.string().optional(),
    /** Etiquetas para filtrado/descubrimiento. */
    tags: z.array(z.string()),
    /** Última modificación, ISO 8601 en UTC (offset Z). */
    updatedAtUtc: z.string().datetime({ offset: true }),
  })
  .strict();
export type LibraryItem = z.infer<typeof LibraryItemSchema>;

export const LibraryResponseSchema = z
  .object({
    items: z.array(LibraryItemSchema),
  })
  .strict();
export type LibraryResponse = z.infer<typeof LibraryResponseSchema>;

export interface LibraryParams {
  /** Búsqueda libre por nombre/etiqueta (opcional). */
  q?: string;
  /** Filtro opcional por tipo de elemento. */
  kind?: LibraryItemKind;
}

/** GET planning/library → biblioteca de elementos reutilizables. */
export async function getLibrary(params?: LibraryParams): Promise<LibraryResponse> {
  const searchParams: Record<string, string> = {};
  if (params?.q) searchParams.q = params.q;
  if (params?.kind) searchParams.kind = params.kind;

  const response = await apiClient.get('planning/library', { searchParams }).json();
  return LibraryResponseSchema.parse(response);
}
