// API contract — GET /api/v1/calendars/{calendarId}/summary?fromUtc=...&toUtc=...
//
// Resumen agregado de un calendario en un rango UTC (Necesidad TV-707, visión CEO Martí):
// volumen (nº de eventos), tiempo total (min), carga total, y el desglose por bloque
// (deportiva | profesional | alimentacion). Es la FUENTE DE VERDAD para el backend.
//
// ── Estado backend ──────────────────────────────────────────────────────────
//   FRONTEND-FIRST: el backend AÚN no expone GET /api/v1/calendars/{id}/summary. El
//   mock/fixture ES la spec ejecutable; el backend debe implementar este endpoint 1:1
//   (camelCase). Los totales son la SUMA de los eventos del calendario en el rango (el
//   backend los calcula server-side; el fixture cuadra con calendar-view.json).
//
// ── Findings FE↔BE ──────────────────────────────────────────────────────────
//   F1 · Invariante de cuadre: `volume` == suma de `byBlock[].volume`; `totalTimeMin` ==
//        suma de `byBlock[].totalTimeMin`; `totalLoad` == suma de `byBlock[].totalLoad`.
//        El backend debe garantizarlo (el fixture lo respeta).
//   F2 · `byBlock` lista SOLO los bloques con eventos en el rango (no fuerza los 3); la UI
//        rellena los ausentes a cero si quiere mostrarlos.
//
// ENDURECIDO strict-by-default (patrón profile.contract.ts, CONTRACT_AUDIT §5/§6 D3).
//
// Estado: contrato + mock listos (spec ejecutable).

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';
import { CalendarBlockSchema } from './calendar-view.contract';

export const CalendarBlockSummarySchema = z
  .object({
    block: CalendarBlockSchema,
    /** Nº de eventos del bloque en el rango. */
    volume: z.number().int().nonnegative(),
    /** Tiempo total del bloque en minutos. */
    totalTimeMin: z.number().int().nonnegative(),
    /** Carga total del bloque. */
    totalLoad: z.number().nonnegative(),
  })
  .strict();
export type CalendarBlockSummary = z.infer<typeof CalendarBlockSummarySchema>;

export const CalendarSummaryResponseSchema = z
  .object({
    /** Volumen total: nº de eventos en el rango. */
    volume: z.number().int().nonnegative(),
    /** Tiempo total en minutos (suma de durationMin de los eventos del rango). */
    totalTimeMin: z.number().int().nonnegative(),
    /** Carga total (suma de load de los eventos del rango). */
    totalLoad: z.number().nonnegative(),
    /** Desglose por bloque (deportiva | profesional | alimentacion). */
    byBlock: z.array(CalendarBlockSummarySchema),
  })
  .strict();
export type CalendarSummaryResponse = z.infer<typeof CalendarSummaryResponseSchema>;

export interface CalendarSummaryRequest {
  /** Calendario a resumir. */
  calendarId: string;
  /** Inicio del rango, ISO 8601 en UTC (offset Z). */
  fromUtc: string;
  /** Fin del rango, ISO 8601 en UTC (offset Z). */
  toUtc: string;
}

export async function getCalendarSummary(
  params: CalendarSummaryRequest,
): Promise<CalendarSummaryResponse> {
  const response = await apiClient
    .get(`calendars/${params.calendarId}/summary`, {
      searchParams: { fromUtc: params.fromUtc, toUtc: params.toUtc },
    })
    .json();
  return CalendarSummaryResponseSchema.parse(response);
}
