/**
 * notation-types.ts — Modelo de datos de la notación v3.2
 *
 * Tipos compartidos entre el parser (texto → JSON), el renderer (JSON → texto)
 * y el validador aritmético. NO depende de los tipos V6 del editor: es un modelo
 * intermedio que se puede convertir hacia/desde V6ExerciseNode.
 *
 * Los 6 niveles de la notación (§1):
 *   Sesión ⊃ Bloque ⊃ Serie ⊃ Intervalo ⊃ Repetición ⊃ Ejercicio
 *
 * Regla de omisión: un nivel con exactamente 1 elemento no se escribe.
 */

// ─── Volumen ──────────────────────────────────────────────────────────

/** Unidad de volumen: metros o tiempo. Nunca las dos en la misma línea. */
export type VolumeUnit = "meters" | "time";

/** Volumen de UNA repetición (§3.2). */
export interface Volume {
	/** Valor crudo tal como se escribe: "100m", "2'", "45\"", "1'30\"". */
	raw: string;
	/** Valor numérico normalizado en la unidad base (metros o segundos). */
	value: number;
	/** Unidad. */
	unit: VolumeUnit;
}

// ─── Descanso / Ciclo ─────────────────────────────────────────────────

/**
 * Modo de descanso (§3.5).
 * - 'd' = pausa fija (descanso pasivo): el nadador para N segundos.
 * - 'c' = tiempo de salida (ciclo): la siguiente rep arranca cada N segundos.
 */
export type RestMode = "d" | "c";

/** Descanso o ciclo (§3.5). */
export interface Rest {
	/** 'd' = descanso pasivo, 'c' = ciclo de salida. */
	mode: RestMode;
	/** Valor crudo: "20\"", "1'", "1'30\"", "2'". */
	raw: string;
	/** Valor en segundos. */
	seconds: number;
}

// ─── Ejercicio ────────────────────────────────────────────────────────

/**
 * Un ejercicio dentro de una composición (§4).
 * La composición describe qué se hace en cada tramo de la repetición.
 */
export interface CompositionSegment {
	/** Distancia de este tramo: "50m", "25m", "200m". */
	volumeRaw: string;
	/** Valor numérico en metros o segundos. */
	volumeValue: number;
	/** Unidad del tramo. */
	volumeUnit: VolumeUnit;
	/** Ejercicio del tramo: "Crol", "Esp.", "Punto Muerto", etc. */
	exercise: string;
}

// ─── Material ─────────────────────────────────────────────────────────

/** Un material con carga opcional (§3.6). */
export interface Material {
	/** Nombre canónico: "Pull", "Palas", "Aletas", "Paracaídas", etc. */
	name: string;
	/** Carga declarada, si la hay: "60%", "3 kg". */
	load?: string;
}

// ─── Desglose por repeticiones ────────────────────────────────────────

/**
 * Una línea de desglose (§6): lo que cambia en un rango de repeticiones.
 * Ej: "1º-2º   Tec Doble Entrada | Z1 | d./10\" |"
 */
export interface BreakdownLine {
	/** Rango: "1º-2º", "3º", "13º-16º". */
	range: string;
	/** Primera repetición del rango (1-based). */
	from: number;
	/** Última repetición del rango (1-based, inclusive). */
	to: number;
	/** Ejercicio, si cambia en este rango. */
	exercise?: string;
	/** Composición, si cambia en este rango. */
	composition?: CompositionSegment[];
	/** Zona/intensidad, si cambia en este rango. */
	intensity?: string;
	/** Descanso, si cambia en este rango. */
	rest?: Rest;
	/** Material, si cambia en este rango. */
	materials?: Material[];
}

// ─── Línea de ejercicio ───────────────────────────────────────────────

/**
 * Una línea de ejercicio (§2): lo que el deportista hace.
 * "- 6x100m | Esp. | Z1 | d./20\" | Pull - Palas |"
 */
