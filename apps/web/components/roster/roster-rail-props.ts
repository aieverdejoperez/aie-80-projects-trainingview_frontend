// Contrato visual del carril de roster. Archivo propio para que la vista sea PURA:
// aquí sólo la forma de los datos y los callbacks; nada de queries ni de estado.
//
// Los tipos `Rail*` son deliberadamente MÁS POBRES que `AthleteSummary`: el carril
// pinta un círculo y un nombre, no necesita la carga semanal ni los pagos. Tenerlos
// aparte evita que el día que el roster crezca, el carril arrastre campos que no usa
// — y deja obvio qué tendría que servir un endpoint ligero si algún día hace falta.

import type { Subject } from '@/lib/coaching/subject';

/** Qué pestaña del carril está activa. */
export type RailTab = 'individual' | 'groups';

export interface RailAthlete {
  id: string;
  name: string;
  /** Ya calculadas: el carril no parte nombres. */
  initials: string;
  /** `code` del catálogo deportivo. */
  sport: string;
  /** Línea secundaria al desplegar ("Carrera · 4/6 sesiones"), o null. */
  metaLabel: string | null;
  /** Requiere atención (riesgo, carga disparada, cuota vencida) → punto rojo. */
  attention: boolean;
}

export interface RailGroup {
  id: string;
  name: string;
  sport: string;
  memberCount: number;
  /** Miembros que además son atletas TUYOS: son los únicos clicables. */
  members: RailAthlete[];
}

/** Copy del carril. Se pasa por props para que la vista no dependa del proveedor i18n. */
export interface RailDict {
  rail_label: string;
  rail_tab_individual: string;
  rail_tab_groups: string;
  rail_members: string;
  rail_toggle_group: string;
  rail_whole_group: string;
  rail_members_loading: string;
  rail_members_none: string;
  rail_empty: string;
  rail_empty_groups: string;
}

export interface RosterRailProps {
  athletes: RailAthlete[];
  groups: RailGroup[];
  tab: RailTab;
  /** Sujeto actualmente mostrado por la pantalla (viene de la URL). */
  selected: Subject;
  /** Grupo abierto en acordeón, o null. Independiente de la selección. */
  expandedGroupId: string | null;
  /** Carril desplegado (hover/foco). */
  expanded: boolean;
  loading: boolean;
  /** Trayendo los miembros del grupo desplegado. */
  membersLoading: boolean;
  t: RailDict;

  onTabChange: (tab: RailTab) => void;
  onSelectAthlete: (athleteId: string) => void;
  onSelectGroup: (groupId: string) => void;
  onToggleGroup: (groupId: string) => void;
  onExpandedChange: (expanded: boolean) => void;
}
