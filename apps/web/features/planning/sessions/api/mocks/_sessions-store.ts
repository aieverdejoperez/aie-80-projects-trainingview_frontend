// Store en memoria del mock de SESIONES, con el modelo de ÁMBITO de verdad.
//
// QUÉ SUSTITUYE
// Hasta ahora el calendario de un atleta se DERIVABA por hash de su id: se desplazaban
// las fechas del fixture y se tiraba una de cada tres sesiones. Servía para ver que el
// carril cambiaba algo, y nada más: dos atletas compartían el id de una sesión (abrirla
// llevaba a la de otro), no había forma de representar "esto se lo he mandado al grupo",
// y por tanto tampoco de probar la sobrescritura ni la exclusión. Aquí ya no hay
// derivación: hay REGISTROS, con su ámbito, y una función pura que los resuelve
// (`../../lib/resolve-athlete-sessions.ts`).
//
// FECHAS RELATIVAS A LA SEMANA EN CURSO
// Las sesiones sembradas se colocan sobre el LUNES de esta semana. Un fixture con fechas
// absolutas caduca en siete días y deja el calendario vacío, y un calendario vacío en
// pantalla no se distingue de uno roto: se pierde media tarde averiguando que sólo era
// el fixture. El desplazamiento se calcula UNA vez al cargar el módulo, así que dentro
// de una sesión de navegador el store es estable.
//
// EL BACKEND REAL
// Este store es la especificación de las tablas que Training necesita: `sessions` con
// `scope` + `override_of` + `override_base_version` + `version`, `group_members`, y
// `session_exceptions`. Cuando existan, este archivo se borra entero.

import {
  type ResolvedSession,
  type TrainingGroupMembership,
  resolveAthleteSessions,
  resolveGroupSessions,
} from '../../lib/resolve-athlete-sessions';
import type { SessionException, SessionScope } from '../contracts/session-scope.contract';
import type {
  ChatMessage,
  SessionBlock,
  SessionStatus,
  TrainingSession,
} from '../contracts/sessions.contract';
import sessionsFx from './fixtures/sessions.json';
import groupsFx from './fixtures/training-groups.json';

/**
 * El atleta del fixture original, o sea "yo". Los mirrors de actividades ya lo tratan
 * como el usuario autenticado; se exporta para no tenerlo escrito en dos sitios.
 */
export const MOCK_SELF_ATHLETE_ID = 'marti';

/**
 * Temporada de muestra del fixture de calendario. Todo lo que se siembra aquí nace en
 * ella para que el filtro `seasonId` del calendario no lo deje fuera: con la temporada
 * de la maqueta antigua ('tri-2024') las sesiones existían pero no salían en pantalla,
 * y eso es peor que no sembrarlas.
 */
export const SAMPLE_SEASON_ID = '2d580000-0000-4000-8000-000000000001';

// ─── Registro almacenado ─────────────────────────────────────────────────────

/**
 * Una sesión tal y como la guarda el backend: con su ÁMBITO, no con un dueño.
 *
 * `version` sube en cada escritura y `overrideBaseVersion` congela la que tenía la
 * sesión de grupo cuando alguien la sobrescribió. Comparar esos dos enteros es todo lo
 * que hace falta para saber si el atleta se ha quedado con una versión vieja
 * (`divergedFromGroup`). Un timestamp habría valido casi siempre, que en un aviso al
 * usuario no es suficiente.
 */
export interface StoredSession {
  id: string;
  scope: SessionScope;
  seasonId: string;
  date: string;
  time: string;
  sportId: string;
  specificSportId?: string;
  intensityProfileId?: string;
  materialProfileId?: string;
  title?: string;
  blocks: SessionBlock[];
  chat: ChatMessage[];
  status: SessionStatus;
  overrideOf: string | null;
  overrideBaseVersion: number | null;
  version: number;
}

// ─── Semana en curso ─────────────────────────────────────────────────────────

/**
 * Lunes de la semana en curso, en hora LOCAL. `toISOString()` sobre una fecha local
 * pasa por UTC y en España devuelve el día anterior para cualquier hora antes de las
 * 01:00/02:00: la sesión del lunes acabaría sembrada en domingo.
 */
function mondayOfCurrentWeek(): Date {
  const now = new Date();
  const weekday = now.getDay(); // 0 = domingo
  const delta = weekday === 0 ? -6 : 1 - weekday;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + delta);
  monday.setHours(0, 0, 0, 0);
  return monday;
}

