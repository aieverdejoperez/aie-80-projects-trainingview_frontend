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

// PICTOGRAMA DE DEPORTE — por qué aquí ya no hay una lista propia.
//
// Hasta 2026-07 este archivo declaraba `CalendarSport`, una unión escrita a mano con las
// ocho disciplinas "que la UI sabe teñir", y `CalendarSportGlyph = Extract<SportGlyphName,
// CalendarSport>`. Tenía sentido mientras el DTO solo traía `sportDisciplineId` y no había
// catálogo que lo tradujera. Ya lo hay: `buildSportPresentationResolver` hace el join
// `sportDisciplineId → modalidad → deporte → code` y devuelve el glyph del set OFICIAL de
// Figma, que tiene 31 pictogramas, no 8.
//
// Las dos listas no encajaban y no podían encajar: el catálogo de beta sirve Piragüismo
// (glyph `kayak`), que la unión no contemplaba, y la unión nombraba `yoga` y `climbing`,
// que el catálogo no sirve. Estrechar el resolver a las ocho dejaría a Piragüismo sin
// pictograma teniendo uno; forzarlo con un `as` es exactamente el bug que documenta
// `calendar-view.test.tsx` ("el bug real llegaba por un cast en el container"). Así que se
// retira la lista: el tipo de presentación es el dominio real, `SportGlyphName`.
//
// `null` sigue siendo una respuesta legítima y significa SIEMPRE lo mismo: el frontend no
// tiene pictograma para ese deporte, así que no se pinta ninguno. Nunca el de otro.

/**
 * Subconjunto histórico de deportes que la UI sabía teñir con un token propio. Ya NO
 * decide ni el color ni el pictograma: el color lo pone `colorHex` del catálogo y el
 * glyph sale del `code` (ver `lib/sport-presentation.ts`). Se conserva solo como alias de
 * tipo para los consumidores que todavía lo nombran.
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
   * Pictograma del deporte padre, o `null` si el frontend no lo reconoce (entonces el chip
   * va sin icono). El COLOR no sale de aquí: viaja aparte en `sportColor`, con el
   * `colorHex` del catálogo.
   */
  sport: SportGlyphName | null;
  /**
   * Color con el que se tiñe el chip: el `colorHex` del deporte en el catálogo, o el
   * neutro si el deporte no tiene color asignado.
   *
   * `null`/ausente = todavía no se sabe (catálogo en vuelo, o evento sin deporte) → el
   * chip se pinta SIN color. Nunca se rellena con una aproximación ni con el color de
   * otro deporte.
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
 * El color SIEMPRE sale de `chip.sportColor` — el `colorHex` del catálogo, o el neutro.
 * Antes componía sobre la marcha el nombre de un token `--color-sport-*` a partir del
 * deporte y lo leía con `var(…)`. Esa paleta escrita a mano en theme.css se retiró y esos
 * tokens ya no existen, así que cada cajita pedía un color inexistente y se quedaba sin
 * teñir. (El nombre se escribe aquí partido a propósito: el guard
 * `sport-palette-tokens.test.ts` prohíbe el patrón completo hasta en los comentarios, y
 * con razón — así nadie lo copia y lo pega.) El `color-mix(in oklch, …)` de los
 * tintes funciona igual con un hex que con un token: lo único que cambia es de dónde
 * sale el color, no cómo se compone. Contrato fijado en `calendar-chip-color.test.ts`.
 */
export function getChipStyle(chip: CalendarDayChip) {
  const sportColor = chip.sportColor ?? null;
  const status = chip.status ?? 'planned';

  if (sportColor === null) {
    // Sin color todavía: evento no deportivo, o catálogo en vuelo. Estilo sin identidad
    // cromática — no se inventa un color provisional que un instante después cambie.
    return {
      className:
        'w-full text-left px-3 py-2.5 rounded-xl min-h-[48px] border border-[color:var(--color-card-border)] bg-[color:var(--color-surface-muted)] shadow-2xs text-[color:var(--color-text-strong)] flex items-center gap-3 transition-colors hover:bg-[color:var(--color-surface-muted)]/80 focus:outline-none',
      style: {},
      useTileBadge: true,
      tileBg: 'var(--color-surface)',
      iconClassName: 'text-[color:var(--color-text-strong)]',
      titleClassName: 'text-sm font-extrabold leading-snug text-[color:var(--color-text-strong)]',
      labelClassName: 'text-xs font-semibold text-[color:var(--color-text-muted)] leading-snug',
    };
  }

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
        backgroundColor: `color-mix(in oklch, ${sportColor} 10%, transparent)`,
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
   * Nulable a propósito: la modalidad puede no resolver contra el catálogo, o el deporte
   * puede no tener pictograma en el set de Figma. Sin deporte resuelto la fila no pinta
   * icono; nunca cae a uno aproximado, porque un rodaje con icono de pesas es peor que no
   * tener icono.
   */
  sport: SportGlyphName | null;
  /**
   * Color del catálogo (o el neutro); `null` mientras el catálogo no ha llegado.
   * El sidebar y el chip de la rejilla pintan la MISMA sesión: los dos leen este color,
   * porque dos colores distintos para una misma sesión es peor que ninguno.
   */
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
  /**
   * Reparto de volumen por deporte. Agrupa por `sportId` del catálogo, así que un deporte
   * SIN pictograma sigue contando y apareciendo — solo va sin icono (`sport: null`).
   *
   * `label` y `color` son DATO DEL CATÁLOGO (`name` y `colorHex`), no una tabla del FE:
   * `buildSeasonSummary` ya los resolvía y sólo llegaban hasta aquí para perderse, de
   * modo que la vista se inventaba el nombre con un mapa escrito a mano y el color con un
   * token de la paleta retirada. Un deporte sin `colorHex` no entra en el reparto.
   */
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
