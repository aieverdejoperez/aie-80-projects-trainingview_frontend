// API contract — GET /api/v1/calendars/{calendarId}/days/{date}
//
// DETALLE DEL DÍA del calendario (Figma 16893-16509, sidebar de detalle del día). Sirve
// todo lo que pinta la columna derecha cuando hay un día seleccionado:
//   · cabecera del día (número, día de la semana, fecha larga, badge de carga)
//   · SESIONES del día (icono de deporte + nombre + categoría/duración/ejercicios/TSS + hora)
//   · KPIs del día (volumen, TSS, carga, distancia, calorías, desnivel)
//   · TIEMPO EN ZONAS (Z1–Z5 en minutos + total)
//   · ESTADO DE FORMA (forma/CTL, fatiga/ATL, frescura/TSB)
//   · RESUMEN · SEMANA N (duración, distancia, nº sesiones, carga)
//
// `date` es la fecha local del día en formato ISO `YYYY-MM-DD` (no UTC datetime: el día es
// una unidad de calendario, no un instante).
//
// ── Estado backend ──────────────────────────────────────────────────────────
//   FRONTEND-FIRST: el backend AÚN no expone este endpoint. El mock/fixture ES la spec
//   ejecutable; el backend debe implementarlo 1:1 (camelCase). Vivirá en el módulo de
//   planning/calendario del backend (host AppApi).
//   TODO Pedro/Carles: dejar el stub transport-only en backend (rama TV-707_MOCK_FRONTEND)
//   con esta forma exacta y asignar la Necesidad a Pedro para la implementación real.
//
// ── Findings FE↔BE ──────────────────────────────────────────────────────────
//   F1 · Los KPIs y el resumen son AGREGADOS server-side (el backend calcula a partir de
//        las sesiones del día/semana). El fixture cuadra con calendar-view.json.
//   F2 · `zones` lista SIEMPRE las 5 zonas (Z1–Z5) en minutos; el total se deriva en la UI.
//   F3 · `loadLevel` clasifica la carga del día (badge "Carga alta/media/baja"); el color
//        del badge lo decide la UI por token (no viaja color).
//
// ENDURECIDO strict-by-default (patrón profile.contract.ts, CONTRACT_AUDIT §5/§6 D3).
//
// Estado: contrato + mock listos (spec ejecutable).

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';
import { CalendarSportSchema } from './calendar-view.contract';

/** Nivel de carga del día → badge "Carga alta | media | baja". */
export const CalendarLoadLevelSchema = z.enum(['alta', 'media', 'baja']);
export type CalendarLoadLevel = z.infer<typeof CalendarLoadLevelSchema>;

/** Una sesión del día (fila de la lista SESIONES del sidebar). */
export const CalendarDaySessionSchema = z
  .object({
    sessionId: z.string().uuid(),
    /** Disciplina → icono del tile (token `--color-sport-{sport}`). */
    sport: CalendarSportSchema,
    /** Nombre de la sesión (p.ej. "Fuerza · core"). */
    title: z.string().min(1),
    /** Categoría legible (p.ej. "Fuerza", "Carrera", "Natación"). */
    category: z.string().min(1),
    /** Duración de la sesión en minutos. */
    durationMin: z.number().int().nonnegative(),
    /** Nº de ejercicios (sesiones de fuerza). Omitible para otras disciplinas. */
    exercises: z.number().int().nonnegative().optional(),
    /** Carga TSS de la sesión. */
    tss: z.number().nonnegative(),
    /** Hora de inicio local "HH:mm" (p.ej. "07:00"). */
    timeLabel: z.string().min(1),
  })
  .strict();
export type CalendarDaySession = z.infer<typeof CalendarDaySessionSchema>;

