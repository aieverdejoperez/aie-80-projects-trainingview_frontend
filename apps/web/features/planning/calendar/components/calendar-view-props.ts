// calendar-view-props.ts — contrato visual de la pantalla calendar (Figma 16893-16509).
//
// Vive en su propio archivo (no inline en el view) para que un re-export de Figma
// regenere `calendar-view.tsx` sin pisar este contrato. Lo enforce el guard B10 de
// boundaries:audit cuando el view lleva el marcador `// figma-frame:`.
//
// El view es PURO: recibe estos campos (derivados por el container del ÚNICO contrato de
// calendario que existe, GET /activities/calendar, más la agregación en cliente de
// `lib/calendar-derive.ts`) y emite eventos; nunca toca store ni api/. El diseño es: grid
// de MES (cabeceras L M X J V S D + celdas de día con chips de sesión) a la izquierda +
// sidebar de DETALLE del día a la derecha.
//
// ⚠️ Aquí NO hay ya selector de calendario: multi-calendario está descartado (no existe la
// entidad Calendar en el dominio). El eje de agrupación es la temporada (`seasonId`).

import { NEUTRAL_SPORT_COLOR, defaultSportColor } from '@/shared/sports-catalog';
import type { SportGlyphName } from '@/shared/ui';
import type { ActivityVisibilityResponse } from '../api/contracts/activity-visibility.contract';

/** Estado del fetch de los contratos del calendario (capa API-ready). */
export type CalendarApiSync = 'loading' | 'ready' | 'error';

/** Tabs de vista de la cabecera (Programación | Semana | Mes). */
export type CalendarViewTab = 'schedule' | 'week' | 'month';

/**
 * Disciplinas que la UI sabe teñir/iconizar. Es un concepto de PRESENTACIÓN, no del wire: el
 * DTO real viaja con `sportDisciplineId` (uuid) y todavía no hay catálogo cableado que lo
 * traduzca a estos nombres.
 */
export type CalendarSport =
  | 'running'
  | 'cycling'
  | 'swimming'
  | 'strength'
  | 'trail'
  | 'triathlon'
  | 'yoga'
  | 'climbing';

/** Mapea el deporte de presentación al nombre de glyph del set oficial (shared/ui). */
export type CalendarSportGlyph = SportGlyphName | null;

/** Chip de sesión dentro de una celda de día (grid de mes). */
export interface CalendarDayChip {
  eventId: string;
  activityId?: string;
  sourceModule?: string;
  eventType?: string;
  /** Deporte → icono + token de color `--color-sport-{sport}` (o null si no aplica). */
  sport: CalendarSport | null;
  /** ColorHex del catálogo deportivo (opcional) */
  sportColor?: string | null;
  /** Custom SVG representation of the sport/event icon from database */
  customIconSvg?: string;
  /** Línea primaria del chip, p.ej. "1h30 · 42 km". */
  primaryLabel: string;
  /** Línea secundaria del chip, p.ej. "210 Uds". */
  secondaryLabel: string;
  /** Título de la sesión (ej. 'Desayuno alto en carbohidratos') */
  title?: string;
  /** Bloque al que pertenece (ej. 'alimentacion') */
  block?: string;
  /** Hora de inicio original en UTC (necesaria para posicionar en la vista semanal). */
  startAtUtc: string;
  /** Duración en minutos (necesaria para la altura en la vista semanal). */
  durationMin: number;
  /** Estado de la sesión (planned | completed | skipped | draft). */
  status?: 'planned' | 'completed' | 'skipped' | 'draft';
}

