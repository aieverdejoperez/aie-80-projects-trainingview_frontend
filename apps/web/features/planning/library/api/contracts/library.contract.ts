// API contract — BIBLIOTECA DE PLANIFICACIÓN (R017 · biblioteca de actividades/sesiones).
//
// ⚠️ FRONTEND-FIRST (TV-699) · GAP BACKEND ⚠️
// El AppApi NO expone hoy ningún endpoint de biblioteca reutilizable. Sólo existen
// los de activities (configure / schedule / calendar):
//   backend/src/apps/webApi/Endpoints/TrainingSession/ActivityEndpoints.cs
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

// ─── SESIÓN de biblioteca (detalle) ────────────────────────────────
// FRONTEND-FIRST igual que el listado: esta es la spec ejecutable de lo que la pantalla
// de Biblioteca (Figma 18879:26680) necesita para pintar una sesión reutilizable con su
// detalle — actividades, transiciones y reparto de zonas. Ver `docs/BACKEND_GAPS.md` § G10:
// mientras no exista el endpoint, MSW sirve el fixture y ESTE contrato es lo que hay que
// implementar. Los agregados de la columna derecha (tiempo en zona, reparto por deporte,
// carga total) NO viajan: se derivan de las actividades, para que no puedan contradecirse.

/** Minutos en una zona de intensidad. `zone` es la etiqueta canónica Z1…Z5. */
export const LibraryZoneSliceSchema = z
  .object({
    zone: z.enum(['Z1', 'Z2', 'Z3', 'Z4', 'Z5']),
    minutes: z.number().min(0),
  })
  .strict();
export type LibraryZoneSlice = z.infer<typeof LibraryZoneSliceSchema>;

// ─── ÁRBOL DE TRABAJO de una actividad ─────────────────────────────
// Figma 19520:16 (detalle) y 19524:5 (colapsado). Una actividad no es una lista plana de
// series: es un ÁRBOL de bloques que se repiten. "2× ( 2× ( 4×100m + 100m ) + 300m + 2×300m )"
// no se puede escribir con un array de pasos sin perder qué repite a qué — y perder eso es
// perder la sesión. Por eso el nodo es recursivo: un `block` repite a sus hijos, un `set` es
// la hoja que se lee.

/** Zona con subzona opcional (Z2A, Z2B…). El color sale del dígito; la letra sólo matiza. */
export const LibraryZoneCodeSchema = z.string().regex(/^Z[1-5][A-C]?$/);

/**
 * Los campos de una línea de trabajo. Orden de lectura del Figma:
 * `cantidad · técnica · zona · descanso`. Lo numérico (`distanceM`, `durationSec`) no se
 * pinta en la línea: sirve para que el total del bloque salga de sus propias filas.
 */
const workLineFields = {
  /** Cantidad, ya rotulada: "4×100m", "100m", o el rango de repes "1º-2º". */
  amount: z.string().min(1),
  /** Técnica o matiz: "Pull - Palas", "50m Crol/50m Esp.", "Suave". */
  note: z.string().optional(),
  zone: LibraryZoneCodeSchema.optional(),
  /** Descanso ya rotulado, p. ej. `d./20"`. */
  rest: z.string().optional(),
  distanceM: z.number().int().min(0).optional(),
  durationSec: z.number().int().min(0).optional(),
  /** Ritmo ya formateado por el backend, p. ej. "1'40/100m". */
  pace: z.string().optional(),
  hrRange: z.string().optional(),
  loadShare: z.number().min(0).optional(),
  rpe: z.number().min(0).max(10).optional(),
};

/** Variante de una serie: "las repes 1ª-2ª van así, las 3ª-4ª asá". */
export const LibraryWorkLineSchema = z
  .object({ id: z.string().min(1), ...workLineFields })
  .strict();
export type LibraryWorkLine = z.infer<typeof LibraryWorkLineSchema>;

/** Hoja del árbol: una serie, con sus variantes por repetición si las tiene. */
export const LibraryWorkSetSchema = z
  .object({
    id: z.string().min(1),
    type: z.literal('set'),
    ...workLineFields,
    variants: z.array(LibraryWorkLineSchema),
  })
  .strict();
export type LibraryWorkSet = z.infer<typeof LibraryWorkSetSchema>;

/** Bloque: repite a sus hijos `repeat` veces con `rest` entre vueltas. */
export interface LibraryWorkBlock {
  id: string;
  type: 'block';
  /** Nº de vueltas. Ausente = no repite (el bloque sólo agrupa). */
  repeat?: number;
  /** Descanso entre vueltas, ya rotulado (`d./3'`). */
  rest?: string;
  children: LibraryWorkNode[];
}

