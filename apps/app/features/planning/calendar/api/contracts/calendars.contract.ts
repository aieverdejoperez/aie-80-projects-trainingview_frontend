// API contract — GET /api/v1/calendars
//
// Lista de calendarios del usuario (Necesidad TV-707, visión CEO Martí): un usuario
// tiene >1 calendario, SIN máximo. La vista de calendario se scopea por `calendarId`
// (ver calendar-view.contract.ts). Esta es la FUENTE DE VERDAD para el backend.
//
// ── Estado backend ──────────────────────────────────────────────────────────
//   FRONTEND-FIRST: el backend AÚN no expone GET /api/v1/calendars. El mock/fixture ES
//   la spec ejecutable; el backend debe implementar este endpoint 1:1 (camelCase, array
//   directo). Vivirá en el módulo de planning/calendario del backend.
//
// ── Findings FE↔BE ──────────────────────────────────────────────────────────
//   F1 · Exactamente un calendario lleva `isDefault: true` (invariante de negocio que el
//        backend debe garantizar). El frontend selecciona el default al cargar.
//   F2 · `color` es un token semántico de marca (no hex) para teñir el calendario en la
//        UI; `description` es nullable (no todos los calendarios lo tienen).
//
// ENDURECIDO strict-by-default (patrón profile.contract.ts, CONTRACT_AUDIT §5/§6 D3).
//
// Estado: contrato + mock listos (spec ejecutable).

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

export const CalendarSchema = z
  .object({
    calendarId: z.string().uuid(),
    /** Nombre legible del calendario (p.ej. "Temporada Triatlón 2026"). */
    name: z.string().min(1),
    /** Calendario por defecto del usuario. Invariante: exactamente uno = true. */
    isDefault: z.boolean(),
    /** Descripción opcional; nullable (serializado siempre, no omitido). */
    description: z.string().nullable(),
    /** Token semántico de marca para teñir el calendario en la UI (no hex). */
    color: z.string().min(1),
    /** Nº de eventos del calendario (resumen ligero para el selector). */
    eventCount: z.number().int().nonnegative(),
  })
  .strict();
export type Calendar = z.infer<typeof CalendarSchema>;

/** La respuesta es un array directo de calendarios. */
export const CalendarsResponseSchema = z.array(CalendarSchema);
export type CalendarsResponse = z.infer<typeof CalendarsResponseSchema>;

export async function getCalendars(): Promise<CalendarsResponse> {
  const response = await apiClient.get('calendars').json();
  return CalendarsResponseSchema.parse(response);
}

// ─────────────────────────────────────────────────────────────────────────────
// CRUD multi-calendario (Necesidad TV-708: "entidad Calendar + CRUD multi-calendario").
//
// El usuario puede crear / renombrar / borrar calendarios SIN máximo (visión Martí).
// Estos contratos son la FUENTE DE VERDAD ejecutable para el backend; el mock MSW los
// sirve 1:1 mientras el módulo real + PostgreSQL no estén listos (FRONTEND-FIRST).
//
// ── Reglas de forma ──────────────────────────────────────────────────────────
//   · Solo los campos EDITABLES viajan en el body: `name` (obligatorio al crear) y
//     `color` (token de marca). El `calendarId` lo genera el backend; `isDefault`,
//     `description` y `eventCount` los gobierna el servidor (no se mutan por aquí en
//     esta iteración — el alta nace con isDefault:false, description:null, eventCount:0).
//   · camelCase, `.strict()` (rechaza claves inesperadas), alineado con `CalendarSchema`.
// ─────────────────────────────────────────────────────────────────────────────

/** Body de creación: campos editables del Calendar (NO id/isDefault/eventCount). */
export const CreateCalendarRequestSchema = z
  .object({
    name: z.string().min(1),
    /** Token semántico de marca (no hex). Opcional: el backend aplica un default. */
    color: z.string().min(1).optional(),
  })
  .strict();
export type CreateCalendarRequest = z.infer<typeof CreateCalendarRequestSchema>;

/** Body de edición parcial: cualquier subconjunto de los campos editables. */
export const UpdateCalendarRequestSchema = z
  .object({
    name: z.string().min(1).optional(),
    color: z.string().min(1).optional(),
  })
  .strict();
export type UpdateCalendarRequest = z.infer<typeof UpdateCalendarRequestSchema>;

/** Respuesta de borrado: 204 sin cuerpo o `{ ok: true }` (el mock devuelve el objeto). */
export const DeleteCalendarResponseSchema = z.object({ ok: z.literal(true) }).strict();
export type DeleteCalendarResponse = z.infer<typeof DeleteCalendarResponseSchema>;

/** POST /api/v1/calendars → crea un calendario. Devuelve el Calendar creado. */
export async function createCalendar(body: CreateCalendarRequest): Promise<Calendar> {
  const parsed = CreateCalendarRequestSchema.parse(body);
  const response = await apiClient.post('calendars', { json: parsed }).json();
  return CalendarSchema.parse(response);
}

/** PATCH /api/v1/calendars/{id} → edición parcial. Devuelve el Calendar actualizado. */
export async function updateCalendar(id: string, body: UpdateCalendarRequest): Promise<Calendar> {
  const parsed = UpdateCalendarRequestSchema.parse(body);
  const response = await apiClient.patch(`calendars/${id}`, { json: parsed }).json();
  return CalendarSchema.parse(response);
}

/** DELETE /api/v1/calendars/{id} → borra el calendario. Devuelve `{ ok: true }`. */
export async function deleteCalendar(id: string): Promise<DeleteCalendarResponse> {
  const response = await apiClient.delete(`calendars/${id}`).json();
  return DeleteCalendarResponseSchema.parse(response);
}
