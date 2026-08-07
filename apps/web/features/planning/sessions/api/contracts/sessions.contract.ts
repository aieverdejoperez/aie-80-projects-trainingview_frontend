// API contract — TRAINING SESSIONS (alta / detalle / listado / patch de la sesión prescriptiva).
//
// BACKEND REAL (R11 · TV-716). El módulo Training implementa las cuatro rutas
// (backend/src/Apps/AppApi/Endpoints/Sessions/SessionEndpoints.cs). Prefijo /api/v1
// lo añade apiClient:
//   POST  training-sessions        → alta; 201 con el recurso ENTERO, siempre en `draft`
//   GET   training-sessions        → listado (cabeceras), filtros seasonId/status/athleteId
//   GET   training-sessions/{id}   → detalle editable
//   PATCH training-sessions/{id}   → guardado parcial + transiciones de estado
// ⚠️ NO desplegado en beta todavía (exige la migración de training.sessions). Hasta
// entonces MSW sirve estos mismos shapes — ver mocks/sessions.handlers.ts.
//
// ENDURECIDO strict-by-default (patrón profile.contract.ts, CONTRACT_AUDIT §5/§6 D3):
// todos los response schemas `.strict()`, casing único camelCase end-to-end.
//
// ── Reglas de omisión (R11 · "serialización de ausencias") ──────────────────
//   specificSportId, intensityProfileId, materialProfileId, title, durationMin y
//   distanceM se OMITEN del JSON cuando no tienen valor: NUNCA llegan como null. Por
//   eso son `.optional()` y NO `.nullable()` — un null tumbaría el parse strict y con
//   él la pantalla entera. El DTO .NET lo garantiza con JsonIgnore/WhenWritingNull.
//
// ── Estado: enum canónico del glosario ─────────────────────────────────────
//   draft | assigned | confirmed | completed | skipped (domain-vocabulary.md).
//   `planned` NO existe en el dominio: lo introdujo la maqueta y se retiró aquí.
//   El editor solo puede provocar draft→confirmed, confirmed→draft y *→skipped;
//   `completed` es terminal e inmutable (lo fija el enlace con la actividad ejecutada).
//
// ── Findings FE↔BE ──────────────────────────────────────────────────────────
//   F2 · El UpdateSessionRequest (PATCH parcial) deja `.optional()` por diseño
//        (parcial real); NO lleva `.strict()` para no bloquear campos que el editor
//        aún no envía — es request, no response.
//   F3 · El PATCH responde el recurso ENTERO, no un delta: la respuesta se reparsea
//        contra TrainingSessionSchema y sustituye el draft del editor.
//   F4 · `chat` viaja siempre vacío desde el backend: el hilo SIKU no persiste todavía
//        (queda en la Necesidad del asistente). `dirty` es estado de cliente.
//
// Shape derivada de lo que consume la UI del editor de sesiones
// (components/sesiones/* + lib/data/session-editor-types.ts · SessionDraft, SessionBlock,
// V6ExerciseNode, ChatMessage). Casing: camelCase end-to-end.

import { type NormalizedApiError, normalizeApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';
import { SELF, type Subject, subjectSearchParams } from '@/lib/coaching/subject';
import { z } from 'zod';

// ─── Enums del dominio sesión ──────────────────────────────────────
/** Estados canónicos del glosario (prescriptivo). `planned` no existe en el dominio. */
export const SessionStatusSchema = z.enum([
  'draft',
  'assigned',
  'confirmed',
  'completed',
  'skipped',
]);
export type SessionStatus = z.infer<typeof SessionStatusSchema>;

/**
 * Estados que el editor puede PEDIR en un PATCH. `assigned` requiere asignación
 * coach→atleta (no existe en AppApi) y `completed` lo provoca el enlace con la
 * actividad ejecutada: pedir cualquiera de los dos responde 409
 * invalid_status_transition.
 */
export const SessionTransitionStatusSchema = z.enum(['draft', 'confirmed', 'skipped']);
export type SessionTransitionStatus = z.infer<typeof SessionTransitionStatusSchema>;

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
  /**
   * De QUIÉN son las sesiones (`lib/coaching/subject.ts`).
   *
   * Este endpoint ya tenía `athleteId`: el sujeto no inventa un parámetro nuevo, se
   * traduce al que el backend ya entiende. Cuando llega un sujeto MANDA sobre el
   * `athleteId` suelto — el sujeto es el contexto de la pantalla (lo que el carril
   * ha seleccionado) y el filtro suelto es un detalle de la llamada; que ganara el
   * segundo dejaría el carril marcando a una persona y la rejilla enseñando a otra.
   *
   * `self` no añade nada: sin parámetro el backend devuelve las del usuario, que es
   * lo que esta pantalla ha hecho siempre.
   */
  subject?: Subject;
}

