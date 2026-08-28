/**
 * Plantilla de sistema por defecto — Zonas de intensidad
 *
 * Fuente de verdad: Notación de sesiones de entrenamiento v3.2 §3.4
 * Referencia cruzada: Informe 01 · Zonas de intensidad y catálogo deportivo §6.1
 *
 * Este fichero describe la plantilla DEFAULT del sistema (6 zonas, 11 subzonas).
 * NO es editable en número de zonas: siempre son 6.
 * Lo que varía son los VALORES numéricos por atleta.
 *
 * Un atleta PUEDE crear su propia plantilla personalizada con:
 *   - De 3 a 12 zonas
 *   - De 1 a 3 subzonas por zona
 *   - Nombre y abreviatura libres
 *
 * NOTA SIKU (SIKU_AI_RULES.md §2):
 *   SIKU opera internamente con un modelo topológico de 13 zonas (Z0–Z13).
 *   Esta plantilla de 6 zonas (Z0–Z5) es la simplificación de cara al usuario.
 *   Ambos modelos coexisten — la notación no anula el modelo interno de SIKU.
 */

// ---------------------------------------------------------------------------
// §3.4  Hitos fisiológicos que delimitan las zonas
// ---------------------------------------------------------------------------

/**
 * Hitos fisiológicos que cierran cada zona por arriba (§3.4).
 * La notación no los mueve: son anclas fijas del modelo.
 */
export const PHYSIOLOGICAL_MILESTONES = {
	/** Z0 no tiene hito de cierre — es el suelo del sistema */
	Z0: null,
	/** Z1 se cierra en el umbral aeróbico (al final de Z1b) */
	Z1: "aerobic_threshold",
	/** Z2 se cierra en el umbral anaeróbico / LT2 (al final de Z2b) */
	Z2: "anaerobic_threshold_lt2",
	/** Z3 se cierra en el VO₂máx (al final de Z3b) */
	Z3: "vo2max",
	/** Z4 no tiene hito de cierre con nombre canónico */
	Z4: null,
	/** Z5 techo: mejor marca personal del atleta */
	Z5: "best_record",
} as const;

export type PhysiologicalMilestone =
	(typeof PHYSIOLOGICAL_MILESTONES)[keyof typeof PHYSIOLOGICAL_MILESTONES];

// ---------------------------------------------------------------------------
// §3.4  Definición de subzonas
// ---------------------------------------------------------------------------

/**
 * Subzona de la plantilla por defecto.
 *
 * - `zoneNumber`: número de zona principal (0–5)
 * - `subzoneCode`: letra de subzona (`null` si la zona no se subdivide)
 * - `code`: código canónico que se escribe en la notación (p.ej. "Z2b")
 *
 * §3.4: «La subzona se escribe si el catálogo la tiene, letra incluida (Z2b),
 *        y NO se colapsa a la zona padre.»
 */
export interface DefaultSubzone {
	readonly zoneNumber: number;
	readonly subzoneCode: string | null;
	readonly code: string;
	readonly sequenceOrder: number;
}

// ---------------------------------------------------------------------------
// §3.4  Zonas por defecto del sistema (6 zonas, 11 subzonas)
// ---------------------------------------------------------------------------

/**
 * Zona de la plantilla por defecto del sistema.
 *
 * §3.4: «El número de zonas de la plantilla de sistema NO es editable (siempre 6).»
 */
export interface DefaultZone {
	readonly zoneNumber: number;
	readonly name: string;
	readonly closingMilestone: string | null;
	readonly subzones: readonly DefaultSubzone[];
}

/** Número fijo de zonas en la plantilla de sistema (§3.4) */
export const SYSTEM_ZONE_COUNT = 6 as const;

/** Número total de subzonas en la plantilla de sistema */
export const SYSTEM_SUBZONE_COUNT = 11 as const;

/**
 * Plantilla de sistema por defecto: 6 zonas, 11 subzonas (§3.4).
 *
 * | Código | Subzonas          | Nombre                       | Hito de cierre                          |
 * |--------|-------------------|------------------------------|-----------------------------------------|
 * | Z0     | Z0 (sin subzonas) | Zona de Recuperación         | — (suelo)                               |
 * | Z1     | Z1a, Z1b          | Zona Aeróbica Ligera         | Umbral aeróbico (en Z1b)                |
 * | Z2     | Z2a, Z2b          | Zona Aeróbico Medio          | Umbral anaeróbico / LT2 (en Z2b)       |
 * | Z3     | Z3a, Z3b          | Zona Aeróbica Intensiva      | VO₂máx (en Z3b)                         |
 * | Z4     | Z4a, Z4b          | Zona Anaeróbica Láctica      | —                                       |
 * | Z5     | Z5a, Z5b          | Zona Anaeróbica Aláctica     | Techo: mejor marca                      |
 */
