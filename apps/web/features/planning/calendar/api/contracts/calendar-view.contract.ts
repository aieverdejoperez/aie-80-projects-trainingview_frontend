// API contract — GET /api/v1/activities/calendar?calendarId=...&fromUtc=...&toUtc=...
//
// Vista de calendario ENRIQUECIDA (Necesidad TV-707, visión CEO Martí): cabeceras de
// eventos (entrenos / actividades) del usuario, scopeadas por `calendarId`, en un rango
// UTC. Esta es la FUENTE DE VERDAD para que el backend implemente el DTO enriquecido 1:1.
//
// ── Estado backend ──────────────────────────────────────────────────────────
//   El backend HOY expone una versión LEAN de este endpoint:
//     backend/src/apps/webApi/Endpoints/TrainingSession/ActivityEndpoints.cs
//       activities.MapGet("/calendar", ... GetCalendarView ...)  [RequireAuthorization]
//     → IReadOnlyList<CalendarEventHeader> (8 campos: eventId, sourceModule, eventType,
//       userId, title, startAtUtc, endAtUtc, subtitle).
//   Este contrato ENRIQUECE ese DTO con los campos que pide Martí (calendarId, block,
//   load, durationMin, position). El backend debe ampliar CalendarEventHeader (o exponer
//   un DTO de vista) para servir estos campos. Hasta entonces lo resuelve MSW (fixture).
//
// ── Findings FE↔BE ──────────────────────────────────────────────────────────
//   F1 · `subtitle` se modela `.nullable()` (NO `.optional()`): el record .NET serializa
//        SIEMPRE la propiedad (null cuando no hay valor), nunca la omite.
//   F2 · Campos enriquecidos (calendarId/block/load/durationMin/position) son
//        FRONTEND-FIRST: el backend AÚN no los expone. El mock/fixture ES la spec; el
//        backend debe añadirlos al DTO de calendario sin cambiar la forma (camelCase).
//   F3 · `position` ordena el evento dentro del día/lane (render determinista). `block`
//        agrupa visualmente las 3 áreas de vida del atleta (deportiva/profesional/
//        alimentación). `load` (carga) y `durationMin` alimentan el panel de resumen.
//
// ENDURECIDO strict-by-default (patrón profile.contract.ts, CONTRACT_AUDIT §5/§6 D3).
//
// Estado: contrato + mock listos (spec ejecutable).

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

/** Bloque/área de vida del atleta al que pertenece el evento (visión Martí). */
export const CalendarBlockSchema = z.enum(['deportiva', 'profesional', 'alimentacion']);
export type CalendarBlock = z.infer<typeof CalendarBlockSchema>;

/**
 * Disciplina del evento — alimenta el ICONO + COLOR del chip de sesión en la grid de mes
 * (Figma 16893-16509). Coincide 1:1 con `SportGlyphName` del set oficial de pictogramas
 * (shared/ui SportGlyph) y con los tokens `--color-sport-*`. FRONTEND-FIRST y aditivo:
 * `.optional()` para no romper consumidores ni el DTO lean actual del backend.
 */
export const CalendarSportSchema = z.enum([
  'running',
  'cycling',
  'swimming',
  'strength',
  'trail',
  'triathlon',
  'yoga',
  'climbing',
]);
export type CalendarSport = z.infer<typeof CalendarSportSchema>;

export const CalendarEventHeaderSchema = z
  .object({
    eventId: z.string().uuid(),
    /** Calendario al que pertenece el evento (multi-calendario, sin máximo). */
    calendarId: z.string().uuid(),
    /** Módulo origen del evento (p.ej. "TrainingSession"). */
    sourceModule: z.string().min(1),
    /** Tipo de evento (p.ej. "ActivityScheduled"). */
    eventType: z.string().min(1),
    userId: z.string().uuid(),
    title: z.string(),
    startAtUtc: z.string().datetime({ offset: true }),
    endAtUtc: z.string().datetime({ offset: true }),
    /** `string? = null` en el record .NET → serializado siempre, nullable, no omitido. */
    subtitle: z.string().nullable(),
    /** Bloque/área (deportiva | profesional | alimentacion) — agrupación visual. */
    block: CalendarBlockSchema,
    /** Carga del evento (TSS-like). Alimenta el resumen (totalLoad). */
    load: z.number().nonnegative(),
    /** Duración del evento en minutos. Alimenta el resumen (totalTimeMin). */
    durationMin: z.number().int().nonnegative(),
    /** Orden del evento dentro del día/lane (render determinista). */
    position: z.number().int().nonnegative(),
    // ── Campos ENRIQUECIDOS del chip de la grid de mes (Figma 16893-16509) ───────
    // ADITIVOS y `.optional()`: el DTO lean del backend aún no los expone; el chip
    // degrada con elegancia si faltan (sin icono de deporte / sin distancia / sin uds).
    /** Disciplina → icono + color del chip (token `--color-sport-{sport}`). */
    sport: CalendarSportSchema.optional(),
    /** Custom SVG representation of the sport/event icon from database */
    customIconSvg: z.string().optional(),
    /** Distancia del evento en km (chip: "42 km"). Omitible (fuerza, trabajo…). */
    distanceKm: z.number().nonnegative().optional(),
    /** Volumen en "unidades de carga" del evento (chip: "210 Uds"). Omitible. */
    volumeUnits: z.number().int().nonnegative().optional(),
    /** Estado de la sesión/actividad para aplicar diseño (programada/realizada/planificada). */
    status: z.enum(['planned', 'completed', 'skipped', 'draft']).optional(),
  })
  .strict();
export type CalendarEventHeader = z.infer<typeof CalendarEventHeaderSchema>;

/** La respuesta es un array directo de cabeceras de evento. */
export const CalendarViewResponseSchema = z.array(CalendarEventHeaderSchema);
export type CalendarViewResponse = z.infer<typeof CalendarViewResponseSchema>;

export interface CalendarViewRequest {
  /** Calendario a visualizar (scope multi-calendario). */
  calendarId: string;
  /** Inicio del rango, ISO 8601 en UTC (offset Z). */
  fromUtc: string;
  /** Fin del rango, ISO 8601 en UTC (offset Z). */
  toUtc: string;
}

export async function getCalendarView(params: CalendarViewRequest): Promise<CalendarViewResponse> {
  const response = await apiClient
    .get('activities/calendar', {
      searchParams: {
        calendarId: params.calendarId,
        fromUtc: params.fromUtc,
        toUtc: params.toUtc,
      },
    })
    .json();
  return CalendarViewResponseSchema.parse(response);
}
