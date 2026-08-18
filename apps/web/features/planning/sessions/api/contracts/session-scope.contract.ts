// API contract — ÁMBITO de una sesión de entrenamiento: personal vs grupo.
//
// EL PROBLEMA QUE RESUELVE
// Un entrenador no planifica 24 calendarios sueltos: prescribe UNA sesión a un grupo y
// espera que la vean sus 24 miembros. Pero también necesita tocarle el miércoles a una
// sola persona sin cambiárselo a las otras 23. Con un único dueño por sesión (el
// `athleteId` que ya tenía `TrainingSession`) las dos cosas no caben: o duplicas la
// sesión 24 veces al prescribirla —y entonces editar el grupo son 24 escrituras y
// cualquier fallo deja el grupo descuadrado—, o editas la del grupo y le cambias el
// entrenamiento a todo el mundo.
//
// EL MODELO
// Una sesión pertenece a un ÁMBITO (`SessionScope`), no a una persona:
//   · { kind: 'athlete', athleteId } → personal de esa persona.
//   · { kind: 'group',  groupId }    → prescrita al grupo; la ven todos sus miembros.
//
// El calendario RESUELTO de un atleta es una VISTA, no una tabla:
//   sus personales
//   + las de los grupos a los que pertenece
//   − las de grupo que él ha sobrescrito o excluido
//
// SOBRESCRITURA (`overrideOf`). Editar, mirando a UN atleta, una sesión que viene del
// grupo NO toca la del grupo: crea una sesión PERSONAL nueva con
// `overrideOf = <id de la de grupo>`. Para ese atleta gana la personal; para el resto
// del grupo no cambia nada. Es copy-on-write, y es lo que permite que el ámbito grupo
// siga siendo una sola fila editable.
//
// EXCLUSIÓN (`SessionException`). Quitar una sesión de grupo para un solo atleta NO la
// borra: registra una excepción `{ athleteId, sessionId, kind: 'removed' }`. La del
// grupo sigue viva para los demás. Un borrado real de la de grupo es otra operación
// (DELETE en ámbito grupo) y ésa sí la quita a todos.
//
// PROCEDENCIA (`SessionOrigin`). Cada fila resuelta dice de DÓNDE sale, con el nombre
// del grupo incluido. Sin esto la UI no puede explicar nada: "¿por qué tengo esta
// sesión?", "¿por qué al editarla cambia para 24 personas?", "¿por qué esta la veo yo
// distinta que mi compañero?" son preguntas que el usuario hace en voz alta y que sólo
// se contestan con la procedencia al lado del dato.
//
// DIVERGENCIA (`divergedFromGroup`). Si un atleta tiene sobrescritura y DESPUÉS el
// entrenador edita la sesión del grupo, la suya NO se pisa (perder trabajo del
// entrenador en silencio es peor que quedarse desactualizado) pero queda marcada como
// divergente para que él lo vea y decida. Se calcula comparando la `version` actual de
// la sesión de grupo con la `overrideBaseVersion` que la sobrescritura guardó al
// nacer — un contador entero y no un timestamp: dos escrituras dentro del mismo
// milisegundo, o un reloj de servidor que se ajusta hacia atrás, romperían la
// comparación por fechas y aquí un falso negativo significa no avisar de un cambio.
//
// ── ENDPOINTS PREVISTOS ─────────────────────────────────────────────────────
// (prefijo /api/v1 lo añade apiClient; hoy los sirve MSW —mocks/sessions.handlers.ts—
//  y esta es la especificación que el backend debe implementar tal cual)
//
//   GET training-sessions?athleteId=<id>
//     → 200 ResolvedSessionSummary[] · el calendario RESUELTO de ese atleta: personales
//       + heredadas del grupo − sobrescritas − excluidas, cada una con `origin`,
//       `overrideOf` y `divergedFromGroup`.
//     → 403 forbidden si quien pregunta no entrena a ese atleta.
//
//   GET training-sessions?groupId=<id>
//     → 200 ResolvedSessionSummary[] · SÓLO las de ámbito grupo de ese grupo (todas con
//       `scope.kind === 'group'`, `overrideOf: null`, `divergedFromGroup: false`). No se
//       agregan aquí las personales de los miembros: esta lista es "lo que el grupo
//       entrena", y mezclarla con lo individual haría imposible saber qué se está
//       editando al tocar una fila.
//
//   POST training-sessions   { scope, … }
//     → 201 con el recurso entero. `scope` decide el dueño: en ámbito grupo la sesión
//       nace ya visible para todos los miembros. Sin `scope` = personal del usuario
//       autenticado (el atleta planificándose a sí mismo).
//
//   PATCH training-sessions/{id}   { scope, …campos }
//     → 200 cuando la edición cae sobre una sesión del propio ámbito (personal en ámbito
//       atleta, de grupo en ámbito grupo): se muta y ya.
//     → 201 + Location cuando el ámbito es ATLETA y el id es de una sesión de GRUPO:
//       NO se muta la del grupo, se CREA la sobrescritura personal y se responde el
//       recurso NUEVO. El 201 no es cosmético: el cliente tiene que quedarse con otro
//       id, y un 200 le haría creer que sigue editando el mismo recurso.
//     → 403 forbidden si el ámbito es grupo y quien edita no lo dirige.
//     → 409 session_completed_immutable / invalid_status_transition, como siempre.
//
//   DELETE training-sessions/{id}?scope…
//     → 204 cuando se borra de verdad (personal propia, o de grupo en ámbito grupo:
//       desaparece para todos los miembros).
//     → 201 cuando el ámbito es ATLETA y el id es de una sesión de GRUPO: no se borra
//       nada, se crea la EXCLUSIÓN y se responde la excepción creada. Mismo criterio
//       que el PATCH: el resultado es un recurso nuevo, no la ausencia del viejo.
//
// NOMBRES. `scope` viaja en el BODY del POST/PATCH y en la query del DELETE (un DELETE
// no lleva cuerpo). En los GET no se manda `scope` sino los `athleteId`/`groupId` que el
// backend YA entiende y que `lib/coaching/subject.ts` ya emite: inventar un tercer
// vocabulario para decir lo mismo garantiza que algún día los tres se contradigan.
//
// ENDURECIDO strict-by-default (patrón profile.contract.ts): una clave de más revienta
// el parse, que es donde queremos enterarnos del drift.

