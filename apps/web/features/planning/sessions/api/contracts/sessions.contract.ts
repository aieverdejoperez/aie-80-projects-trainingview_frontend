// API contract — TRAINING SESSIONS (alta / detalle / listado / patch de la sesión prescriptiva).
//
// BACKEND REAL (R11 · TV-716). El módulo Training implementa las cuatro rutas
// (backend/src/Apps/AppApi/Endpoints/Sessions/SessionEndpoints.cs). Prefijo /api/v1
// lo añade apiClient:
//   POST   training-sessions        → alta; 201 con el recurso ENTERO, siempre en `draft`
//   GET    training-sessions        → listado (cabeceras), filtros seasonId/status/athleteId/groupId
//   GET    training-sessions/{id}   → detalle editable
//   PATCH  training-sessions/{id}   → guardado parcial + transiciones de estado
//   DELETE training-sessions/{id}   → baja (o EXCLUSIÓN por atleta, ver más abajo)
// ⚠️ NO desplegado en beta todavía (exige la migración de training.sessions). Hasta
// entonces MSW sirve estos mismos shapes — ver mocks/sessions.handlers.ts.
//
// ── ÁMBITO: una sesión es de una persona O DE UN GRUPO ──────────────────────
//   El modelo completo —ámbito, procedencia, sobrescritura, exclusión y divergencia—
//   vive en `session-scope.contract.ts`, con la semántica de cada código de respuesta.
//   Lo imprescindible para leer este archivo:
//     · el listado por `athleteId` devuelve el calendario RESUELTO (personales + las de
//       sus grupos − sobrescritas − excluidas), cada fila con `origin`/`overrideOf`/
//       `divergedFromGroup`;
//     · el listado por `groupId` devuelve sólo las de ámbito grupo de ese grupo;
//     · POST/PATCH/DELETE llevan `scope`, y en ámbito ATLETA sobre una sesión de GRUPO
//       NO mutan nada: crean una sobrescritura o una exclusión y responden 201.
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
import {
  SESSION_PROVENANCE_SHAPE,
  type SessionException,
  SessionExceptionSchema,
  type SessionScope,
  SessionScopeSchema,
  scopeSearchParams,
} from './session-scope.contract';

// El modelo de ámbito se re-exporta desde aquí: quien consume las sesiones necesita
// `scope`, `origin` y la excepción en la misma frase, y obligarle a importar de dos
// contratos distintos sólo consigue que uno de los dos se quede sin usar.
export {
  SESSION_PROVENANCE_SHAPE,
  SessionExceptionSchema,
  SessionOriginSchema,
  SessionProvenanceSchema,
  SessionScopeSchema,
  scopeId,
  scopeSearchParams,
  subjectToScope,
  writeCreatesException,
} from './session-scope.contract';
export type {
  SessionException,
  SessionOrigin,
  SessionProvenance,
  SessionScope,
} from './session-scope.contract';

// ─── Enums del dominio sesión ──────────────────────────────────────
/** Estados canónicos del glosario (prescriptivo). `planned` no existe en el dominio. */
export const SessionStatusSchema = z.enum([
  'planned',
  'assigned',
  'scheduled',
  'finished',
  'skipped',
]);
export type SessionStatus = z.infer<typeof SessionStatusSchema>;

/**
 * Estados que el editor puede PEDIR en un PATCH. `assigned` requiere asignación
 * coach→atleta (no existe en AppApi) y `completed` lo provoca el enlace con la
 * actividad ejecutada: pedir cualquiera de los dos responde 409
 * invalid_status_transition.
 */
export const SessionTransitionStatusSchema = z.enum(['planned', 'scheduled', 'skipped']);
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
  notation?: string;
  composition?: { volumeRaw: string; exercise: string }[];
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
      notation: z.string().optional(),
      composition: z
        .array(
          z.object({
            volumeRaw: z.string(),
            exercise: z.string(),
          }),
        )
        .optional(),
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
    /**
     * Atleta dueño. Se conserva —el editor y sus mappers llevan años leyéndolo— pero ya
     * NO es la autoridad: la autoridad es `scope`. Una sesión de ámbito GRUPO no tiene
     * dueño y el backend la omite; `.default('')` hace que ese caso parsee sin obligar a
     * cada consumidor a tratar un `undefined` que sólo se da en sesiones de grupo.
     */
    athleteId: z.string().default(''),
    /**
     * Ámbito de la sesión (`session-scope.contract.ts`). `.optional()` porque el backend
     * no lo emite todavía: exigirlo tumbaría el detalle entero el día que se despliegue
     * medio módulo. Cuando `POST/PATCH` estén completos pasa a obligatorio.
     */
    scope: SessionScopeSchema.optional(),
    /** Id de la sesión de grupo que esta sobrescribe. Null/ausente si no sobrescribe. */
    overrideOf: z.string().nullable().optional(),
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
    status: SessionStatusSchema.default('planned'),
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

