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

import type { SportGlyphName } from '@/shared/ui';
import type { ActivityVisibilityResponse } from '../api/contracts/activity-visibility.contract';

/** Estado del fetch de los contratos del calendario (capa API-ready). */
export type CalendarApiSync = 'loading' | 'ready' | 'error';

/** Tabs de vista de la cabecera (Programación | Semana | Mes). */
export type CalendarViewTab = 'schedule' | 'week' | 'month';

/**
 * Subconjunto histórico de deportes que la UI sabía teñir con un token propio. Ya NO
 * decide el color: lo pone `colorHex` del catálogo (ver `lib/sport-presentation.ts`).
 * Se conserva solo como alias de tipo para los consumidores que todavía lo nombran.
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
export type CalendarSportGlyph = Extract<SportGlyphName, CalendarSport>;

/** Chip de sesión dentro de una celda de día (grid de mes). */
export interface CalendarDayChip {
  eventId: string;
  activityId?: string;
  sourceModule?: string;
  eventType?: string;
  /**
   * Pictograma del deporte padre de la modalidad (`sportGlyphForCode`), o `null` si el
   * FE no tiene glyph para ese deporte. NO decide el color.
   */
  sport: SportGlyphName | null;
  /**
   * Color con el que se tiñe el chip: el `colorHex` del deporte en el catálogo, o el
   * neutro si el deporte no tiene color o la modalidad no resuelve.
   *
   * `null`/ausente = todavía no se sabe (catálogo en vuelo, o chip sin deporte) → el
   * chip se pinta SIN color. Nunca se rellena con una aproximación.
   */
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

/**
 * Resuelve las clases CSS y estilos dinámicos para los tres diseños de cajitas (caja de
 * sesión).
 *
 * El color SIEMPRE sale de `chip.sportColor` (colorHex del catálogo o el neutro). El
 * `color-mix(in oklch, …)` de los tintes funciona igual con un hex que con un token,
 * así que solo cambió de dónde sale el color, no cómo se compone.
 */
export function getChipStyle(chip: CalendarDayChip) {
  const sportColor = chip.sportColor ?? null;
  const status = chip.status ?? 'planned';

  if (sportColor === null) {
    // Sin color todavía: evento no deportivo, o catálogo en vuelo. Estilo sin
    // identidad cromática — no se inventa un color provisional que luego cambie.
    return {
      className:
        'w-full text-left px-3 py-2.5 rounded-md border border-[color:var(--color-card-border)] bg-[color:var(--color-surface-muted)] shadow-sm text-[color:var(--color-text-strong)] flex items-center gap-2 transition-shadow hover:shadow-md focus:outline-none',
      style: {},
      iconClassName: 'text-[color:var(--color-text-faint)]',
      titleClassName: 'text-xs font-semibold leading-tight text-[color:var(--color-text-strong)]',
      labelClassName: 'text-2xs text-[color:var(--color-text-faint)] leading-tight',
      useTileBadge: true,
      tileBg: 'var(--color-surface-muted)',
    };
  }

  if (status === 'completed') {
    // Realizada (gris + borde + texto oscuro)
    return {
      className:
        'w-full text-left px-3 py-2.5 rounded-md bg-[color:var(--color-surface-muted)] border-2 flex items-center gap-2 transition-shadow hover:shadow-md focus:outline-none',
      style: {
        borderColor: sportColor,
      },
      iconClassName: 'text-slate-800',
      titleClassName: 'text-xs font-semibold leading-tight text-slate-900',
      labelClassName: 'text-2xs text-slate-800 leading-tight opacity-90',
      useTileBadge: true,
      tileBg: 'var(--color-surface-muted)',
    };
  }

  if (status === 'draft') {
    // Planificada (tinte + punteado + texto de color)
    return {
      className:
        'w-full text-left px-3 py-2.5 rounded-md border border-dashed flex items-center gap-2 transition-shadow hover:shadow-md focus:outline-none',
      style: {
        backgroundColor: `color-mix(in oklch, ${sportColor} 8%, transparent)`,
        borderColor: sportColor,
      },
      iconClassName: '',
      iconStyle: { color: sportColor },
      titleClassName: 'text-xs font-semibold leading-tight',
      titleStyle: { color: sportColor },
      labelClassName: 'text-2xs leading-tight opacity-90',
      labelStyle: { color: sportColor },
      useTileBadge: true,
      tileBg: `color-mix(in oklch, ${sportColor} 8%, transparent)`,
    };
  }

  // Programada (normal, sin cambios)
  return {
    className:
      'w-full text-left px-3 py-2.5 rounded-md text-white flex items-center gap-2 transition-shadow hover:shadow-md focus:outline-none',
    style: {
      backgroundColor: sportColor,
    },
    iconClassName: 'text-white',
    titleClassName: 'text-xs font-semibold leading-tight text-white',
    labelClassName: 'text-2xs text-white leading-tight opacity-90',
    useTileBadge: false,
    tileBg: sportColor,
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
   * Nulable a propósito: el catálogo puede no tener pictograma para ese deporte. Sin
   * glyph resuelto la fila no pinta icono; nunca cae a uno genérico, porque un rodaje
   * con icono de pesas es peor que no tener icono.
   */
  sport: SportGlyphName | null;
  /** Color del catálogo (o neutro); `null` mientras el catálogo no ha llegado. */
  sportColor?: string | null;
  title: string;
  /** Subtítulo compuesto, p.ej. "Fuerza · 45 min · 12 ej · 68 TSS". */
  metaLabel: string;
  /** Hora de inicio "HH:mm". */
  timeLabel: string;
  /** Estado de la sesión */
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
  /** Reparto por deporte; `color` es el del catálogo (o el neutro), nunca un token propio. */
  sports: { sport: SportGlyphName | null; label: string; color: string; percent: number }[];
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