const MONDAY = mondayOfCurrentWeek();

/** `dayOffset` 0..6 sobre el lunes de esta semana → `YYYY-MM-DD` local. */
export function weekDate(dayOffset: number): string {
  const day = new Date(MONDAY.getFullYear(), MONDAY.getMonth(), MONDAY.getDate() + dayOffset);
  const month = String(day.getMonth() + 1).padStart(2, '0');
  const date = String(day.getDate()).padStart(2, '0');
  return `${day.getFullYear()}-${month}-${date}`;
}

// ─── Siembra ─────────────────────────────────────────────────────────────────

interface SeedSession {
  id: string;
  dayOffset: number;
  time: string;
  sportId: string;
  title: string;
  durationMin: number;
  distanceM: number;
}

/**
 * Un bloque único con los totales de la siembra. La cabecera del listado DERIVA
 * `durationMin`/`distanceM` de los bloques (no los persiste), así que sin bloque una
 * sesión sembrada saldría sin duración y el calendario la pintaría de altura cero.
 */
function seedBlock(seed: SeedSession): SessionBlock {
  return {
    id: `${seed.id}-b1`,
    kind: 'mainset',
    label: seed.title,
    durationMin: seed.durationMin,
    ...(seed.distanceM > 0 ? { distanceM: seed.distanceM } : {}),
    expanded: false,
    selected: false,
  };
}

function fromSeed(seed: SeedSession, scope: SessionScope, status: SessionStatus): StoredSession {
  return {
    id: seed.id,
    scope,
    seasonId: SAMPLE_SEASON_ID,
    date: weekDate(seed.dayOffset),
    time: seed.time,
    sportId: seed.sportId,
    title: seed.title,
    blocks: [seedBlock(seed)],
    chat: [],
    status,
    overrideOf: null,
    overrideBaseVersion: null,
    version: 1,
  };
}

const sessions: StoredSession[] = [];
const exceptions: SessionException[] = [];

// 1 · El fixture histórico (marti / laia / nico). Se conserva tal cual —con sus fechas
//     y su temporada— porque el editor y los tests de la máquina de estados lo abren por
//     id. Su `athleteId` se traduce a ámbito atleta: es el mismo dato, mejor dicho.
for (const raw of sessionsFx as unknown as Array<TrainingSession & { athleteId: string }>) {
  sessions.push({
    id: raw.id,
    scope: { kind: 'athlete', athleteId: raw.athleteId },
    seasonId: raw.seasonId,
    date: raw.date,
    time: raw.time,
    sportId: raw.sportId,
    specificSportId: raw.specificSportId,
    intensityProfileId: raw.intensityProfileId,
    materialProfileId: raw.materialProfileId,
    title: raw.title,
    blocks: (raw.blocks ?? []) as SessionBlock[],
    chat: (raw.chat ?? []) as ChatMessage[],
    status: raw.status ?? 'planned',
    overrideOf: null,
    overrideBaseVersion: null,
    version: 1,
  });
}

// 2 · Grupos, su pertenencia y lo que le han prescrito a cada uno.
const groups: TrainingGroupMembership[] = groupsFx.groups.map((group) => ({
  groupId: group.id,
  groupName: group.name,
  memberIds: group.memberIds,
}));

for (const group of groupsFx.groups) {
  for (const seed of group.sessions as SeedSession[]) {
    sessions.push(fromSeed(seed, { kind: 'group', groupId: group.id }, 'scheduled'));
  }
}

// 3 · Lo personal de cada atleta del roster.
for (const athlete of groupsFx.athletes) {
  for (const seed of athlete.sessions as SeedSession[]) {
    sessions.push(fromSeed(seed, { kind: 'athlete', athleteId: athlete.id }, 'planned'));
  }
}

// 4 · Sobrescrituras: sesiones PERSONALES que apuntan a una de grupo. Nacen con la
//     versión que la de grupo tiene en ese momento.
for (const override of groupsFx.overrides) {
  const base = sessions.find((session) => session.id === override.overrideOf);
  const created = fromSeed(
    override as SeedSession,
    { kind: 'athlete', athleteId: override.athleteId },
    'planned',
  );
  created.overrideOf = override.overrideOf;
  created.overrideBaseVersion = base?.version ?? null;
  sessions.push(created);
}

// 5 · Exclusiones por atleta.
for (const exception of groupsFx.exceptions as SessionException[]) {
  exceptions.push({ ...exception });
}

