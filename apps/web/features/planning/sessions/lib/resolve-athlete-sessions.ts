// resolve-athlete-sessions.ts — el calendario RESUELTO de un atleta, en una función pura.
//
// POR QUÉ VIVE AQUÍ Y NO EN EL HANDLER
// Esta es la regla de negocio central del ámbito de sesiones (ver
// `../api/contracts/session-scope.contract.ts`): decide qué ve cada persona. Un fallo
// aquí no da un error, da un entrenamiento equivocado — una sesión que el atleta ya no
// debía tener, o la que su entrenador le cambió y no le llega. Metida dentro de un
// handler MSW sólo se puede probar levantando un servidor; separada, se prueba con
// objetos literales y cuesta cero blindarla.
//
// Es PURA: sin React, sin red, sin reloj. Las mismas entradas dan siempre la misma
// salida, y el orden del resultado es determinista.
//
// El backend implementará esta misma resolución en SQL (un LEFT JOIN contra las
// sobrescrituras y un NOT EXISTS contra las excepciones). Esta función es la
// especificación ejecutable de ese SQL, no una capa de compatibilidad del cliente.

import type {
  SessionException,
  SessionOrigin,
  SessionScope,
} from '../api/contracts/session-scope.contract';

/**
 * Lo MÍNIMO que un registro de sesión necesita tener para poder resolverse.
 *
 * Estructural y genérico a propósito: la función no conoce bloques, deportes ni
 * estados, así que no tiene por qué importar `TrainingSession` entera. El llamante pasa
 * sus registros completos y los recupera completos (`ResolvedSession<T>` conserva `T`).
 */
export interface ScopedSessionRecord {
  id: string;
  /** Ámbito propio: de quién es la sesión (persona o grupo). */
  scope: SessionScope;
  /** Fecha ISO `YYYY-MM-DD`. Se usa para ordenar el resultado. */
  date: string;
  /** Hora local `HH:mm`. Desempata dentro del mismo día. */
  time: string;
  /** Id de la sesión de GRUPO que esta sobrescribe. Null en las que no sobrescriben. */
  overrideOf: string | null;
  /** `version` que tenía la sesión de grupo cuando nació la sobrescritura. */
  overrideBaseVersion: number | null;
  /** Contador que sube en cada escritura. Es lo que delata la divergencia. */
  version: number;
}

/** Pertenencia a un grupo, con el nombre ya resuelto para poder explicarla en la UI. */
export interface TrainingGroupMembership {
  groupId: string;
  groupName: string;
  memberIds: readonly string[];
}

/** Los tres campos que la resolución AÑADE a cada registro. */
export interface ResolvedProvenance {
  origin: SessionOrigin;
  overrideOf: string | null;
  divergedFromGroup: boolean;
}

export type ResolvedSession<T extends ScopedSessionRecord> = T & ResolvedProvenance;

export interface ResolveAthleteSessionsInput<T extends ScopedSessionRecord> {
  athleteId: string;
  /**
   * Sesiones de ámbito ATLETA. Pueden ser de cualquier atleta: la función filtra por
   * `athleteId`. Las sobrescrituras viajan aquí dentro — una sobrescritura ES una
   * sesión personal, sólo que con `overrideOf` apuntando a la de grupo.
   */
  personalSessions: readonly T[];
  /** Sesiones de ámbito GRUPO, de cualquier grupo. */
  groupSessions: readonly T[];
  /** Grupos existentes con sus miembros. Sólo cuentan aquellos donde está el atleta. */
  groups: readonly TrainingGroupMembership[];
  /** Excepciones por atleta. Se filtran por `athleteId` aquí dentro. */
  exceptions: readonly SessionException[];
}

/** Clave de orden: día, hora y por último id, para que el orden nunca dependa del azar. */
function sortKey(session: ScopedSessionRecord): string {
  return `${session.date}T${session.time}#${session.id}`;
}

/**
 * Calendario resuelto de un atleta.
 *
 *   personales + heredadas del grupo − sobrescritas − excluidas
 *
 * Reglas que NO son obvias y que el backend debe respetar igual:
 *
 *  · Una sobrescritura cuya sesión de grupo ya no existe (el entrenador la borró para
 *    todos), o cuyo grupo el atleta ha abandonado, NO desaparece: se degrada a sesión
 *    personal normal (`origin: personal`, sin divergencia). Es trabajo que alguien hizo
 *    para esa persona; borrárselo por un cambio de plantilla sería destruir datos como
 *    efecto colateral de otra cosa.
 *
 *  · Las EXCLUSIONES sólo afectan a sesiones de grupo. Una sobrescritura es personal:
 *    quitarla es un borrado de verdad, no una excepción, y por eso no se mira aquí.
 *
 *  · Si un atleta está en dos grupos que prescriben "la misma" sesión, salen las dos.
 *    Son dos prescripciones distintas de dos entrenadores distintos; deduplicarlas por
 *    parecido sería el frontend decidiendo qué entrena una persona.
 */