/** Resuelve las clases CSS y estilos dinámicos para los tres diseños de cajitas (caja de sesión). */
export function getChipStyle(chip: CalendarDayChip) {
  const isSport = chip.sport !== null;
  const status = chip.status ?? 'planned';

  if (!isSport) {
    // Eventos no deportivos o sin disciplina específica
    return {
      className:
        'w-full text-left px-3 py-2.5 rounded-xl min-h-[48px] border border-[color:var(--color-card-border)] bg-[color:var(--color-surface-muted)] shadow-2xs text-[color:var(--color-text-strong)] flex items-center gap-3 transition-colors hover:bg-[color:var(--color-surface-muted)]/80 focus:outline-none',
      style: {},
      useTileBadge: true,
      tileBg: chip.sportColor || NEUTRAL_SPORT_COLOR,
      iconClassName: 'text-[color:var(--color-text-strong)]',
      titleClassName: 'text-sm font-extrabold leading-snug text-[color:var(--color-text-strong)]',
      labelClassName: 'text-xs font-semibold text-[color:var(--color-text-muted)] leading-snug',
    };
  }

  const sportColor = chip.sportColor || defaultSportColor(chip.sport);

  if (status === 'completed') {
    // REALIZADA (Diseño Biblioteca/Figma: Tarjeta Blanca + Borde SÓLIDO 2px del deporte + Tile SÓLIDO con Icono Blanco + Texto Ónix)
    return {
      className:
        'w-full text-left px-3 py-2.5 rounded-xl min-h-[48px] bg-[color:var(--color-surface)] border-2 flex items-center gap-3 transition-all hover:shadow-md focus:outline-none shadow-xs text-[color:var(--color-text-strong)]',
      style: {
        borderColor: sportColor,
      },
      useTileBadge: true,
      tileBg: sportColor,
      iconClassName: 'text-white',
      titleClassName: 'text-sm font-extrabold leading-snug text-[color:var(--color-text-strong)]',
      labelClassName: 'text-xs font-semibold text-[color:var(--color-text-muted)] leading-snug',
    };
  }

  if (status === 'draft') {
    // PLANIFICADA (Figma 18652-19692: Borde PUNTEADO 1.5px [3 2] + Tinte Suave + Texto/Icono en sportColor)
    return {
      className:
        'w-full text-left px-3 py-2.5 rounded-xl min-h-[48px] border-[1.5px] border-dashed flex items-center gap-3 transition-all hover:opacity-90 focus:outline-none shadow-xs',
      style: {
        backgroundColor: `color-mix(in oklch, ${sportColor} 8%, transparent)`,
        borderColor: sportColor,
      },
      useTileBadge: false,
      tileBg: undefined,
      iconClassName: '',
      iconStyle: { color: sportColor },
      titleClassName: 'text-sm font-extrabold leading-snug',
      titleStyle: { color: sportColor },
      labelClassName: 'text-xs font-semibold leading-snug opacity-90',
      labelStyle: { color: sportColor },
    };
  }

  // PROGRAMADA (Figma 17152-25412: Fondo SÓLIDO del deporte + Icono Blanco + Texto Blanco)
  return {
    className:
      'w-full text-left px-3 py-2.5 rounded-xl min-h-[48px] text-white flex items-center gap-3 transition-all hover:brightness-105 focus:outline-none shadow-xs',
    style: {
      backgroundColor: sportColor,
    },
    useTileBadge: false,
    tileBg: undefined,
    iconClassName: 'text-white',
    titleClassName: 'text-sm font-extrabold leading-snug text-white',
    labelClassName: 'text-xs font-semibold text-white/90 leading-snug',
  };
}

/** Una celda de día de la grid de mes. */
export interface CalendarDayCell {
  /** Fecha local ISO `YYYY-MM-DD` (clave estable + selección). */
  dateISO: string;
  /** Número de día del mes (1–31). */
  dayNumber: number;
  /** True si el día pertenece al mes en curso (los de fuera se atenúan). */
  inCurrentMonth: boolean;
  /** True si es el día de hoy. */
  isToday: boolean;
  /** True si es el día seleccionado (alimenta el sidebar). */
  isSelected: boolean;
  /** Chips visibles de la celda (ya recortados a `maxChips`). */
  chips: CalendarDayChip[];
  /** Nº de sesiones que NO caben (overflow "+N sesión/es"); 0 si no hay. */
  overflowCount: number;
}

/** Grid de mes lista para render (cabeceras + 6 semanas de 7 celdas). */
export interface CalendarMonthGrid {
  /** Etiquetas de cabecera de día (L M X J V S D), localizadas. */
  weekdayLabels: string[];
  /** Filas de la grid; cada fila = 7 celdas. */
  weeks: CalendarDayCell[][];
}

// ── Sidebar de detalle del día ─────────────────────────────────────────────────

/** Nivel de carga del día → badge "Carga alta | media | baja". */
export type CalendarLoadLevel = 'alta' | 'media' | 'baja';

/** Cabecera del sidebar (avatar de día + fecha + badge de carga). */
export interface CalendarDayHeaderVM {
  /** Número de día grande del avatar (p.ej. 18). */
  dayNumber: number;
  /** Día de la semana en mayúsculas (p.ej. "SÁBADO"). */
  weekdayLabel: string;
  /** Fecha larga (p.ej. "18 de abril"). */
  longDateLabel: string;
  /** Nivel de carga del día → badge. */
  loadLevel: CalendarLoadLevel;
}

/** Una fila de la lista SESIONES del sidebar. */
export interface CalendarDaySessionVM {
  sessionId: string;
  /**
   * Nulable a propósito: el DTO real solo trae `sportDisciplineId` (uuid) y todavía no
   * existe catálogo de disciplinas que lo traduzca. Sin deporte resuelto la fila no
   * pinta icono; nunca cae a uno genérico, porque un rodaje con icono de pesas es peor
   * que no tener icono.
   */
  sport: SportGlyphName | null;
  /** ColorHex del catálogo deportivo (opcional) */
  sportColor?: string | null;
  title: string;
  /** Subtítulo compuesto, p.ej. "Fuerza · 45 min · 12 ej · 68 TSS". */
  metaLabel: string;
  /** Hora de inicio "HH:mm". */
  timeLabel: string;
  /** Estado de la sesión (planned | completed | skipped | draft). */
  status?: 'planned' | 'completed' | 'skipped' | 'draft';
}

/** Un KPI del día (celda de la cuadrícula de KPIs). */
export interface CalendarDayKpiVM {
  /** Valor formateado (p.ej. "2h 45m", "185", "Alta", "14.9 km"). */
  value: string;
  /** Etiqueta en mayúsculas (p.ej. "VOLUMEN", "TSS", "CARGA"). */
  label: string;
}

