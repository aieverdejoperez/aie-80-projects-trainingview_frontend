// calendar-view-props.ts — contrato visual de la pantalla calendar (visión CEO Martí).
//
// Vive en su propio archivo (no inline en el view) para que un re-export de Figma
// regenere `calendar-view.tsx` sin pisar este contrato. Lo enforce el guard B10 de
// boundaries:audit cuando el view lleva el marcador `// figma-frame:`.
//
// El view es PURO: recibe estos campos (ya derivados del contrato enriquecido
// GET activities/calendar + GET /calendars + GET /calendars/{id}/summary por el
// container) y emite eventos; nunca toca store ni api/. El render rico ya NO depende del
// store local (lib/data/calendar-store): se alimenta del contrato (objetivo TV-707).

import type { CalendarBlock } from '../api/contracts/calendar-view.contract';

/** Estado del fetch de los contratos del calendario (capa API-ready). */
export type CalendarApiSync = 'loading' | 'ready' | 'error';

/** Opción del selector de calendario (multi-calendario, sin máximo). */
export interface CalendarOption {
  calendarId: string;
  name: string;
  isDefault: boolean;
  /** Token semántico de marca para teñir el calendario (no hex). */
  color: string;
  eventCount: number;
}

/** Un evento ya formateado para el render (derivado del DTO enriquecido). */
export interface CalendarBlockEvent {
  eventId: string;
  title: string;
  subtitle: string | null;
  /** Etiqueta de día legible (es-ES) derivada de startAtUtc. */
  dayLabel: string;
  /** Etiqueta de hora legible (es-ES) derivada de startAtUtc. */
  timeLabel: string;
  durationMin: number;
  load: number;
  position: number;
}

/** Eventos agrupados por bloque (deportiva | profesional | alimentacion). */
export interface CalendarBlockGroup {
  block: CalendarBlock;
  /** Etiqueta legible del bloque en español. */
  label: string;
  events: CalendarBlockEvent[];
}

/** Fila del resumen por bloque ya formateada (del endpoint summary). */
export interface CalendarSummaryBlockVM {
  block: CalendarBlock;
  label: string;
  volume: number;
  totalTimeMin: number;
  totalLoad: number;
}

/** Panel de resumen alimentado por GET /calendars/{id}/summary. */
export interface CalendarSummaryVM {
  volume: number;
  totalTimeMin: number;
  totalLoad: number;
  byBlock: CalendarSummaryBlockVM[];
}

export interface CalendarViewProps {
  /** Calendarios del usuario (selector multi-calendario). */
  calendars: CalendarOption[];
  /** Calendario seleccionado (scope de la vista). */
  selectedCalendarId: string | null;
  /** Eventos del calendario seleccionado, agrupados por los 3 bloques. */
  blockGroups: CalendarBlockGroup[];
  /** Resumen del calendario en el rango (null mientras carga / sin datos). */
  summary: CalendarSummaryVM | null;
  /** Estado del fetch de los contratos (MSW en dev, backend real con flag). */
  apiSync: CalendarApiSync;
  /** Nº total de eventos enriquecidos devueltos por el contrato. */
  apiEventCount: number;

  /** True mientras el alta de un calendario nuevo está en vuelo (POST /calendars). */
  creatingCalendar: boolean;

  /** Cambia el calendario activo (selector). */
  onSelectCalendar: (calendarId: string) => void;
  /** Abre el modal de alta de sesión (opcionalmente con fecha). */
  onCreate: (dateISO?: string) => void;
  /** Crea un calendario nuevo (CRUD multi-calendario, TV-708). */
  onCreateCalendar: () => void;
}