export const DEFAULT_INTENSITY_ZONES = [
	{
		zoneNumber: 0,
		name: "Zona de Recuperación",
		closingMilestone: null,
		subzones: [
			{ zoneNumber: 0, subzoneCode: null, code: "Z0", sequenceOrder: 0 },
		],
	},
	{
		zoneNumber: 1,
		name: "Zona Aeróbica Ligera",
		closingMilestone: "aerobic_threshold",
		subzones: [
			{ zoneNumber: 1, subzoneCode: "a", code: "Z1a", sequenceOrder: 1 },
			{ zoneNumber: 1, subzoneCode: "b", code: "Z1b", sequenceOrder: 2 },
		],
	},
	{
		zoneNumber: 2,
		name: "Zona Aeróbico Medio",
		closingMilestone: "anaerobic_threshold_lt2",
		subzones: [
			{ zoneNumber: 2, subzoneCode: "a", code: "Z2a", sequenceOrder: 3 },
			{ zoneNumber: 2, subzoneCode: "b", code: "Z2b", sequenceOrder: 4 },
		],
	},
	{
		zoneNumber: 3,
		name: "Zona Aeróbica Intensiva",
		closingMilestone: "vo2max",
		subzones: [
			{ zoneNumber: 3, subzoneCode: "a", code: "Z3a", sequenceOrder: 5 },
			{ zoneNumber: 3, subzoneCode: "b", code: "Z3b", sequenceOrder: 6 },
		],
	},
	{
		zoneNumber: 4,
		name: "Zona Anaeróbica Láctica",
		closingMilestone: null,
		subzones: [
			{ zoneNumber: 4, subzoneCode: "a", code: "Z4a", sequenceOrder: 7 },
			{ zoneNumber: 4, subzoneCode: "b", code: "Z4b", sequenceOrder: 8 },
		],
	},
	{
		zoneNumber: 5,
		name: "Zona Anaeróbica Aláctica",
		closingMilestone: "best_record",
		subzones: [
			{ zoneNumber: 5, subzoneCode: "a", code: "Z5a", sequenceOrder: 9 },
			{ zoneNumber: 5, subzoneCode: "b", code: "Z5b", sequenceOrder: 10 },
		],
	},
] as const satisfies readonly DefaultZone[];

export type DefaultZoneNumber =
	(typeof DEFAULT_INTENSITY_ZONES)[number]["zoneNumber"];

// ---------------------------------------------------------------------------
// §3.4  Lista plana de las 11 subzonas (para búsquedas rápidas)
// ---------------------------------------------------------------------------

/**
 * Las 11 subzonas en orden secuencial, extraídas de la plantilla.
 * Útil para validación y lookup por código.
 */
export const DEFAULT_SUBZONE_CODES = [
	"Z0",
	"Z1a",
	"Z1b",
	"Z2a",
	"Z2b",
	"Z3a",
	"Z3b",
	"Z4a",
	"Z4b",
	"Z5a",
	"Z5b",
] as const;

export type DefaultSubzoneCode = (typeof DEFAULT_SUBZONE_CODES)[number];

// ---------------------------------------------------------------------------
// §3.4  Palabras cualitativas (Qualitative words mapping)
// ---------------------------------------------------------------------------

/**
 * Mapeo de palabras cualitativas a zonas de la plantilla activa (§3.4).
 *
 * Reglas:
 *   1. 'Suave' → zona de natación más baja del catálogo activo (Z0 en la plantilla default)
 *   2. 'Máx'   → zona de natación más alta del catálogo activo (Z5 en la plantilla default)
 *   3. El conjunto de palabras admitidas es CERRADO y lo define EL CATÁLOGO DE ZONAS
 *   4. Sin un mapeo declarado, solo 'Suave' y 'Máx' son válidas
 *   5. Una palabra cualitativa puede fusionarse con volumen sin barras:
 *      `50m Suave`, `8x25m Máx | d./1' |`
 */
export const DEFAULT_QUALITATIVE_WORDS = {
	/** Zona más baja del catálogo activo */
	Suave: "Z0",
	/** Zona más alta del catálogo activo */
	Máx: "Z5b",
} as const;

export type QualitativeWord = keyof typeof DEFAULT_QUALITATIVE_WORDS;

// ---------------------------------------------------------------------------
// §3.4  Restricciones de la plantilla de sistema
// ---------------------------------------------------------------------------

/**
 * Restricciones de la plantilla de sistema (§3.4).
 * Aplican SOLO a la plantilla default — las plantillas personalizadas
 * del atleta tienen rangos distintos.
 */
export const SYSTEM_TEMPLATE_CONSTRAINTS = {
	/** Número fijo de zonas en la plantilla de sistema */
	zoneCount: 6,
	/** Las zonas del sistema NO son editables en número */
	zoneCountEditable: false,
	/** Lo que cambia son los VALORES numéricos por atleta */
	valuesEditable: true,
} as const;

/**
 * Restricciones para plantillas personalizadas del atleta (§3.4).
 */
export const CUSTOM_TEMPLATE_CONSTRAINTS = {
	/** Mínimo de zonas permitidas en una plantilla personalizada */
	minZones: 3,
	/** Máximo de zonas permitidas en una plantilla personalizada */
	maxZones: 12,
	/** Mínimo de subzonas por zona */
	minSubzonesPerZone: 1,
	/** Máximo de subzonas por zona */
	maxSubzonesPerZone: 3,
	/** Nombre y abreviatura son libres */
	freeNaming: true,
} as const;