// 6 · Y AHORA el entrenador edita alguna sesión de grupo que ya estaba sobrescrita: eso
//     sube su `version` y deja divergente a quien la había tocado. Se hace al final, y no
//     con un flag en el registro, porque es exactamente la secuencia real —primero el
//     atleta se desvía, después el grupo cambia— y así el caso divergente se ve al
//     arrancar la app sin tener que reproducirlo a mano.
for (const groupSessionId of groupsFx.divergentGroupSessionIds) {
  const base = sessions.find((session) => session.id === groupSessionId);
  if (base) base.version += 1;
}

// ─── Lecturas ────────────────────────────────────────────────────────────────

export function listGroups(): TrainingGroupMembership[] {
  return groups;
}

export function findGroup(groupId: string): TrainingGroupMembership | undefined {
  return groups.find((group) => group.groupId === groupId);
}

export function listStoredSessions(): StoredSession[] {
  return sessions;
}

export function listExceptions(): SessionException[] {
  return exceptions;
}

export function findStoredSession(id: string): StoredSession | undefined {
  return sessions.find((session) => session.id === id);
}

function personalSessions(): StoredSession[] {
  return sessions.filter((session) => session.scope.kind === 'athlete');
}

function groupSessions(): StoredSession[] {
  return sessions.filter((session) => session.scope.kind === 'group');
}

/**
 * Calendario RESUELTO de un atleta. Toda la semántica vive en la función pura; aquí
 * sólo se le pasan los cuatro conjuntos que necesita.
 */
export function resolvedSessionsForAthlete(athleteId: string): ResolvedSession<StoredSession>[] {
  return resolveAthleteSessions({
    athleteId,
    personalSessions: personalSessions(),
    groupSessions: groupSessions(),
    groups,
    exceptions,
  });
}

/** Lo que entrena un grupo: sólo sus sesiones de ámbito grupo. */
export function resolvedSessionsForGroup(groupId: string): ResolvedSession<StoredSession>[] {
  return resolveGroupSessions(groupId, groupSessions(), groups);
}

/**
 * Sesiones del usuario autenticado (`self`). Antes el listado sin `athleteId` devolvía
 * el store ENTERO —las de marti, las de laia y las de nico juntas—; con el ámbito eso
 * ya no hace falta disimularlo: `self` es un atleta más y se resuelve igual que
 * cualquier otro, grupos incluidos.
 */
export function resolvedSessionsForSelf(): ResolvedSession<StoredSession>[] {
  return resolvedSessionsForAthlete(MOCK_SELF_ATHLETE_ID);
}

// ─── Escrituras ──────────────────────────────────────────────────────────────

export function insertStoredSession(session: StoredSession): StoredSession {
  sessions.push(session);
  return session;
}

/** Aplica un parche y SUBE la versión: es lo que delata la divergencia después. */
export function updateStoredSession(
  id: string,
  patch: Partial<StoredSession>,
): StoredSession | undefined {
  const index = sessions.findIndex((session) => session.id === id);
  if (index === -1) return undefined;
  const current = sessions[index];
  if (!current) return undefined;
  const updated: StoredSession = {
    ...current,
    ...patch,
    version: current.version + 1,
  };
  sessions[index] = updated;
  return updated;
}

export function removeStoredSession(id: string): boolean {
  const index = sessions.findIndex((session) => session.id === id);
  if (index === -1) return false;
  sessions.splice(index, 1);
  // Las excepciones que apuntaban a ella dejan de tener sentido: si se quedaran,
  // resucitar una sesión de grupo con el mismo id la traería ya excluida para alguien.
  for (let i = exceptions.length - 1; i >= 0; i--) {
    if (exceptions[i]?.sessionId === id) exceptions.splice(i, 1);
  }
  return true;
}

/** Registra la exclusión de un atleta. Idempotente: repetirla no duplica. */
export function addException(exception: SessionException): SessionException {
  const existing = exceptions.find(
    (candidate) =>
      candidate.athleteId === exception.athleteId &&
      candidate.sessionId === exception.sessionId &&
      candidate.kind === exception.kind,
  );
  if (existing) return existing;
  exceptions.push(exception);
  return exception;
}

/** Id nuevo. `crypto.randomUUID` cuando existe; si no, algo único y legible. */
export function newSessionId(prefix = 'sess'): string {
  return (
    globalThis.crypto?.randomUUID?.() ??
    `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`
  );
}