import { SUBJECT_QUERY_PARAM, type Subject } from '@/lib/coaching/subject';
import { z } from 'zod';

// ─── Ámbito ────────────────────────────────────────────────────────
/**
 * A QUIÉN pertenece la sesión. Unión discriminada y no un par
 * `{ athleteId?, groupId? }` porque los dos a la vez —o ninguno— no significan nada, y
 * un tipo que permite representar lo imposible acaba teniéndolo en la base de datos.
 */
export const SessionScopeSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('athlete'), athleteId: z.string().min(1) }).strict(),
  z.object({ kind: z.literal('group'), groupId: z.string().min(1) }).strict(),
]);
export type SessionScope = z.infer<typeof SessionScopeSchema>;

// ─── Procedencia ───────────────────────────────────────────────────
/**
 * De DÓNDE sale la sesión que estás viendo en el calendario de un atleta.
 *
 * Lleva `groupName` y no sólo el id a propósito: la alternativa es que cada pantalla
 * que quiera escribir "viene de Triatlón Élite" pida el listado de grupos y cruce por
 * su cuenta. Un nombre son 20 bytes; una petición extra por pantalla, no.
 */
export const SessionOriginSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('personal') }).strict(),
  z
    .object({
      kind: z.literal('group'),
      groupId: z.string().min(1),
      groupName: z.string(),
    })
    .strict(),
]);
export type SessionOrigin = z.infer<typeof SessionOriginSchema>;

// ─── Excepción por atleta ──────────────────────────────────────────
/**
 * Excepción de UN atleta sobre UNA sesión de grupo.
 *
 * `kind` es un enum de un solo valor y no un booleano `removed: true` porque ya se ve
 * venir el segundo caso (aplazada, opcional…): con el enum eso es un valor más; con el
 * booleano es una migración.
 */