/** Minutos por zona de intensidad (Z1–Z5) — barra TIEMPO EN ZONAS. */
export const CalendarDayZonesSchema = z
  .object({
    z1Min: z.number().int().nonnegative(),
    z2Min: z.number().int().nonnegative(),
    z3Min: z.number().int().nonnegative(),
    z4Min: z.number().int().nonnegative(),
    z5Min: z.number().int().nonnegative(),
  })
  .strict();
export type CalendarDayZones = z.infer<typeof CalendarDayZonesSchema>;

/** KPIs agregados del día (cuadrícula VOLUMEN / TSS / CARGA / DISTANCIA / CALORÍAS / DESNIVEL). */
export const CalendarDayKpisSchema = z
  .object({
    /** Volumen total del día en minutos (UI lo formatea "2h 45m"). */
    volumeMin: z.number().int().nonnegative(),
    /** TSS total del día. */
    tss: z.number().nonnegative(),
    /** Carga cualitativa del día (reusa el nivel del badge). */
    loadLevel: CalendarLoadLevelSchema,
    /** Distancia total del día en km. */
    distanceKm: z.number().nonnegative(),
    /** Calorías totales del día. */
    calories: z.number().int().nonnegative(),
    /** Desnivel positivo acumulado en metros. */
    elevationM: z.number().int().nonnegative(),
  })
  .strict();
export type CalendarDayKpis = z.infer<typeof CalendarDayKpisSchema>;

/** Estado de forma del día (modelo CTL/ATL/TSB). */
export const CalendarDayFormSchema = z
  .object({
    /** Forma (CTL). */
    fitness: z.number(),
    /** Fatiga (ATL). */
    fatigue: z.number(),
    /** Frescura (TSB = CTL − ATL); puede ser negativa. */
    freshness: z.number(),
    /** Etiqueta cualitativa (p.ej. "Cargado · listo para asimilar"). */
    statusLabel: z.string().min(1),
  })
  .strict();
export type CalendarDayForm = z.infer<typeof CalendarDayFormSchema>;

/** Resumen de la semana a la que pertenece el día (RESUMEN · SEMANA N). */
export const CalendarWeekSummarySchema = z
  .object({
    /** Nº de semana del año (ISO). */
    weekNumber: z.number().int().positive(),
    /** Duración total de la semana en minutos (UI formatea "9h 20m"). */
    durationMin: z.number().int().nonnegative(),
    /** Distancia total de la semana en km. */
    distanceKm: z.number().nonnegative(),
    /** Nº de sesiones de la semana. */
    sessions: z.number().int().nonnegative(),
    /** Carga total de la semana (TSS). */
    loadTss: z.number().nonnegative(),
  })
  .strict();
export type CalendarWeekSummary = z.infer<typeof CalendarWeekSummarySchema>;

export const CalendarDayResponseSchema = z
  .object({
    /** Fecha del día, ISO `YYYY-MM-DD` (eco del request). */
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    /** Nivel de carga del día → badge de cabecera. */
    loadLevel: CalendarLoadLevelSchema,
    /** Sesiones del día (lista SESIONES). */
    sessions: z.array(CalendarDaySessionSchema),
    /** KPIs agregados del día. */
    kpis: CalendarDayKpisSchema,
    /** Minutos por zona de intensidad. */
    zones: CalendarDayZonesSchema,
    /** Estado de forma del día. */
    form: CalendarDayFormSchema,
    /** Resumen de la semana del día. */
    weekSummary: CalendarWeekSummarySchema,
  })
  .strict();
export type CalendarDayResponse = z.infer<typeof CalendarDayResponseSchema>;

export interface CalendarDayRequest {
  /** Calendario al que pertenece el día. */
  calendarId: string;
  /** Fecha local del día, ISO `YYYY-MM-DD`. */
  date: string;
}

export async function getCalendarDay(params: CalendarDayRequest): Promise<CalendarDayResponse> {
  const response = await apiClient.get(`calendars/${params.calendarId}/days/${params.date}`).json();
  return CalendarDayResponseSchema.parse(response);
}
