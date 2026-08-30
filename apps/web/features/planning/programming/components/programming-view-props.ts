// programming-view-props.ts — contrato visual de la pantalla programming (Figma 16893-16509).
//
// Vive en su propio archivo (no inline en el view) para que un re-export de Figma
// regenere `programming-view.tsx` sin pisar este contrato. Lo enforce el guard B10 de
// boundaries:audit cuando el view lleva el marcador `// figma-frame:`.
//
// El view es PURO: recibe estos campos (derivados por el container del ÚNICO contrato de
// programmingio que existe, GET /activities/calendar, más la agregación en cliente de
// `lib/programming-derive.ts`) y emite eventos; nunca toca store ni api/. El diseño es: grid
// de MES (cabeceras L M X J V S D + celdas de día con chips de sesión) a la izquierda +
// sidebar de DETALLE del día a la derecha.
//
// ⚠️ Aquí NO hay ya selector de programmingio: multi-programmingio está descartado (no existe la
// entidad Programming en el dominio). El eje de agrupación es la temporada (`seasonId`).

import type { SessionCardStyle, SessionCardVM, SportGlyphName } from '@/shared/ui';
import { getSessionCardStyle } from '@/shared/ui';
import type { ActivityVisibilityResponse } from '../api/contracts/activity-visibility.contract';

/** Estado del fetch de los contratos del programmingio (capa API-ready). */
export type ProgrammingApiSync = 'loading' | 'ready' | 'error';

/** Tabs de vista de la cabecera (Programación | Semana | Mes). */
export type ProgrammingViewTab = 'schedule' | 'week' | 'month' | 'day';

// PICTOGRAMA DE DEPORTE — por qué aquí ya no hay una lista propia.
//
// Hasta 2026-07 este archivo declaraba `ProgrammingSport`, una unión escrita a mano con las
// ocho disciplinas "que la UI sabe teñir", y `ProgrammingSportGlyph = Extract<SportGlyphName,
// ProgrammingSport>`. Tenía sentido mientras el DTO solo traía `sportDisciplineId` y no había
// catálogo que lo tradujera. Ya lo hay: `buildSportPresentationResolver` hace el join
// `sportDisciplineId → modalidad → deporte → code` y devuelve el glyph del set OFICIAL de
// Figma, que tiene 31 pictogramas, no 8.
//
// Las dos listas no encajaban y no podían encajar: el catálogo de beta sirve Piragüismo
// (glyph `kayak`), que la unión no contemplaba, y la unión nombraba `yoga` y `climbing`,
// que el catálogo no sirve. Estrechar el resolver a las ocho dejaría a Piragüismo sin
// pictograma teniendo uno; forzarlo con un `as` es exactamente el bug que documenta
// `programming-view.test.tsx` ("el bug real llegaba por un cast en el container"). Así que se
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
export type ProgrammingSport = SportGlyphName;

/** Mapea el deporte de presentación al nombre de glyph del set oficial (shared/ui). */
export type ProgrammingSportGlyph = SportGlyphName | null;

/** Chip de sesión dentro de una celda de día (grid de mes). */
export interface ProgrammingDayChip {
  eventId: string;
  sessionId?: string | null;
  activityId?: string;
  sourceModule?: string;
  eventType?: string;
  /** Deporte → icono + token de color `--color-sport-{sport}` (o null si no aplica). */
  sport: ProgrammingSport | null;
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
  status?: 'planned' | 'scheduled' | 'finished' | 'skipped';
}

/**
 * Traduce un chip del programmingio al view-model de la cajita compartida (`shared/ui`).
 *
 * El mapeo vive aquí y no en `shared/ui` porque la dirección de la dependencia solo puede ir
 * en este sentido: `shared/**` no conoce —ni puede conocer, guard B3— el contrato del
 * programmingio. El `title` entra ya resuelto por el view, que es quien sabe traducir el
 * deporte a nombre visible cuando la sesión no trae título propio.
 */
export function programmingChipToSessionCard(
  chip: ProgrammingDayChip,
  title: string,
): SessionCardVM {
  return {
    id: chip.eventId,
    title,
    subtitle: chip.primaryLabel,
    sport: chip.sport,
    colorHex: chip.sportColor,
    status: chip.status,
    isPlayable: chip.status === 'planned' && chip.sourceModule === 'TrainingSession',
  };
}