export function resolveAthleteSessions<T extends ScopedSessionRecord>(
  input: ResolveAthleteSessionsInput<T>,
): ResolvedSession<T>[] {
  const { athleteId, personalSessions, groupSessions, groups, exceptions } = input;

  // Grupos DE ESTE ATLETA, indexados por id.
  const memberGroups = new Map<string, TrainingGroupMembership>();
  for (const group of groups) {
    if (group.memberIds.includes(athleteId)) memberGroups.set(group.groupId, group);
  }

  // Sesiones de grupo por id: hacen falta para resolver la procedencia de las
  // sobrescrituras y para comparar versiones.
  const groupSessionById = new Map<string, T>();
  for (const session of groupSessions) {
    if (session.scope.kind === 'group') groupSessionById.set(session.id, session);
  }

  const mine = personalSessions.filter(
    (session) => session.scope.kind === 'athlete' && session.scope.athleteId === athleteId,
  );

  // Qué sesiones de grupo quedan tapadas por una personal de este atleta.
  const overridden = new Set<string>();
  for (const session of mine) {
    if (session.overrideOf) overridden.add(session.overrideOf);
  }

  // Qué sesiones de grupo ha quitado este atleta (sin borrárselas a nadie más).
  const removed = new Set<string>();
  for (const exception of exceptions) {
    if (exception.athleteId === athleteId && exception.kind === 'removed') {
      removed.add(exception.sessionId);
    }
  }

  const resolved: ResolvedSession<T>[] = [];

  // 1 · Todo lo personal del atleta, sobrescrituras incluidas.
  for (const session of mine) {
    const base = session.overrideOf ? groupSessionById.get(session.overrideOf) : undefined;
    const membership =
      base && base.scope.kind === 'group' ? memberGroups.get(base.scope.groupId) : undefined;

    if (base && membership) {
      resolved.push({
        ...session,
        origin: {
          kind: 'group',
          groupId: membership.groupId,
          groupName: membership.groupName,
        },
        overrideOf: session.overrideOf,
        // La de grupo ha cambiado desde que se sobrescribió: el atleta va por su cuenta.
        divergedFromGroup: base.version !== session.overrideBaseVersion,
      });
      continue;
    }

    resolved.push({
      ...session,
      origin: { kind: 'personal' },
      // Se conserva el puntero tal cual está guardado —el resolver no reescribe el
      // registro— pero sin base con la que comparar no hay divergencia que anunciar.
      overrideOf: session.overrideOf,
      divergedFromGroup: false,
    });
  }

  // 2 · Lo heredado de sus grupos, menos lo tapado y lo excluido.
  for (const session of groupSessions) {
    if (session.scope.kind !== 'group') continue;
    const membership = memberGroups.get(session.scope.groupId);
    if (!membership) continue;
    if (removed.has(session.id)) continue;
    if (overridden.has(session.id)) continue;

    resolved.push({
      ...session,
      origin: {
        kind: 'group',
        groupId: membership.groupId,
        groupName: membership.groupName,
      },
      overrideOf: null,
      divergedFromGroup: false,
    });
  }

  return resolved.sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
}

/**
 * Lo que entrena UN GRUPO: sus sesiones de ámbito grupo, con la procedencia puesta.
 *
 * No agrega las personales de los miembros. Mirando a un grupo, la pregunta es "¿qué le
 * he prescrito?", y meter ahí lo que cada uno hace por su cuenta convierte una lista
 * editable en un revoltijo donde tocar una fila puede significar dos cosas distintas.
 */
export function resolveGroupSessions<T extends ScopedSessionRecord>(
  groupId: string,
  groupSessions: readonly T[],
  groups: readonly TrainingGroupMembership[],
): ResolvedSession<T>[] {
  const membership = groups.find((group) => group.groupId === groupId);
  const groupName = membership?.groupName ?? groupId;

  return groupSessions
    .filter((session) => session.scope.kind === 'group' && session.scope.groupId === groupId)
    .map((session) => ({
      ...session,
      origin: { kind: 'group' as const, groupId, groupName },
      overrideOf: null,
      divergedFromGroup: false,
    }))
    .sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
}

/**
 * Atletas para los que una sesión de grupo NO es la que el grupo dice: los que la han
 * sobrescrito (con o sin divergencia) y los que la han excluido.
 *
 * Es lo que el entrenador necesita ver al editar en ámbito grupo — "esto no le llega
 * igual a 3 de tus 24" — y sale de los mismos datos, así que no justifica endpoint aparte.
 */
export function listGroupSessionDeviations<T extends ScopedSessionRecord>(
  groupSessionId: string,
  personalSessions: readonly T[],
  exceptions: readonly SessionException[],
): { overriddenBy: string[]; removedBy: string[] } {
  const overriddenBy: string[] = [];
  for (const session of personalSessions) {
    if (session.overrideOf === groupSessionId && session.scope.kind === 'athlete') {
      overriddenBy.push(session.scope.athleteId);
    }
  }
  const removedBy = exceptions
    .filter((exception) => exception.sessionId === groupSessionId && exception.kind === 'removed')
    .map((exception) => exception.athleteId);

  return { overriddenBy: overriddenBy.sort(), removedBy: removedBy.sort() };
}