// ─── Request de alta ───────────────────────────────────────────────
// `status` NO se acepta: toda sesión nace en `draft` (R11 · máquina de estados).
// `seasonId` es el IDENTIFICADOR de temporada ya resuelto, nunca el slug de la URL.
export const CreateSessionRequestSchema = z
  .object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD'),
    /** Hora local HH:mm. */
    time: z.string().regex(/^\d{2}:\d{2}$/, 'HH:mm'),
    seasonId: z.string().min(1),
    /**
     * De QUIÉN es la sesión. Ausente = del usuario autenticado, que es el caso del
     * atleta planificándose a sí mismo.
     *
     * No es opcional por comodidad: un entrenador con un atleta seleccionado en el
     * carril crea sesiones PARA ESE ATLETA, y sin este campo acababan en su propio
     * calendario. El backend debe validar que quien lo manda entrena de verdad a ese
     * atleta — el cliente no es autoridad para asignarle trabajo a nadie.
     */
    athleteId: z.string().min(1).optional(),
    sportId: z.string().min(1),
    specificSportId: z.string().optional(),
    intensityProfileId: z.string().optional(),
    materialProfileId: z.string().optional(),
    title: z.string().max(200).optional(),
    blocks: z.array(SessionBlockSchema).optional(),
  })
  .strict();
export type CreateSessionRequest = z.infer<typeof CreateSessionRequestSchema>;

// ─── Request de actualización parcial ──────────────────────────────
// Todos los campos opcionales: PATCH parcial. `seasonId` no se admite (mover la
// sesión de temporada no es editarla) y `status` se limita a las transiciones que
// el editor puede provocar.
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
  title: z.string().max(200).optional(),
  blocks: z.array(SessionBlockSchema).optional(),
  status: SessionTransitionStatusSchema.optional(),
});
export type UpdateSessionRequest = z.infer<typeof UpdateSessionRequestSchema>;

// ─── Errores de negocio ────────────────────────────────────────────
// El backend responde SIEMPRE el sobre {errorCode, errorMessage} — nunca
// ProblemDetails — con su código HTTP propio (404 y 409 incluidos). Un 409 es una
// regla de dominio, no un fallo de red: la UI tiene que decirlo con su mensaje.

/** errorCode → copy de UI. La clave es el `errorCode` literal del backend. */
export const SESSION_ERROR_MESSAGES: Record<string, string> = {
  session_not_found: 'Esta sesión ya no existe o no es tuya.',
  invalid_status_transition: 'Ese cambio de estado no es posible desde el estado actual.',
  session_completed_immutable: 'La sesión está completada: ya no se puede modificar.',
  validation_failed: 'Revisa los datos de la sesión: hay algún campo con formato no válido.',
  forbidden: 'No puedes consultar las sesiones de otro atleta.',
  unauthorized: 'Tu sesión ha caducado. Vuelve a iniciar sesión.',
};

const SESSION_FALLBACK_MESSAGE = 'No se pudo completar la operación sobre la sesión.';

/** Mensaje de UI para un error ya normalizado (o cualquier otro fallo). */
export function sessionErrorMessage(error: unknown): string {
  const code = (error as Partial<NormalizedApiError> | null)?.code;
  return (code && SESSION_ERROR_MESSAGES[code]) || SESSION_FALLBACK_MESSAGE;
}

/** ¿El fallo es este `errorCode` de negocio concreto? */
export function isSessionError(error: unknown, code: keyof typeof SESSION_ERROR_MESSAGES): boolean {
  return (error as Partial<NormalizedApiError> | null)?.code === code;
}

/** Normaliza el fallo a NormalizedApiError con el copy de UI ya resuelto. */
async function throwSessionError(error: unknown): Promise<never> {
  const normalized = await normalizeApiError(error, SESSION_FALLBACK_MESSAGE);
  const message = SESSION_ERROR_MESSAGES[normalized.code];
  if (message) normalized.message = message;
  throw normalized;
}

// ─── Funciones tipadas ─────────────────────────────────────────────

/** POST training-sessions → 201 con el recurso ENTERO (nace en `draft`). */
export async function createSession(body: CreateSessionRequest): Promise<TrainingSession> {
  try {
    const response = await apiClient
      .post('training-sessions', {
        json: CreateSessionRequestSchema.parse(body),
      })
      .json();
    return TrainingSessionSchema.parse(response);
  } catch (error) {
    return throwSessionError(error);
  }
}

/** GET training-sessions/{id} → detalle editable de una sesión. */
export async function getSession(id: string): Promise<TrainingSession> {
  try {
    const response = await apiClient.get(`training-sessions/${id}`).json();
    return TrainingSessionSchema.parse(response);
  } catch (error) {
    return throwSessionError(error);
  }
}

/** GET training-sessions → listado (cabeceras) de sesiones. */
export async function listSessions(params?: ListSessionsParams): Promise<ListSessionsResponse> {
  const searchParams: Record<string, string> = {};
  if (params?.athleteId) searchParams.athleteId = params.athleteId;
  if (params?.seasonId) searchParams.seasonId = params.seasonId;
  if (params?.status) searchParams.status = params.status;
  // Después del `athleteId` suelto, y a propósito: el sujeto lo pisa (ver ListSessionsParams).
  Object.assign(searchParams, subjectSearchParams(params?.subject ?? SELF));

  try {
    const response = await apiClient.get('training-sessions', { searchParams }).json();
    return ListSessionsResponseSchema.parse(response);
  } catch (error) {
    return throwSessionError(error);
  }
}

/** PATCH training-sessions/{id} → guardado parcial; responde el recurso ENTERO. */
export async function updateSession(
  id: string,
  body: UpdateSessionRequest,
): Promise<TrainingSession> {
  try {
    const response = await apiClient
      .patch(`training-sessions/${id}`, {
        json: UpdateSessionRequestSchema.parse(body),
      })
      .json();
    return TrainingSessionSchema.parse(response);
  } catch (error) {
    return throwSessionError(error);
  }
}
