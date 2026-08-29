// API contract — SEMANA de un atleta o de un grupo (pantalla Atletas, panel derecho).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️
// El AppApi no expone la semana de un atleta concreto. Este contrato es la SPEC EJECUTABLE
// y el fixture/handler la implementa. Ruta prevista (el prefijo `/api/v1` lo pone apiClient):
//   GET athletes/week?subject=athlete|group&id=<id>&week=<ISO lunes>
//     → { subjectId, subjectKind, weekStartUtc, days: WeekDay[7], totals }
//
// Vive en SU PROPIO archivo, aparte de `athletes.contract.ts`, a propósito: el árbol está
// compartido con otros agentes y ese archivo se está tocando en paralelo. Un contrato nuevo
// en un fichero nuevo no genera conflicto con nadie.
//
// Decisiones de forma:
//
// 1. `days` tiene SIEMPRE 7 entradas, de lunes a domingo, incluso las vacías. Un array corto
//    obligaría a la vista a adivinar qué día falta, y la rejilla de la semana tiene siete
//    columnas pase lo que pase.
// 2. El sujeto puede ser un ATLETA o un GRUPO con la misma forma. Es lo que permite que la
//    columna izquierda mezcle personas y grupos sin que la derecha sepa cuál está pintando.
// 3. Los totales viajan calculados por día y por semana: la vista no suma. Igual que en el
//    roster, un total derivado en el cliente acaba discrepando en cuanto haya paginación.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

/**
 * QUIÉN es el sujeto de la semana.
 *
 * · `athlete` — alguien de TU roster (`GET athletes`). Tú le planificas, así que la semana
 *   trae plan (`totals.plannedTss > 0`), descansos decididos por ti y sesiones sin hacer.
 * · `group`   — un grupo entero: la semana compartida que el club entrena junto.
 * · `member`  — una persona de un grupo tuyo que NO entrena contigo (`GroupMember` con
 *   `athleteId: null`).
 *
 * ⚠️ BACKEND · POR QUÉ EXISTE `member` Y QUÉ TIENE QUE DEVOLVER.
 * Antes de esto la ficha desplegada de un miembro externo era OTRA pantalla —un gráfico de
 * barras de volumen por día y dos cifras— porque no había forma de pedir su semana. Dos
 * fichas distintas para el mismo gesto: el entrenador abría a dos personas de la misma
 * tabla y le contestaban cosas distintas. Ahora la ficha es UNA y este subject es lo que la
 * alimenta para todo el mundo.
 *
 * Qué devuelve el servidor para `member`, y qué NO:
 *  · SÍ las sesiones que esa persona ha REGISTRADO (`done: true`) — es lo mismo que ya
 *    alimenta `weeklyVolume` y `lastActivityAtUtc` en la tabla de miembros, sólo que
 *    repartido por días en vez de sumado.
 *  · SÍ el plan del GRUPO cuando el grupo tiene uno: es lo que sostiene la columna
 *    "Cumplimiento" de la tabla, así que la semana y la tabla tienen que salir del mismo
 *    sitio o se contradicen a 200 px de distancia.
 *  · NO el plan individual: nadie le ha planificado a esta persona. Cuando no hay plan,
 *    `totals.plannedTss` es 0 y la ficha lo DICE con palabras en vez de pintar un 0 %.
 *
 * AUTORIZACIÓN: ver la semana de un miembro se permite porque compartís grupo, así que la
 * petición manda `groupId`. Sin él el servidor no puede comprobar el vínculo y debe
 * responder 403 — no 200 con datos vacíos, que se leería como "no entrena".
 */
export const WeekSubjectKindSchema = z.enum(['athlete', 'group', 'member']);
export type WeekSubjectKind = z.infer<typeof WeekSubjectKindSchema>;

/** Una sesión colocada en un día concreto de la semana. */
export const WeekSessionSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    /** `code` del catálogo deportivo. Nunca un enum cerrado. */
    sport: z.string().min(1),
    durationMin: z.number().int().positive(),
    /** Carga de la sesión (Carga). Ausente cuando todavía no está estimada. */
    load: z.number().int().nonnegative().optional(),
    /** Resumen de una línea: "2000 m · Z1-Z2". */
    summary: z.string().optional(),
    /** `true` cuando el atleta ya la ha completado. */
    done: z.boolean(),
  })
  .strict();
export type WeekSession = z.infer<typeof WeekSessionSchema>;

/**
 * Un día. `rest` es descanso PLANIFICADO, que no es lo mismo que un día sin sesiones: uno
 * es una decisión del entrenador y el otro un hueco por llenar, y la rejilla los pinta
 * distinto porque significan cosas distintas.
 */
export const WeekDaySchema = z
  .object({
    dateUtc: z.string().datetime({ offset: true }),
    rest: z.boolean(),
    sessions: z.array(WeekSessionSchema),
    /** Carga total del día, ya sumada por el servidor. */
    totalLoad: z.number().int().nonnegative(),
  })
  .strict();
export type WeekDay = z.infer<typeof WeekDaySchema>;

export const WeekTotalsSchema = z
  .object({
    sessions: z.number().int().nonnegative(),
    minutes: z.number().int().nonnegative(),
    totalLoad: z.number().int().nonnegative(),
    /** Carga que el plan preveía para la semana: da escala a `totalLoad`. */
    plannedTss: z.number().int().nonnegative(),
  })
  .strict();
export type WeekTotals = z.infer<typeof WeekTotalsSchema>;

export const AthleteWeekSchema = z
  .object({
    subjectId: z.string().min(1),
    subjectKind: WeekSubjectKindSchema,
    /** Lunes de la semana pintada, en ISO. */
    weekStartUtc: z.string().datetime({ offset: true }),
    days: z.array(WeekDaySchema).length(7),
    totals: WeekTotalsSchema,
  })
  .strict();
export type AthleteWeek = z.infer<typeof AthleteWeekSchema>;

export interface AthleteWeekParams {
  subject: WeekSubjectKind;
  id: string;
  /** Lunes de la semana pedida (YYYY-MM-DD). Sin él, la semana en curso. */
  week?: string;
  /**
   * Grupo por el que se pide, OBLIGATORIO cuando `subject` es `member`: es lo que autoriza
   * la lectura (ver la semana de alguien que no es tuyo sólo se permite si compartís
   * grupo). Se ignora en los otros dos casos.
   */
  groupId?: string;
}

/** GET athletes/week → la semana del atleta, del grupo o del miembro indicado. */
export async function getAthleteWeek(params: AthleteWeekParams): Promise<AthleteWeek> {
  const searchParams: Record<string, string> = {
    subject: params.subject,
    id: params.id,
  };
  if (params.week) searchParams.week = params.week;
  if (params.groupId) searchParams.groupId = params.groupId;
  const response = await apiClient.get('athletes/week', { searchParams }).json();
  return AthleteWeekSchema.parse(response);
}