export type LibraryWorkNode = LibraryWorkSet | LibraryWorkBlock;

export const LibraryWorkBlockSchema: z.ZodType<LibraryWorkBlock> = z.lazy(() =>
  z
    .object({
      id: z.string().min(1),
      type: z.literal('block'),
      repeat: z.number().int().min(1).optional(),
      rest: z.string().optional(),
      children: z.array(LibraryWorkNodeSchema),
    })
    .strict(),
);

export const LibraryWorkNodeSchema: z.ZodType<LibraryWorkNode> = z.lazy(() =>
  z.union([LibraryWorkSetSchema, LibraryWorkBlockSchema]),
);

/** Una actividad de la sesión: un deporte con su bloque de trabajo. */
export const LibraryActivitySchema = z
  .object({
    id: z.string().min(1),
    /** Código del catálogo de deportes. Nunca una etiqueta traducida. */
    sport: z.string().min(1),
    distanceM: z.number().int().min(0).optional(),
    durationMin: z.number().min(0),
    pace: z.string().optional(),
    hrRange: z.string().optional(),
    neuromuscular: z.number().min(0).optional(),
    cardiovascular: z.number().min(0).optional(),
    metabolic: z.number().min(0).optional(),
    loadShare: z.number().min(0).optional(),
    series: z.string().optional(),
    rest: z.string().optional(),
    rpe: z.number().min(0).max(10).optional(),
    /** Reparto de la actividad por zona: pinta la barra de intensidad. */
    zones: z.array(LibraryZoneSliceSchema),
    /** Rótulo de progresión, p. ej. "Progresivo Z2→Z3". */
    progression: z.string().optional(),
    /** Árbol de bloques de la actividad. Vacío = actividad continua, sin estructura. */
    work: z.array(LibraryWorkNodeSchema),
  })
  .strict();
export type LibraryActivity = z.infer<typeof LibraryActivitySchema>;

/** Transición entre dos actividades (triatlón / brick). */
export const LibraryTransitionSchema = z
  .object({
    id: z.string().min(1),
    /** Va DESPUÉS de esta actividad. */
    afterActivityId: z.string().min(1),
    minutes: z.number().min(0),
    label: z.string().min(1),
  })
  .strict();
export type LibraryTransition = z.infer<typeof LibraryTransitionSchema>;

export const LibrarySessionSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    /** Quién la puede usar: sólo yo o todo el equipo. */
    scope: z.enum(['own', 'team']),
    /** Etiqueta de forma de la sesión (p. ej. "Brick"); ausente si no aplica. */
    shape: z.string().optional(),
    activities: z.array(LibraryActivitySchema).min(1),
    transitions: z.array(LibraryTransitionSchema),
    updatedAtUtc: z.string().datetime({ offset: true }),
  })
  .strict();
export type LibrarySession = z.infer<typeof LibrarySessionSchema>;

export const LibrarySessionsResponseSchema = z
  .object({ sessions: z.array(LibrarySessionSchema) })
  .strict();
export type LibrarySessionsResponse = z.infer<typeof LibrarySessionsResponseSchema>;

/** GET planning/library/sessions → sesiones reutilizables con su detalle. */
export async function getLibrarySessions(): Promise<LibrarySessionsResponse> {
  const response = await apiClient.get('planning/library/sessions').json();
  return LibrarySessionsResponseSchema.parse(response);
}

/** GET planning/library → biblioteca de elementos reutilizables. */
export async function getLibrary(params?: LibraryParams): Promise<LibraryResponse> {
  const searchParams: Record<string, string> = {};
  if (params?.q) searchParams.q = params.q;
  if (params?.kind) searchParams.kind = params.kind;

  const response = await apiClient.get('planning/library', { searchParams }).json();
  return LibraryResponseSchema.parse(response);
}

export const SaveLibrarySessionRequestSchema = z
  .object({
    sourceSessionId: z.string().uuid(),
    name: z.string().min(1),
    scope: z.enum(['own', 'team']).optional(),
  })
  .strict();
export type SaveLibrarySessionRequest = z.infer<typeof SaveLibrarySessionRequestSchema>;

/** POST planning/library/sessions → guarda una sesión en la biblioteca. */
export async function saveLibrarySession(
  request: SaveLibrarySessionRequest,
): Promise<LibrarySession> {
  const payload = SaveLibrarySessionRequestSchema.parse(request);
  const response = await apiClient.post('planning/library/sessions', { json: payload }).json();
  return LibrarySessionSchema.parse(response);
}