// ─── Listado RESUELTO: la cabecera + de dónde sale ─────────────────
/**
 * Lo que devuelven de verdad los dos listados (`?athleteId=` y `?groupId=`).
 *
 * `athleteId` DESAPARECE de la fila y lo sustituye `scope`. No es cosmético: en el
 * calendario resuelto de Ana hay filas que son de Ana y filas que son del grupo, y un
 * `athleteId: 'ana'` en todas mentiría justo sobre lo que importa —qué pasa si editas
 * esa fila—. Además el atleta ya viaja en la petición: repetirlo en cada fila es ruido
 * que invita a leerlo mal.
 */
export const ResolvedSessionSummarySchema = TrainingSessionSummarySchema.omit({
  athleteId: true,
})
  .extend(SESSION_PROVENANCE_SHAPE)
  .strict();
export type ResolvedSessionSummary = z.infer<typeof ResolvedSessionSummarySchema>;

/** La respuesta del listado es un array directo de cabeceras resueltas. */
export const ListSessionsResponseSchema = z.array(ResolvedSessionSummarySchema);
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
    /**
     * ÁMBITO en el que se crea. Manda sobre `athleteId` cuando llegan los dos: el
     * ámbito es la elección explícita del usuario (lo que el carril tiene seleccionado)
     * y el `athleteId` suelto es el parámetro viejo que se mantiene por compatibilidad.
     *
     * Con `{ kind: 'group' }` la sesión nace prescrita: la ven todos los miembros al
     * instante y no se copia en 24 filas. Ausente = personal del usuario autenticado.
     */
    scope: SessionScopeSchema.optional(),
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
  /**
   * DESDE DÓNDE se edita, que no es lo mismo que qué se edita.
   *
   * Mirando a un atleta (`{ kind: 'athlete' }`) una edición sobre una sesión de GRUPO no
   * muta la del grupo: crea la sobrescritura personal y responde 201 con el recurso
   * nuevo. Mirando al grupo (`{ kind: 'group' }`) sí se muta, y le cambia a todos.
   *
   * Sin `scope` el backend edita en el ámbito propio de la sesión, que es el
   * comportamiento de siempre para quien se planifica a sí mismo.
   */
  scope: SessionScopeSchema.optional(),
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
  // Ámbito (session-scope.contract.ts).
  group_not_found: 'Ese grupo ya no existe.',
  not_group_member: 'Ese atleta no pertenece al grupo de la sesión.',
  scope_not_allowed: 'No puedes editar esta sesión desde este ámbito.',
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

// ─── Escrituras con ámbito ─────────────────────────────────────────

/**
 * Resultado de un PATCH. El código HTTP es información de negocio, no de transporte:
 * un 201 significa que NO se editó lo que se pidió editar, se creó una sobrescritura y
 * el recurso que hay que abrir a partir de ahora es otro. Devolver sólo la sesión
 * obligaría a cada llamante a adivinarlo comparando ids, y alguno no lo haría.
 */
export interface SessionWriteResult {
  outcome: 'updated' | 'override-created';
  session: TrainingSession;
}

/**
 * PATCH training-sessions/{id} con ÁMBITO.
 *
 * 200 → se editó la sesión indicada. 201 → el ámbito era un atleta, la sesión era del
 * grupo, y lo que hay en la respuesta es la sobrescritura recién creada.
 */
export async function updateSessionInScope(
  id: string,
  body: UpdateSessionRequest,
): Promise<SessionWriteResult> {
  try {
    const response = await apiClient.patch(`training-sessions/${id}`, {
      json: UpdateSessionRequestSchema.parse(body),
    });
    const session = TrainingSessionSchema.parse(await response.json());
    return {
      outcome: response.status === 201 ? 'override-created' : 'updated',
      session,
    };
  } catch (error) {
    return throwSessionError(error);
  }
}

/**
 * PATCH training-sessions/{id} → guardado parcial; responde el recurso ENTERO.
 *
 * Firma de siempre para quien sólo quiere guardar (el editor). Si el ámbito provoca una
 * sobrescritura, lo que devuelve es la sesión NUEVA — que es lo que hay que pintar—;
 * quien necesite distinguirlo usa `updateSessionInScope`.
 */
export async function updateSession(
  id: string,
  body: UpdateSessionRequest,
): Promise<TrainingSession> {
  const { session } = await updateSessionInScope(id, body);
  return session;
}

/**
 * DELETE training-sessions/{id} con ÁMBITO.
 *
 * 204 → se borró de verdad. 201 + `SessionException` → el ámbito era un atleta y la
 * sesión del grupo: no se ha borrado nada, se ha registrado que ESE atleta no la hace.
 *
 * El ámbito viaja en la QUERY y no en el cuerpo porque un DELETE con cuerpo lo
 * atraviesan mal proxies e intermediarios, y este es el sitio donde perderlo significa
 * borrarle la sesión a 24 personas en vez de a una.
 */
export async function deleteSessionInScope(
  id: string,
  scope?: SessionScope | null,
): Promise<{ outcome: 'deleted' } | { outcome: 'excluded'; exception: SessionException }> {
  try {
    const response = await apiClient.delete(`training-sessions/${id}`, {
      searchParams: scopeSearchParams(scope),
    });
    if (response.status === 201) {
      return {
        outcome: 'excluded',
        exception: SessionExceptionSchema.parse(await response.json()),
      };
    }
    return { outcome: 'deleted' };
  } catch (error) {
    return throwSessionError(error);
  }
}
