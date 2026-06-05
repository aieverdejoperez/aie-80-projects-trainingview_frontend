// API contract — GET /api/v1/activities/calendar?fromUtc=...&toUtc=...
//
// Vista de calendario: cabeceras de eventos (entrenos / actividades) del usuario en un
// rango UTC. El backend YA expone este endpoint:
//   backend/src/Apps/AppApi/Endpoints/TrainingSession/ActivityEndpoints.cs
//     activities.MapGet("/calendar", ... GetCalendarView ...)  [RequireAuthorization]
//   → IReadOnlyList<CalendarEventHeader> (SharedKernel.Calendar.CalendarEventHeader)
//
// Casing: el host .NET serializa camelCase por defecto (el record no lleva
// [JsonPropertyName]) y devuelve un ARRAY directo (no envuelto en objeto).
//
// Estado: contrato + mock listos (spec ejecutable). La UI del calendario (components/
// planning/calendar/*) aún consume lib/data/calendar-mocks.ts; su migración a este
// contrato es trabajo aparte (no incluido aquí).

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

export const CalendarEventHeaderSchema = z.object({
  eventId: z.string().uuid(),
  /** Módulo origen del evento (p.ej. "TrainingSession"). */
  sourceModule: z.string(),
  /** Tipo de evento (p.ej. "ActivityScheduled"). */
  eventType: z.string(),
  userId: z.string().uuid(),
  title: z.string(),
  startAtUtc: z.string().datetime({ offset: true }),
  endAtUtc: z.string().datetime({ offset: true }),
  subtitle: z.string().nullable().optional(),
});
export type CalendarEventHeader = z.infer<typeof CalendarEventHeaderSchema>;

/** La respuesta es un array directo de cabeceras de evento. */
export const CalendarViewResponseSchema = z.array(CalendarEventHeaderSchema);
export type CalendarViewResponse = z.infer<typeof CalendarViewResponseSchema>;

export interface CalendarViewRequest {
  /** Inicio del rango, ISO 8601 en UTC (offset Z). */
  fromUtc: string;
  /** Fin del rango, ISO 8601 en UTC (offset Z). */
  toUtc: string;
}

export async function getCalendarView(params: CalendarViewRequest): Promise<CalendarViewResponse> {
  const response = await apiClient
    .get('activities/calendar', {
      searchParams: { fromUtc: params.fromUtc, toUtc: params.toUtc },
    })
    .json();
  return CalendarViewResponseSchema.parse(response);
}