/** Un segmento de la barra TIEMPO EN ZONAS (Z1–Z5). */
export interface CalendarDayZoneVM {
  /** Etiqueta de la zona (Z1…Z5). */
  label: string;
  /** Token de color de la zona (`--color-zone-{n}`). */
  colorVar: string;
  /** Minutos de la zona (peso del segmento). */
  minutes: number;
  /** Porcentaje del total [0–100] (ancho del segmento). */
  percent: number;
  /** Distancia recorrida en la zona en km. */
  distanceKm?: number;
}

/** Estado de forma del día (3 stats: FORMA · FATIGA · FRESCURA). */
export interface CalendarDayFormVM {
  fitness: number;
  fatigue: number;
  freshness: number;
  statusLabel: string;
}

/** Una card del bloque RESUMEN · SEMANA N (4 cards). */
export interface CalendarWeekStatVM {
  /** Icono (nombre del Icon canónico o glyph). */
  icon: string;
  label: string;
  value: string;
}

/** Sidebar completo de detalle del día (null mientras carga / sin selección). */
export interface CalendarDayDetailVM {
  header: CalendarDayHeaderVM;
  sessions: CalendarDaySessionVM[];
  kpis: CalendarDayKpiVM[];
  zones: CalendarDayZoneVM[];
  zonesTotalLabel: string;
  form: CalendarDayFormVM;
  weekTitle: string;
  weekStats: CalendarWeekStatVM[];
}

export interface CalendarSeasonSummaryVM {
  volumeHours: number;
  volumeMinutes: number;
  totalDistanceKm: number;
  totalSessions: number;
  averageLoad: number;
  sports: {
    sport: CalendarSportGlyph;
    label?: string;
    color?: string;
    percent: number;
  }[];
}

export interface CalendarViewProps {
  /** Etiqueta de rango de fechas visible (p.ej. "20 May – 16 Jun 2024"). */
  dateRangeLabel: string;
  /** Tab de vista activa (Programación | Semana | Mes). */
  activeTab: CalendarViewTab;
  /** Etiqueta del filtro de deporte activo (p.ej. "Deporte" / nombre del deporte). */
  sportFilterLabel: string;

  /** Resumen de temporada. */
  seasonSummary: CalendarSeasonSummaryVM;

  /** Grid de mes lista para render. */
  monthGrid: CalendarMonthGrid;
  /** Detalle del día seleccionado (null mientras carga / sin selección). */
  dayDetail: CalendarDayDetailVM | null;

  /** Estado del fetch de los contratos (MSW en dev, backend real con flag). */
  apiSync: CalendarApiSync;
  /** True mientras el detalle del día está en vuelo. */
  dayLoading: boolean;
  /** Nº total de eventos devueltos por el contrato. */
  apiEventCount: number;

  /** Etiqueta del periodo actual (mes y año). */
  periodLabel: string;
  /** Navega al periodo anterior/siguiente. */
  onPrevPeriod: () => void;
  onNextPeriod: () => void;
  /** Cambia el tab de vista (Programación | Semana | Mes). */
  onChangeTab: (tab: CalendarViewTab) => void;
  /** Abre/togglea el filtro de deporte (estado local hasta que haya backend). */
  onToggleSportFilter: () => void;
  /** Selecciona un día de la grid (alimenta el sidebar). */
  onSelectDay: (dateISO: string) => void;
  /** Abre el detalle de una sesión del sidebar. */
  onOpenSession: (sessionId: string) => void;
  /** Despliega el overflow de sesiones de una celda ("+N sesión"). */
  onExpandDay: (dateISO: string) => void;
  /** Abre el modal de alta de sesión (opcionalmente con fecha). */
  onCreate: (dateISO?: string) => void;
  /** Evento disparado cuando se cambia el filtro superior. */
  onFilterChange?: (filter: string) => void;
  /** Reschedule an event by dragging and dropping it on a date. */
  onMoveEvent?: (eventId: string, targetDateISO: string) => void;
  /** Cambia hora de inicio y duración de un evento arrastrando sus bordes (vista semana). */
  onResizeEvent?: (eventId: string, startAtUtc: string, durationMin: number) => void;
  selectedActivityId?: string | null;
  activityVisibility?: ActivityVisibilityResponse;
  activityVisibilityLoading?: boolean;
  activityVisibilityChanging?: boolean;
  activityVisibilityError?: boolean;
  onSelectActivity?: (activityId: string) => void;
  onChangeActivityVisibility?: (value: boolean | null) => void;
}

// ── Retirado: view-model por BLOQUE (deportiva | profesional | alimentacion) ─────
// `CalendarBlockEvent`, `CalendarBlockGroup`, `CalendarSummaryBlockVM` y
// `CalendarSummaryVM` modelaban el desglose por bloque del endpoint
// `GET /calendars/{id}/summary`. Ni el endpoint ni el campo `block` existen en el backend:
// eran frontend-first y no tenían un solo consumidor real. El resumen agregado se calcula
// ahora en cliente (`lib/calendar-derive.ts` → `buildSeasonSummary`).