/**
 * Estilo de la cajita de sesión del programmingio.
 *
 * El diseño (los tres tratamientos: programada, realizada, planificada) se movió a
 * `shared/ui/primitives/session-card` cuando la ficha del atleta pasó a enseñar las MISMAS
 * cajitas: dejarlo aquí obligaba a `features/athletes` a importar de `features/planning`,
 * que es justo lo que la regla B1 prohíbe. Esto queda como adaptador —el programmingio habla de
 * «chips», la cajita habla de sesiones— y para no romper a sus consumidores.
 */
export function getChipStyle(chip: ProgrammingDayChip): SessionCardStyle {
  return getSessionCardStyle({
    sport: chip.sport,
    colorHex: chip.sportColor,
    status: chip.status,
  });
}

/** Una celda de día de la grid de mes. */
export interface ProgrammingDayCell {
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
  chips: ProgrammingDayChip[];
  /** Nº de sesiones que NO caben (overflow "+N sesión/es"); 0 si no hay. */
  overflowCount: number;
}

export interface ProgrammingWeekInfo {
  days: ProgrammingDayCell[];
  macro?: {
    id: string;
    color: string;
    name: string;
    span: number;
  };
  meso?: {
    id: string;
    color: string;
    name: string;
    span: number;
  };
  microName?: string;
}

/** Configuración de la rejilla de mes, derivada en cliente. */
export interface ProgrammingMonthGrid {
  /** [L, M, X, J, V, S, D] en locale `es-ES`. */
  weekdayLabels: string[];
  /** Las 6 semanas a pintar. */
  weeks: ProgrammingWeekInfo[];
}

// ── Sidebar de detalle del día ─────────────────────────────────────────────────

/** Nivel de carga del día → badge "Carga alta | media | baja". */
export type ProgrammingLoadLevel = 'alta' | 'media' | 'baja';

/** Cabecera del sidebar (avatar de día + fecha + badge de carga). */
export interface ProgrammingDayHeaderVM {
  /** Número de día grande del avatar (p.ej. 18). */
  dayNumber: number;
  /** Día de la semana en mayúsculas (p.ej. "SÁBADO"). */
  weekdayLabel: string;
  /** Fecha larga (p.ej. "18 de abril"). */
  longDateLabel: string;
  /** Nivel de carga del día → badge. */
  loadLevel: ProgrammingLoadLevel;
}

/** Una fila de la lista SESIONES del sidebar. */
export interface ProgrammingDaySessionVM {
  sessionId: string;
  activityId: string;
  /**
   * Nulable a propósito: la modalidad puede no resolver contra el catálogo, o el deporte
   * puede no tener pictograma en el set de Figma. Sin deporte resuelto la fila no pinta
   * icono; nunca cae a uno aproximado, porque un rodaje con icono de pesas es peor que no
   * tener icono.
   */
  sport: SportGlyphName | null;
  /** ColorHex del catálogo deportivo (opcional) */
  sportColor?: string | null;
  title: string;
  /** Subtítulo compuesto, p.ej. "Fuerza · 45 min · 12 ej · 68 Carga". */
  metaLabel: string;
  /** Hora de inicio "HH:mm". */
  timeLabel: string;
  /** Estado de la sesión (planned | completed | skipped | draft). */
  status?: 'planned' | 'scheduled' | 'finished' | 'skipped';
  /** Si true, muestra el botón de play para iniciar/programar la sesión. */
  isPlayable?: boolean;
  /** Tiempo en zonas de la sesión. */
  zones?: ProgrammingDayZoneVM[];
}

/** Un KPI del día (celda de la cuadrícula de KPIs). */
export interface ProgrammingDayKpiVM {
  /** Valor formateado (p.ej. "2h 45m", "185", "Alta", "14.9 km"). */
  value: string;
  /** Etiqueta en mayúsculas (p.ej. "VOLUMEN", "Carga", "CARGA"). */
  label: string;
}

