// API contract — GET /api/v1/activities/calendar?fromUtc=...&toUtc=...
//
// Vista de calendario: cabeceras de eventos (entrenos / actividades) del usuario en un
// rango UTC. El backend YA expone este endpoint:
//   backend/src/Apps/AppApi/Endpoints/TrainingSession/ActivityEndpoints.cs
//     activities.MapGet("/calendar", ... GetCalendarView ...)  [RequireAuthorization]
//   → IReadOnlyList<CalendarEventHeader> (SharedKernel.Calendar.CalendarEventHeader)
//
// ENDURECIDO strict-by-default (patrón profile.contract.ts, CONTRACT_AUDIT §5/§6 D3).
//
// ── Verdad del backend (read-only review) ──────────────────────────────────
//   CalendarEventHeader (src/Shared/Kernel/Calendar/CalendarEventHeader.cs):
//     Guid EventId, string SourceModule, string EventType, Guid UserId, string Title,
//     DateTimeOffset StartAtUtc, DateTimeOffset EndAtUtc, string? Subtitle = null.
//   → 8 campos. `Subtitle` es el ÚNICO opcional en valor (nullable C#). El host
//     serializa camelCase y devuelve un ARRAY directo (no envuelto en objeto).
//
// ── Findings FE↔BE ──────────────────────────────────────────────────────────
//   F1 · `subtitle` se modela `.nullable()` (NO `.optional()`): el record .NET
//        serializa SIEMPRE la propiedad (como null cuando no hay valor), nunca la
//        omite. Quitar `.optional()` alinea el contrato a la verdad del wire.
//   F2 · El render rico del calendario (type/status/source/duración) lo aporta el
//        store local (lib/data/calendar-store); el contrato es solo cabecera lean.
//        El swap store→contrato requiere ENRIQUECER este DTO en backend. No se falsea.
//
// Estado: contrato + mock listos (spec ejecutable).

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

export const CalendarEventHeaderSchema = z
  .object({
    eventId: z.string().uuid(),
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
  })
  .strict();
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
