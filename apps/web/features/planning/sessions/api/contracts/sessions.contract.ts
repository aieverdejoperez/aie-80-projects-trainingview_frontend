// API contract — TRAINING SESSIONS (detalle / listado / patch de una sesión de entrenamiento).
//
// ⚠️ FRONTEND-FIRST (TV-699) · GAP BACKEND ⚠️
// El AppApi NO expone hoy ningún endpoint de detalle/listado de sesiones de
// entrenamiento. Sólo existen los de activities (configure / schedule / calendar):
//   backend/src/apps/webApi/Endpoints/TrainingSession/ActivityEndpoints.cs
// Por tanto este contrato es la SPEC EJECUTABLE que el FE espera y que el backend
// implementará después. El mock/fixture (sessions.handlers.ts + fixtures/sessions.json)
// ES la spec; los schemas hacen strict-match a él. Rutas previstas (prefijo /api/v1
// lo añade apiClient):
//   GET   training-sessions/{id}   → detalle de una sesión editable
//   GET   training-sessions        → listado (cabeceras) de sesiones
//   PATCH training-sessions/{id}   → guardado parcial de la sesión editada
//
// ENDURECIDO strict-by-default (patrón profile.contract.ts, CONTRACT_AUDIT §5/§6 D3):
// todos los response schemas `.strict()`, casing único camelCase end-to-end. Los
// `.optional()` que quedan reflejan campos genuinamente ausentes en el fixture
// (bloques heterogéneos: algunos sin durationMin/distanceM/nodes/preview).
//
// ── Findings FE↔BE ──────────────────────────────────────────────────────────
//   F1 · Gap backend: no hay endpoints training-sessions/*. Cuando el módulo
//        TrainingSession los exponga, este contrato strict es el shape a cumplir.
//   F2 · El UpdateSessionRequest (PATCH parcial) deja `.optional()` por diseño
//        (parcial real); NO lleva `.strict()` para no bloquear campos que el editor
//        aún no envía — es request, no response.
//
// Shape derivada de lo que consume la UI del editor de sesiones
// (components/sesiones/* + lib/data/session-editor-types.ts · SessionDraft, SessionBlock,
// V6ExerciseNode, ChatMessage). Casing: camelCase end-to-end.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

// ─── Enums del dominio sesión ──────────────────────────────────────
export const SessionStatusSchema = z.enum(['draft', 'planned', 'completed', 'skipped']);
export type SessionStatus = z.infer<typeof SessionStatusSchema>;

export const BlockKindSchema = z.enum(['warmup', 'mainset', 'block', 'cooldown', 'rest', 'notes']);
export type BlockKind = z.infer<typeof BlockKindSchema>;

export const V6NodeKindSchema = z.enum(['exercise', 'info']);
export const V6RestModeSchema = z.enum(['d', 'c']);
export const V6ExerciseTypeSchema = z.enum(['Tec', 'Suave', 'Prog', 'Sprint']);

// ─── Árbol de ejercicios V6 (jerárquico, hasta 5 niveles) ──────────
// z.lazy para permitir la recursión de `children`.
const V6RestSchema = z
  .object({
    mode: V6RestModeSchema,
    value: z.string(),
  })
  .strict();

export interface V6ExerciseNode {
  id: string;
  level: 1 | 2 | 3 | 4 | 5;
  kind: z.infer<typeof V6NodeKindSchema>;
  multiplier?: string;
  volume?: string;
  style?: string;
  exerciseType?: z.infer<typeof V6ExerciseTypeSchema>;
  zone?: string;
  material?: string[];
  rest?: z.infer<typeof V6RestSchema>;
  pace?: string;
  prefix?: string;
  text?: string;
  children?: V6ExerciseNode[];
}

export const V6ExerciseNodeSchema: z.ZodType<V6ExerciseNode> = z.lazy(() =>
  z
    .object({
      id: z.string(),
      level: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
      kind: V6NodeKindSchema,
      multiplier: z.string().optional(),
      volume: z.string().optional(),
      style: z.string().optional(),
      exerciseType: V6ExerciseTypeSchema.optional(),
      zone: z.string().optional(),
      material: z.array(z.string()).optional(),
      rest: V6RestSchema.optional(),
      pace: z.string().optional(),
      prefix: z.string().optional(),
      text: z.string().optional(),
      children: z.array(V6ExerciseNodeSchema).optional(),
    })
    .strict(),
);

// ─── Bloque de la sesión ───────────────────────────────────────────
export const SessionBlockPreviewSchema = z
  .object({
    title: z.string(),
    subtitle: z.string().optional(),
    bars: z
      .array(
        z
          .object({
            label: z.string(),
            value: z.number(),
            tone: z.enum(['primary', 'accent', 'warn', 'training']).optional(),
          })
          .strict(),
      )
      .optional(),
  })
  .strict();