/** Un segmento de la barra TIEMPO EN ZONAS (Z1–Z5). */
export interface ProgrammingDayZoneVM {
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
export interface ProgrammingDayFormVM {
  fitness: number;
  fatigue: number;
  freshness: number;
  statusLabel: string;
}

/** Una card del bloque RESUMEN · SEMANA N (4 cards). */
export interface ProgrammingWeekStatVM {
  /** Icono (nombre del Icon canónico o glyph). */
  icon: string;
  label: string;
  value: string;
}

/** Sidebar completo de detalle del día (null mientras carga / sin selección). */
export interface ProgrammingDayDetailVM {
  header: ProgrammingDayHeaderVM;
  sessions: ProgrammingDaySessionVM[];
  kpis: ProgrammingDayKpiVM[];
  zones: ProgrammingDayZoneVM[];
  zonesTotalLabel: string;
  form: ProgrammingDayFormVM;
  weekTitle: string;
  weekStats: ProgrammingWeekStatVM[];
}

export interface ProgrammingViewProps {
  /** Etiqueta de rango de fechas visible (p.ej. "20 May – 16 Jun 2024"). */
  dateRangeLabel: string;
  /** Tab de vista activa (Programación | Semana | Mes). */
  activeTab: ProgrammingViewTab;
  /** Etiqueta del filtro de deporte activo (p.ej. "Deporte" / nombre del deporte). */
  sportFilterLabel: string;

  /** Grid de mes lista para render. */
  monthGrid: ProgrammingMonthGrid;
  /** Detalle del día seleccionado (null mientras carga / sin selección). */
  dayDetail: ProgrammingDayDetailVM | null;

  /** Estado de sincronización del board en cliente. */
  apiSync: ProgrammingApiSync;
  /** Indica si hay operaciones de guardado (ej. mover/arrastrar) en background. */
  isSyncing?: boolean;
  /** True si el detalle del día aún no tiene eventos porque está cargando el rango. */
  dayLoading: boolean;
  /** Nº total de eventos devueltos por el contrato. */
  apiEventCount: number;

  /** Etiqueta del periodo actual (mes y año). */
  periodLabel: string;
  /** Navega al periodo anterior/siguiente. */
  onPrevPeriod: () => void;
  onNextPeriod: () => void;
  /** Cambia el tab de vista (Programación | Semana | Mes). */
  onChangeTab: (tab: ProgrammingViewTab) => void;
  /** Abre/togglea el filtro de deporte (estado local hasta que haya backend). */
  /** Selecciona un día de la grid (alimenta el sidebar). */
  onSelectDay: (dateISO: string) => void;
  /** Abre el detalle de una sesión del sidebar. */
  onOpenSession: (sessionId: string) => void;
  /** Despliega el overflow de sesiones de una celda ("+N sesión"). */
  onExpandDay: (dateISO: string) => void;
  /** Abre el modal de alta de sesión (opcionalmente con fecha). */
  onCreate: (dateISO?: string) => void;
  /** El usuario suelta una plantilla de la biblioteca en este día. */
  onCreateFromTemplate?: (templateId: string, dateISO: string) => void;
  /** Evento disparado cuando se cambia el filtro superior. */
  onFilterChange?: (filter: string) => void;
  /** Reschedule an event by dragging and dropping it on a date and time. */
  onMoveEvent?: (eventId: string, targetDateISO: string, targetTimeUtc?: string) => void;
  /** Cambia hora de inicio y duración de un evento arrastrando sus bordes (vista semana). */
  onResizeEvent?: (eventId: string, startAtUtc: string, durationMin: number) => void;
  selectedActivityId?: string | null;
  activityVisibility?: ActivityVisibilityResponse;
  activityVisibilityLoading?: boolean;
  activityVisibilityChanging?: boolean;
  activityVisibilityError?: boolean;
  onSelectActivity?: (activityId: string | null) => void;
  onChangeActivityVisibility?: (value: boolean | null) => void;
  onCloseDayDetail?: () => void;
  openedSessionId?: string | null;
  // biome-ignore format: TypeScript import() type does not support trailing comma
  openedSessionPlan?: import('../api/contracts/programming-view.contract').ProgrammingEvent['sessionPlan'];
  onCloseSession?: () => void;
  onDeleteEvent?: (eventId: string) => void;
  onDuplicateEvent?: (eventId: string) => void;
  /**
   * Slot para incrustar el asistente de IA sin que el tablero conozca su implementación
   */
  aiAssistantSlot?: React.ReactNode;
  sikuSlot?: React.ReactNode;
  librarySlot?: React.ReactNode;
}

// ── Retirado: view-model por BLOQUE (deportiva | profesional | alimentacion) ─────
// `ProgrammingBlockEvent`, `ProgrammingBlockGroup`, `ProgrammingSummaryBlockVM` y
// `ProgrammingSummaryVM` modelaban el desglose por bloque del endpoint
// `GET /programmings/{id}/summary`. Ni el endpoint ni el campo `block` existen en el backend:
// eran frontend-first y no tenían un solo consumidor real. El resumen agregado se calcula
// ahora en cliente (`lib/programming-derive.ts` → `buildSeasonSummary`).