export const SessionExceptionKindSchema = z.enum(['removed']);
export type SessionExceptionKind = z.infer<typeof SessionExceptionKindSchema>;

export const SessionExceptionSchema = z
  .object({
    athleteId: z.string().min(1),
    /** Id de la sesión DE GRUPO afectada. Nunca el de una personal. */
    sessionId: z.string().min(1),
    kind: SessionExceptionKindSchema,
  })
  .strict();
export type SessionException = z.infer<typeof SessionExceptionSchema>;

// ─── Trío de procedencia que lleva toda fila resuelta ──────────────
/**
 * Los cuatro campos que convierten una fila de sesión en algo explicable.
 *
 * Se exporta como SHAPE (objeto de schemas) y no como schema cerrado para poder
 * hacer `.extend(SESSION_PROVENANCE_SHAPE)` sobre las cabeceras que ya existen sin
 * duplicar sus campos ni permitir que las dos definiciones se separen con el tiempo.
 */
export const SESSION_PROVENANCE_SHAPE = {
  /** Ámbito PROPIO de la sesión: dice a quién le cambia la vida editarla. */
  scope: SessionScopeSchema.optional(),
  /** De dónde viene esta fila en el calendario que estás mirando. */
  origin: SessionOriginSchema.optional(),
  /** Id de la sesión de grupo que esta sustituye, o null si no sustituye a ninguna. */
  overrideOf: z.string().nullable().optional(),
  /** Hay sobrescritura Y la de grupo cambió después: el atleta va por libre sin saberlo. */
  divergedFromGroup: z.boolean().optional(),
} as const;

export const SessionProvenanceSchema = z.object(SESSION_PROVENANCE_SHAPE).strict();
export type SessionProvenance = z.infer<typeof SessionProvenanceSchema>;

// ─── Puente con el sujeto de la URL ────────────────────────────────

/**
 * Sujeto de la pantalla (`lib/coaching/subject.ts`) → ámbito de escritura.
 *
 * `self` devuelve `null` y NO un `{ kind: 'athlete', athleteId: <yo> }`: el cliente no
 * conoce su propio id de atleta con fiabilidad, y mandarlo mal es peor que no mandarlo
 * —sin `scope` el backend usa al usuario autenticado, que es exactamente lo correcto—.
 */
export function subjectToScope(subject: Subject | null | undefined): SessionScope | null {
  if (!subject || subject.kind === 'self') return null;
  if (subject.kind === 'athlete') return { kind: 'athlete', athleteId: subject.id };
  return { kind: 'group', groupId: subject.id };
}

/**
 * Ámbito → parámetros de query. Sólo lo usa el DELETE, que no tiene cuerpo donde
 * meter el `scope`. Reutiliza los nombres que el backend ya entiende
 * (`SUBJECT_QUERY_PARAM`) en vez de estrenar `scopeKind`/`scopeId`.
 */
export function scopeSearchParams(scope: SessionScope | null | undefined): Record<string, string> {
  if (!scope) return {};
  if (scope.kind === 'athlete') return { [SUBJECT_QUERY_PARAM.athlete]: scope.athleteId };
  return { [SUBJECT_QUERY_PARAM.group]: scope.groupId };
}

/** Id del ámbito, sea del tipo que sea. Para logs, claves y comparaciones. */
export function scopeId(scope: SessionScope): string {
  return scope.kind === 'athlete' ? scope.athleteId : scope.groupId;
}

/** ¿La fila que estás viendo se edita para TODO un grupo? */
export function isGroupScoped(value: { scope: SessionScope }): boolean {
  return value.scope.kind === 'group';
}

/**
 * ¿Editar/borrar esta fila en este ámbito produce un recurso NUEVO en vez de mutar?
 *
 * Es la regla del 201 del PATCH y del DELETE, en un solo sitio: la comparten el
 * contrato (para interpretar la respuesta), los mocks (para producirla) y el backend
 * (para implementarla). Tenerla escrita tres veces es tenerla mal dos.
 */
export function writeCreatesException(
  scope: SessionScope | null | undefined,
  target: { scope: SessionScope },
): boolean {
  return scope?.kind === 'athlete' && target.scope.kind === 'group';
}