export const SessionBlockSchema = z
  .object({
    id: z.string(),
    kind: BlockKindSchema,
    label: z.string(),
    nodes: z.array(V6ExerciseNodeSchema).optional(),
    preview: SessionBlockPreviewSchema.optional(),
    durationMin: z.number().int().min(0).optional(),
    distanceM: z.number().int().min(0).optional(),
    intensity: z.string().optional(),
    expanded: z.boolean().default(false),
    selected: z.boolean().default(false),
  })
  .strict();
export type SessionBlock = z.infer<typeof SessionBlockSchema>;

// ─── Mensaje de chat SIKU asociado a la sesión ─────────────────────
export const ChatMessageSchema = z
  .object({
    id: z.string(),
    author: z.enum(['user', 'siku']),
    text: z.string(),
    time: z.string(),
    status: z.enum(['sent', 'thinking', 'error']).optional(),
    attachments: z
      .array(
        z
          .object({
            id: z.string(),
            name: z.string(),
            size: z.string().optional(),
          })
          .strict(),
      )
      .optional(),
  })
  .strict();
export type ChatMessage = z.infer<typeof ChatMessageSchema>;

// ─── Sesión de entrenamiento (detalle completo editable) ───────────
export const TrainingSessionSchema = z
  .object({
    id: z.string(),
    athleteId: z.string(),
    seasonId: z.string(),
    /** Fecha ISO YYYY-MM-DD. */
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD'),
    /** Hora local HH:mm. */
    time: z.string(),
    sportId: z.string(),
    specificSportId: z.string().optional(),
    intensityProfileId: z.string().optional(),
    materialProfileId: z.string().optional(),
    title: z.string().optional(),
    blocks: z.array(SessionBlockSchema).default([]),
    chat: z.array(ChatMessageSchema).default([]),
    status: SessionStatusSchema.default('draft'),
    /** Cambios sin guardar. */
    dirty: z.boolean().default(false),
  })
  .strict();
export type TrainingSession = z.infer<typeof TrainingSessionSchema>;

// ─── Listado: cabecera ligera de sesión ────────────────────────────
export const TrainingSessionSummarySchema = z
  .object({
    id: z.string(),
    athleteId: z.string(),
    seasonId: z.string(),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD'),
    time: z.string(),
    sportId: z.string(),
    title: z.string().optional(),
    status: SessionStatusSchema,
    /** Métricas agregadas para la tarjeta de listado. */
    durationMin: z.number().int().min(0).optional(),
    distanceM: z.number().int().min(0).optional(),
    blockCount: z.number().int().min(0),
  })
  .strict();
export type TrainingSessionSummary = z.infer<typeof TrainingSessionSummarySchema>;

/** La respuesta del listado es un array directo de cabeceras. */
export const ListSessionsResponseSchema = z.array(TrainingSessionSummarySchema);
export type ListSessionsResponse = z.infer<typeof ListSessionsResponseSchema>;

export interface ListSessionsParams {
  /** Filtro opcional por atleta. */
  athleteId?: string;
  /** Filtro opcional por temporada. */
  seasonId?: string;
  /** Filtro opcional por estado. */
  status?: SessionStatus;
}

// ─── Request de actualización parcial ──────────────────────────────
// Todos los campos opcionales: PATCH parcial. El backend valida qué se permite.
export const UpdateSessionRequestSchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD')
    .optional(),
  time: z.string().optional(),
  sportId: z.string().optional(),
  specificSportId: z.string().optional(),
  intensityProfileId: z.string().optional(),
  materialProfileId: z.string().optional(),
  title: z.string().optional(),
  blocks: z.array(SessionBlockSchema).optional(),
  status: SessionStatusSchema.optional(),
});
export type UpdateSessionRequest = z.infer<typeof UpdateSessionRequestSchema>;

// ─── Funciones tipadas (frontend-first) ────────────────────────────

/** GET training-sessions/{id} → detalle editable de una sesión. */
export async function getSession(id: string): Promise<TrainingSession> {
  const response = await apiClient.get(`training-sessions/${id}`).json();
  return TrainingSessionSchema.parse(response);
}

/** GET training-sessions → listado (cabeceras) de sesiones. */
export async function listSessions(params?: ListSessionsParams): Promise<ListSessionsResponse> {
  const searchParams: Record<string, string> = {};
  if (params?.athleteId) searchParams.athleteId = params.athleteId;
  if (params?.seasonId) searchParams.seasonId = params.seasonId;
  if (params?.status) searchParams.status = params.status;

  const response = await apiClient.get('training-sessions', { searchParams }).json();
  return ListSessionsResponseSchema.parse(response);
}

/** PATCH training-sessions/{id} → guardado parcial de la sesión editada. */
export async function updateSession(
  id: string,
  body: UpdateSessionRequest,
): Promise<TrainingSession> {
  const response = await apiClient
    .patch(`training-sessions/${id}`, {
      json: UpdateSessionRequestSchema.parse(body),
    })
    .json();
  return TrainingSessionSchema.parse(response);
}
