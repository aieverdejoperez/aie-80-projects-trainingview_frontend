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

export const WeekSubjectKindSchema = z.enum(['athlete', 'group']);
export type WeekSubjectKind = z.infer<typeof WeekSubjectKindSchema>;

/** Una sesión colocada en un día concreto de la semana. */
export const WeekSessionSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    /** `code` del catálogo deportivo. Nunca un enum cerrado. */
    sport: z.string().min(1),
    durationMin: z.number().int().positive(),
    /** Carga de la sesión (TSS). Ausente cuando todavía no está estimada. */
    tss: z.number().int().nonnegative().optional(),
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
    loadTss: z.number().int().nonnegative(),
  })
  .strict();
export type WeekDay = z.infer<typeof WeekDaySchema>;

export const WeekTotalsSchema = z
  .object({
    sessions: z.number().int().nonnegative(),
    minutes: z.number().int().nonnegative(),
    loadTss: z.number().int().nonnegative(),
    /** Carga que el plan preveía para la semana: da escala a `loadTss`. */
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
}

/** GET athletes/week → la semana del atleta o del grupo indicado. */
export async function getAthleteWeek(params: AthleteWeekParams): Promise<AthleteWeek> {
  const searchParams: Record<string, string> = { subject: params.subject, id: params.id };
  if (params.week) searchParams.week = params.week;
  const response = await apiClient.get('athletes/week', { searchParams }).json();
  return AthleteWeekSchema.parse(response);
}
