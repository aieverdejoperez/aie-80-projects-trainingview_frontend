/**
 * Catálogo de materiales de natación — Notación v3.2 §3.6
 *
 * Cada material se define con:
 *   - id: clave interna (snake_case)
 *   - nombre: nombre canónico tal como aparece en la notación
 *   - descripcion: breve explicación del material
 *   - esResistido: true si el material permite declaración de carga
 *   - unidadCarga: unidad de la carga declarada (solo si esResistido)
 *   - implicaPropulsion: restricción de propulsión implícita al usar este material
 *
 * Reglas de combinación (§3.6):
 *   1. Varios materiales se separan con ` - ` (espacio guion espacio):
 *        Pull - Palas, Tuba - Aletas - Palas
 *   2. Un material resistido con carga declarada lleva la carga entre
 *      paréntesis justo después del implemento:
 *        Paracaídas (60%)
 *   3. El porcentaje se refiere a la carga máxima de arrastre del nadador,
 *      NO a un 1RM de gimnasio.
 *   4. Sin test de arrastre previo, no se escribe porcentaje: solo el nombre.
 */

// ─── Tipos ───────────────────────────────────────────────────────────

/** Restricción de propulsión implícita al usar un material (§3.3, §3.6). */
export type ImplicacionPropulsion = "solo_brazos" | "solo_pies" | null;

/** Unidad de carga para materiales resistidos. */
export type UnidadCarga = "%" | "kg";

/** Definición de un material de natación. */
export interface MaterialNatacion {
	readonly id: string;
	readonly nombre: string;
	readonly descripcion: string;
	readonly esResistido: boolean;
	readonly unidadCarga: UnidadCarga | null;
	readonly implicaPropulsion: ImplicacionPropulsion;
}

// ─── Catálogo ────────────────────────────────────────────────────────

/**
 * Catálogo completo de materiales de natación reconocidos por la notación v3.2.
 * §3.6 — Materiales
 */
export const MATERIALES_NATACION = [
	{
		id: "pull",
		nombre: "Pull",
		descripcion:
			'Pull-buoy. Implica nado solo de brazos (§3.3): no es necesario escribir "Brazos Crol".',
		esResistido: false,
		unidadCarga: null,
		implicaPropulsion: "solo_brazos",
	},
	{
		id: "palas",
		nombre: "Palas",
		descripcion: "Palas de mano (hand paddles).",
		esResistido: false,
		unidadCarga: null,
		implicaPropulsion: null,
	},
	{
		id: "aletas",
		nombre: "Aletas",
		descripcion: "Aletas de natación (fins).",
		esResistido: false,
		unidadCarga: null,
		implicaPropulsion: null,
	},
	{
		id: "tuba",
		nombre: "Tuba",
		descripcion: "Tubo frontal (frontal snorkel).",
		esResistido: false,
		unidadCarga: null,
		implicaPropulsion: null,
	},
	{
		id: "tabla",
		nombre: "Tabla",
		descripcion: "Tabla de natación (kickboard). Implica nado solo de pies.",
		esResistido: false,
		unidadCarga: null,
		implicaPropulsion: "solo_pies",
	},
	{
		id: "paracaidas",
		nombre: "Paracaídas",
		descripcion:
			'Paracaídas de arrastre (parachute). Material resistido; permite declarar carga como porcentaje de la carga máxima de arrastre del nadador: "Paracaídas (60%)".',
		esResistido: true,
		unidadCarga: "%",
		implicaPropulsion: null,
	},
	{
		id: "goma",
		nombre: "Goma",
		descripcion:
			'Goma elástica de resistencia (resistance band). Material resistido; permite declarar carga en kilogramos: "Goma (3 kg)".',
		esResistido: true,
		unidadCarga: "kg",
		implicaPropulsion: null,
	},
] as const;

// ─── Tipos derivados ─────────────────────────────────────────────────

/** Unión de los IDs válidos de material. */
export type MaterialId = (typeof MATERIALES_NATACION)[number]["id"];

/** Unión de los nombres canónicos de material. */
export type MaterialNombre = (typeof MATERIALES_NATACION)[number]["nombre"];

// ─── Separador de materiales ─────────────────────────────────────────

/**
 * Separador canónico para combinar varios materiales en una misma línea (§3.6).
 * Ejemplo: "Pull - Palas", "Tuba - Aletas - Palas"
 */
export const SEPARADOR_MATERIALES = " - " as const;

// ─── Reglas de implicación ───────────────────────────────────────────

/**
 * Mapa de materiales que implican una restricción de propulsión (§3.3, §3.6).
 *
 * - Pull  → solo_brazos (no hace falta escribir "Brazos Crol")
 * - Tabla → solo_pies   (no hace falta escribir "Pies Crol")
 */
export const IMPLICACIONES_PROPULSION = {
	pull: "solo_brazos",
	tabla: "solo_pies",
} as const satisfies Partial<Record<MaterialId, ImplicacionPropulsion>>;

// ─── Materiales resistidos ───────────────────────────────────────────

/**
 * IDs de materiales que admiten declaración de carga (§3.6).
 *
 * - Paracaídas: carga en % de la carga máxima de arrastre del nadador
 * - Goma: carga en kg
 *
 * Sin un test de arrastre previo, no se escribe porcentaje —
 * solo el nombre del implemento.
 */
export const MATERIALES_RESISTIDOS = ["paracaidas", "goma"] as const;

/** Unión de los IDs de materiales resistidos. */
export type MaterialResistidoId = (typeof MATERIALES_RESISTIDOS)[number];
