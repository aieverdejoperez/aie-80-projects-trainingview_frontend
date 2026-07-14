/**
 * Shared API Client (SDK)
 *
 * Este módulo centraliza todas las llamadas HTTP al backend.
 * Reemplaza el uso de carpetas `api/` locales en las features.
 */

// Tipos base para el calendario (movidos desde features/planning/calendar/api/contracts)
export type CalendarSport =
  | 'running'
  | 'cycling'
  | 'swimming'
  | 'strength'
  | 'trail'
  | 'yoga'
  | 'climbing'
  | 'triathlon';

export interface CalendarEventHeader {
  eventId: string;
  sport?: CalendarSport;
  durationMin: number;
  distanceKm?: number;
  volumeUnits?: number;
  title: string;
  block?: string;
  load: number;
  startAtUtc: string;
  position: number;
}

export interface CalendarSummary {
  calendarId: string;
  name: string;
  isDefault: boolean;
  color: string;
  eventCount: number;
}

export interface CalendarDayDetail {
  date: string;
  loadLevel: 'alta' | 'media' | 'baja';
  sessions: unknown[]; // Todo: tipado completo
  kpis: unknown;
  zones: unknown;
  form: unknown;
  weekSummary: unknown;
}

// Cliente base de fetch (aquí se inyectarían tokens, base URL, etc.)
async function fetchApi<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api';
  const url = `${baseUrl}${endpoint}`;

  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  if (!res.ok) {
    throw new Error(`API Error: ${res.status} ${res.statusText}`);
  }

  return res.json() as Promise<T>;
}

export const api = {
  calendar: {
    /** GET /calendars */
    getCalendars: () => fetchApi<CalendarSummary[]>('/calendars'),

    /** GET /activities/calendar */
    getCalendarView: (params: { calendarId: string; fromUtc: string; toUtc: string }) => {
      const search = new URLSearchParams(params as Record<string, string>);
      return fetchApi<CalendarEventHeader[]>(`/activities/calendar?${search.toString()}`);
    },

    /** GET /calendars/{id}/days/{date} */
    getDayDetail: (calendarId: string, dateISO: string) =>
      fetchApi<CalendarDayDetail>(`/calendars/${calendarId}/days/${dateISO}`),

    /** POST /calendars */
    createCalendar: (data: { name: string }) =>
      fetchApi<CalendarSummary>('/calendars', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
  },
};