export interface ExerciseLine {
	type: "exercise";
	/** Número de repeticiones. 1 si no se escribe "Nx". */
	multiplier: number;
	/** Volumen de UNA repetición. */
	volume: Volume;
	/** Ejercicio declarado. undefined = el default del deporte. */
	exercise?: string;
	/** Composición de la repetición (§4). undefined = ejercicio homogéneo. */
	composition?: CompositionSegment[];
	/** Zona o intensidad (§3.4). */
	intensity?: string;
	/** Descanso o ciclo (§3.5). */
	rest?: Rest;
	/** Materiales (§3.6). */
	materials?: Material[];
	/** Desglose por repeticiones (§6), si hay variaciones. */
	breakdown?: BreakdownLine[];
	/** Ritmo objetivo (§17), solo si el entrenador lo pide. */
	pace?: string;
	/** Brazadas por largo (§17), solo si se especifica. */
	strokeCount?: string;
}

// ─── Contenedor ───────────────────────────────────────────────────────

/**
 * Un contenedor (§8): serie o bloque que se repite N veces.
 * "- 3x | d./2':"
 * Se distingue del intervalo porque NO lleva volumen y cierra en ":".
 */
export interface Container {
	type: "container";
	/** Número de ejecuciones. */
	multiplier: number;
	/** Descanso ENTRE ejecuciones del contenedor (no entre lo de dentro). */
	rest?: Rest;
	/** Lo que contiene: líneas de ejercicio y/u otros contenedores. */
	items: NotationItem[];
}

// ─── Elemento genérico ───────────────────────────────────────────────

/** Cualquier elemento dentro de un bloque: ejercicio o contenedor. */
export type NotationItem = ExerciseLine | Container;

// ─── Bloque ───────────────────────────────────────────────────────────

/**
 * Un bloque (§12): grupo de elementos separados por líneas en blanco.
 * No tiene nombre ni título (§14: "no se ponen títulos de bloque").
 */
export interface NotationBlock {
	items: NotationItem[];
}

// ─── Atributos de sesión ──────────────────────────────────────────────

/** Tipo de sesión (§18). */
export type SessionType = "Selectiva" | "Compleja" | "Suplementaria";
/** Papel del día (§18). */
export type SessionRole = "Principal" | "Complementaria";
/** Carga de la sesión (§18). */
export type SessionLoad = "Desarrollo" | "Mantenimiento" | "Recuperación";

/** Atributos opcionales de la sesión entera (§18). */
export interface SessionAttributes {
	type?: SessionType;
	role?: SessionRole;
	load?: SessionLoad;
}

// ─── Sesión ───────────────────────────────────────────────────────────

/**
 * Una sesión completa en el modelo de notación v3.2.
 * Es la raíz del árbol: contiene bloques, que contienen el resto.
 */
export interface NotationSession {
	/** Atributos opcionales de la sesión (§18). */
	attributes?: SessionAttributes;
	/** Bloques de la sesión, separados por líneas en blanco. */
	blocks: NotationBlock[];
}

// ─── Totales ──────────────────────────────────────────────────────────

/**
 * Totales calculados de la sesión (§13).
 * Tres totales que NO se suman entre sí.
 */
export interface SessionTotals {
	/** Metros de agua. */
	distanceMeters: number;
	/** Tiempo de agua en segundos (solo si el volumen va por tiempo). */
	timeSeconds: number;
	/** Trabajo en seco en segundos (o reps, separado). */
	drylandSeconds: number;
	/** Pausa conocida total en segundos. El ciclo c./ NO entra. */
	restSeconds: number;
}

// ─── Resultado de validación ──────────────────────────────────────────

export type ValidationSeverity = "error" | "warning";

/** Un problema encontrado por el validador (§15). */
export interface ValidationIssue {
	/** Severidad: 'error' bloquea (reglas 1-4), 'warning' es descartable (5-10). */
	severity: ValidationSeverity;
	/** Número de regla del §15. */
	rule: number;
	/** Mensaje legible. */
	message: string;
	/** Ruta al elemento con el problema (ej: "bloque 2 > serie 1 > intervalo 3"). */
	path?: string;
}
