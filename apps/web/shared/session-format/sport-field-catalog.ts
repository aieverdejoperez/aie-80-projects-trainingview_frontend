// Catálogo de campos del formulario de creación de un paso (serie/ronda), por deporte.
//
// NO es un vocabulario nuevo: rellena los slots que YA define `session-field-order.ts`
// (`volume · detail · intent · zone · rest · gear · pace`) con lo que cada deporte
// necesita. `multiplier` (repeticiones/series), `zone` (Z1-Z5), `rest` (d./c.) e
// `intent` (Suave/Tec/Prog/Sprint) son iguales en todos los deportes — no aparecen aquí
// porque no varían. Lo que SÍ varía por deporte son 4 cosas: la unidad de `volume`, el
// catálogo (o texto libre) de `detail`, las opciones de `gear`, y el rótulo/formato de
// `pace`.
//
// Alcance (decisión con Laurent, 2026-08-14): cobertura para los 8 `ActivityType` con
// estructura de entrenamiento prescribible. `physio/nutrition/psychology/recovery/rest`
// quedan FUERA a propósito — son sesiones de apoyo/descanso sin series que prescribir; el
// bloque tipo `notes` (texto libre) ya las cubre y no necesitan este formulario.

import type { ActivityType } from '@/lib/data/calendar-types';

/** Unidad(es) válidas para `volume` en este deporte. 1 = campo fijo; 2 = toggle (como
 * el `d./c.` de `RestEditor`) entre las dos. El sufijo se añade tal cual al valor
 * numérico, sin espacio — igual que ya hace el modelo con "100m"/"30''". */
export type VolumeUnit = 'm' | 'km' | "'" | "''" | 'reps';

export interface SportFieldConfig {
  volumeUnits: readonly [VolumeUnit] | readonly [VolumeUnit, VolumeUnit];
  /** `null` = texto libre, sin catálogo cerrado (el deporte no tiene un vocabulario finito). */
  detailOptions: readonly string[] | null;
  detailLabel: string;
  /** `[]` = el campo no se pinta: no aporta nada en este deporte. */
  gearOptions: readonly string[];
  showPace: boolean;
  paceLabel: string;
  paceHint: string;
}

/**
 * Estilos de natación — mismas 10 claves que `STYLE_HUE` en
 * `components/sesiones/session-block-tree.tsx` (no se duplica la lista de colores, solo
 * el vocabulario de nombres, que es lo que necesita un `<select>`).
 */
const SWIMMING_STYLES = [
  'Crol',
  'Esp',
  'Bra',
  'Mar',
  'Estilos',
  'PiesCrol',
  'PiesEsp',
  'PiesBra',
  'PiesMar',
  'Sub',
] as const;

const RUNNING_LIKE_GEAR = ['Zapatillas clavos', 'Chaleco lastre'] as const;

const SPORT_FIELD_CATALOG: Record<ActivityType, SportFieldConfig | null> = {
  swimming: {
    volumeUnits: ['m'],
    detailOptions: SWIMMING_STYLES,
    detailLabel: 'Estilo',
    gearOptions: ['Pull', 'Palas', 'Aletas', 'Tabla', 'Tubo', 'Gomas'],
    showPace: true,
    paceLabel: 'Ritmo objetivo',
    paceHint: "1'35/100",
  },
  running: {
    volumeUnits: ['km', "'"],
    detailOptions: null,
    detailLabel: 'Terreno',
    gearOptions: RUNNING_LIKE_GEAR,
    showPace: true,
    paceLabel: 'Ritmo objetivo',
    paceHint: "4'30/km",
  },
  trail: {
    volumeUnits: ['km', "'"],
    detailOptions: null,
    detailLabel: 'Terreno',
    gearOptions: [...RUNNING_LIKE_GEAR, 'Bastones'],
    showPace: true,
    paceLabel: 'Ritmo objetivo',
    paceHint: "5'00/km",
  },
  cycling: {
    volumeUnits: ['km', "'"],
    detailOptions: ['Llano', 'Rodante', 'Puerto', 'Descenso', 'Rodillo'],
    detailLabel: 'Terreno',
    gearOptions: ['Bici carretera', 'Bici MTB', 'Rodillo', 'Potenciómetro'],
    showPace: true,
    paceLabel: 'Potencia / velocidad',
    paceHint: '250W · 32km/h',
  },
  'cycling-road': {
    volumeUnits: ['km', "'"],
    detailOptions: ['Llano', 'Rodante', 'Puerto', 'Descenso', 'Rodillo'],
    detailLabel: 'Terreno',
    gearOptions: ['Bici carretera', 'Bici MTB', 'Rodillo', 'Potenciómetro'],
    showPace: true,
    paceLabel: 'Potencia / velocidad',
    paceHint: '250W · 32km/h',
  },
  strength: {
    volumeUnits: ['reps', "''"],
    detailOptions: null,
    detailLabel: 'Ejercicio',
    gearOptions: ['Barra', 'Mancuernas', 'Máquina', 'Peso corporal', 'Bandas', 'Kettlebell'],
    showPace: true,
    paceLabel: 'Carga',
    paceHint: '60kg · %70 1RM',
  },
  mobility: {
    volumeUnits: ["'"],
    detailOptions: null,
    detailLabel: 'Zona / tipo',
    gearOptions: ['Esterilla', 'Foam roller', 'Banda elástica'],
    showPace: false,
    paceLabel: '',
    paceHint: '',
  },
  // Composición multideporte (brick): el modelo no guarda un "deporte base" distinto
  // de `sportId` ni un deporte propio por bloque, así que no hay de dónde resolver un
  // catálogo específico. `resolveSportFieldConfig` cae al de natación por defecto (ver
  // abajo) — simplificación deliberada para esta tanda, no un bug: la mezcla fina por
  // segmento de un brick queda fuera de alcance.
  brick: null,
  physio: null,
  nutrition: null,
  psychology: null,
  recovery: null,
  rest: null,
};

/**
 * Config a usar para un deporte. `brick` (y cualquier deporte de apoyo, por si acaba
 * pidiendo el formulario alguna vez) cae a natación como base neutra en vez de `null`
 * duro, para que el formulario SIEMPRE tenga algo razonable que pintar.
 */
export function resolveSportFieldConfig(sportId: ActivityType): SportFieldConfig {
  return SPORT_FIELD_CATALOG[sportId] ?? (SPORT_FIELD_CATALOG.swimming as SportFieldConfig);
}

/** `true` cuando el deporte tiene estructura de entrenamiento prescribible por pasos. */
export function sportHasStepEditor(sportId: ActivityType): boolean {
  return SPORT_FIELD_CATALOG[sportId] !== null;
}
