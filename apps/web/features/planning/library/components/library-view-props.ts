// library-view-props.ts — contrato visual de la pantalla planning/library (R017).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato. Sólo tipos (B8): el view nunca toca api/ runtime.
//
// Todo lo que llega aquí viene YA formateado y YA agregado por el container: la vista no
// suma minutos, no calcula porcentajes y no traduce códigos de deporte. Es lo que permite
// que los agregados de la columna derecha (tiempo en zona, reparto por deporte) no puedan
// contradecir a las filas de arriba: salen de la misma cuenta.

import type { SportGlyphName } from '@/shared/ui';
import type { LibraryItem } from '../api/contracts/library.contract';
import type { TemplateApplyTarget, TemplateSeasonOption } from './template-apply-dialog';

/** Pestañas del catálogo. `plans` son las plantillas de planificación (aplicar a temporada). */
export type LibraryTab = 'all' | 'activities' | 'sessions' | 'plans';

/** Deporte ya resuelto contra el catálogo: código, etiqueta, pictograma y color. */
export interface LibrarySportVM {
  code: string;
  label: string;
  glyph?: SportGlyphName;
  color: string;
}

/** Chip de filtro por deporte con su recuento real. `code` vacío = "Todos". */
export interface LibrarySportFilterVM extends LibrarySportVM {
  count: number;
}

/** Tramo de la barra de intensidad. `pct` es el ancho, ya normalizado a 0-100. */
export interface LibraryZoneVM {
  zone: string;
  minutes: number;
  pct: number;
  color: string;
}

/** Una celda de métrica de la fila (etiqueta corta + valor ya formateado). */
export interface LibraryMetricVM {
  id: string;
  label: string;
  /** Valor listo para pintar; `—` cuando el dato no existe (nunca se inventa). */
  value: string;
}

/**
 * Una línea de trabajo, ya rotulada. El orden de lectura lo fija el Figma (19520:16):
 * `cantidad · técnica · zona · descanso`, y en el resumen colapsado (19524:5) la zona se
 * pega a la cantidad. La vista pinta lo que exista y se salta lo que no: los separadores
 * salen de los huecos, no de un formato fijo.
 */
export interface LibraryWorkLineVM {
  id: string;
  /** "4×100m", "300m", "8'" — o el rango de repeticiones de una variante ("1º-2º"). */
  amount: string;
  /** Técnica o matiz: "Pull - Palas", "Suave". */
  note?: string;
  /** Código de zona tal cual se muestra, con subzona si la hay ("Z2A"). */
  zone?: string;
  /** Color de la zona (token `--color-zone-N`), ya resuelto por el container. */
  zoneColor?: string;
  /** Descanso ya rotulado: `d./20"`. */
  rest?: string;
  /**
   * Métricas finas (ritmo, FC, %Carga, RPE) en una sola cadena. El Figma las deja fuera de la
   * línea a propósito — la fila de la actividad ya las lleva — pero no se pierden: van al
   * `title` de la fila.
   */
  detail?: string;
}

/** Hoja del árbol: una serie con sus variantes por repetición (las filas grises del Figma). */
export interface LibraryWorkSetVM extends LibraryWorkLineVM {
  type: 'set';
  variants: LibraryWorkLineVM[];
}

/** Bloque: repite a sus hijos. Es lo que tiñe la columna izquierda con el color del deporte. */
export interface LibraryWorkBlockVM {
  type: 'block';
  id: string;
  /** "2x" ya rotulado. Ausente = el bloque agrupa pero no repite. */
  repeatLabel?: string;
  /** Descanso entre vueltas: `d./3'`. */
  restLabel?: string;
  children: LibraryWorkNodeVM[];
  /** Vista colapsada (Figma 19524:5): las hojas del bloque aplanadas, en orden. */
  summary: LibraryWorkLineVM[];
  /** Total del bloque contando repeticiones. Sale de SUS filas, no de un campo aparte. */
  totalLabel: string;
}

export type LibraryWorkNodeVM = LibraryWorkSetVM | LibraryWorkBlockVM;

export interface LibraryActivityVM {
  id: string;
  /** Orden dentro de la sesión, empezando en 1. */
  index: number;
  sport: LibrarySportVM;
  metrics: LibraryMetricVM[];
  zones: LibraryZoneVM[];
  progression?: string;
  durationLabel: string;
  loadLabel?: string;
  /** Árbol de bloques. Vacío = actividad continua, sin estructura que desplegar. */
  work: LibraryWorkNodeVM[];
  /** Transición que va DESPUÉS de esta actividad, ya rotulada. */
  transitionAfter?: string;
}

export interface LibrarySplitVM {
  sport: LibrarySportVM;
  minutesLabel: string;
  loadLabel?: string;
  /** Ancho de la barra, 0-100. */
  pct: number;
}

export interface LibrarySessionVM {
  id: string;
  name: string;
  sports: LibrarySportVM[];
  /** Etiquetas de cabecera: tipo, multideporte, alcance. */
  badges: { id: string; label: string; tone: 'neutral' | 'accent' | 'info' }[];
  /** Cinta de totales de la tarjeta abierta. */
  totals: LibraryMetricVM[];
  activities: LibraryActivityVM[];
  /** Pie de la tarjeta abierta ("3 actividades + 2 transiciones"). */
  totalLabel: string;
  durationLabel: string;
  loadLabel?: string;
  /** Métricas de la fila colapsada. */
  compactMetrics: LibraryMetricVM[];
  zones: LibraryZoneVM[];
  splits: LibrarySplitVM[];
}

export interface LibraryViewProps {
  /** Pestaña activa y recuentos reales de cada una. */
  tab: LibraryTab;
  tabCounts: Record<LibraryTab, number>;
  onTabChange: (tab: LibraryTab) => void;

  /** Filtro por deporte (sólo en la pestaña de sesiones). */
  sportFilters: LibrarySportFilterVM[];
  selectedSport: string;
  onSelectSport: (code: string) => void;

  /** Sesiones de la pestaña "Sesiones" y cuál está desplegada. */
  sessions: LibrarySessionVM[];
  expandedSessionId: string | null;
  onToggleSession: (id: string) => void;
  expandedActivityIds: string[];
  onToggleActivity: (id: string) => void;
  /** Bloques de trabajo desplegados. Un bloque NO listado se pinta en su forma simplificada. */
  expandedWorkIds: string[];
  onToggleWork: (id: string) => void;

  /** Acciones sobre una sesión. */
  onUseSession: (id: string) => void;
  onEditActivity: (sessionId: string, activityId: string) => void;
  onSchedule: (id: string) => void;
  onAssign: (id: string) => void;
  onDuplicate: (id: string) => void;
  onShare: (id: string) => void;

  /** Acciones de cabecera. */
  onGenerateWithSiku: () => void;
  onNewSession: () => void;

  /** Pestañas "Actividades" y "Planes": el catálogo plano que ya existía. */
  items: LibraryItem[];
  loading: boolean;
  error: boolean;
  query: string;
  onQueryChange: (value: string) => void;
  onOpen: (item: LibraryItem) => void;
  seasons: TemplateSeasonOption[];
  applyTarget: TemplateApplyTarget | null;
  applyPending: boolean;
  onApplyClose: (open: boolean) => void;
  onApply: (templateId: string, seasonId: string, startDate: string, planName: string) => void;
}
