// ─────────────────────────────────────────────────────────────────────────────
// catalogo-ejercicios-natacion.ts
// Catálogo cerrado de ejercicios de natación — Notación v3.2 §3.3 y §19
// Cada valor está decidido por el fundador y NO puede modificarse.
// ─────────────────────────────────────────────────────────────────────────────

// ═══════════════════════════════════════════════════════════════════════════════
// §3.3 — Estilos de natación
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Estilos de natación con sus abreviaturas oficiales (§3.3, tabla de abreviaturas).
 *
 * - «Crol» NO es abreviatura; es el ejercicio por defecto.
 * - «Esp.», «Brz.», «Marip.» llevan punto porque SON abreviaturas.
 * - «Estilos» NO se abrevia: «Est.» se confundiría con «Esp.».
 */
export const ESTILOS = {
	/** Crol — ejercicio por defecto. No se escribe cuando es el único (§3.3). */
	Crol: {
		codigo: "Crol",
		nombre: "Crol",
		esAbreviatura: false,
		esDefault: true,
	},
	/** Esp. — abreviatura de Espalda (§3.3). */
	Esp: {
		codigo: "Esp.",
		nombre: "Espalda",
		esAbreviatura: true,
		esDefault: false,
	},
	/** Brz. — abreviatura de Braza (§3.3). */
	Brz: {
		codigo: "Brz.",
		nombre: "Braza",
		esAbreviatura: true,
		esDefault: false,
	},
	/** Marip. — abreviatura de Mariposa (§3.3). */
	Marip: {
		codigo: "Marip.",
		nombre: "Mariposa",
		esAbreviatura: true,
		esDefault: false,
	},
	/** Estilos — los cuatro estilos en orden. Sin abreviar (§3.3). */
	Estilos: {
		codigo: "Estilos",
		nombre: "Estilos",
		esAbreviatura: false,
		esDefault: false,
	},
} as const;

/** Código de estilo válido. */
export type CodigoEstilo = (typeof ESTILOS)[keyof typeof ESTILOS]["codigo"];

// ═══════════════════════════════════════════════════════════════════════════════
// §3.3 — Variantes de pies (kick)
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Variantes de pies — trabajo de piernas con tabla u otro material (§3.3).
 * Formato: «Pies» + estilo.
 */
export const PIES = {
	PiesCrol: { codigo: "Pies Crol", estilo: "Crol" },
	PiesEsp: { codigo: "Pies Esp.", estilo: "Esp." },
	PiesBrz: { codigo: "Pies Brz.", estilo: "Brz." },
	PiesMarip: { codigo: "Pies Marip.", estilo: "Marip." },
} as const;

/** Código de variante de pies válido. */
export type CodigoPies = (typeof PIES)[keyof typeof PIES]["codigo"];

// ═══════════════════════════════════════════════════════════════════════════════
// §3.3 — Variantes de brazos (arms-only)
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Variantes de brazos — trabajo solo de brazos (§3.3).
 * Formato: «Brazos» + estilo.
 *
 * REGLA §3.3: el material «Pull» implica solo-brazos, así que escribir
 * «Brazos Crol» es innecesario cuando Pull está presente.
 * «Brazos» SIN Pull significa arrastrar las piernas sin flotación
 * — un ejercicio diferente y más duro.
 */
export const BRAZOS = {
	BrazosCrol: { codigo: "Brazos Crol", estilo: "Crol" },
	BrazosEsp: { codigo: "Brazos Esp.", estilo: "Esp." },
	BrazosBrz: { codigo: "Brazos Brz.", estilo: "Brz." },
	BrazosMarip: { codigo: "Brazos Marip.", estilo: "Marip." },
} as const;

/** Código de variante de brazos válido. */
export type CodigoBrazos = (typeof BRAZOS)[keyof typeof BRAZOS]["codigo"];

// ═══════════════════════════════════════════════════════════════════════════════
// §3.3 — Trabajo técnico
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Trabajo técnico (§3.3).
 *
 * - Código: «Tec».
 * - Puede llevar nombre de ejercicio técnico después: «Tec Doble Entrada»,
 *   «Tec Punto Muerto», etc.
 * - «Tec» solo es válido: el generador NO DEBE autocompletar el nombre.
 */
export const TECNICO = {
	codigo: "Tec",
	/**
	 * Ejemplos de nombres técnicos que pueden aparecer tras «Tec» (§3.3).
	 * La lista NO es cerrada: el entrenador puede inventar nombres técnicos.
	 * Solo se incluyen aquí como ejemplos documentados.
	 */
	ejemplos: ["Tec Doble Entrada", "Tec Punto Muerto"] as const,
	/**
	 * «Tec» solo (sin nombre de ejercicio) es una entrada válida.
	 * El generador NO DEBE autocompletar ni añadir texto (§3.3).
	 */
	soloEsValido: true,
} as const;

// ═══════════════════════════════════════════════════════════════════════════════
// §3.7 — Trabajo en seco (dryland)
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Trabajo en seco (§3.7).
 *
 * - Código: «Seco».
 * - El volumen se mide en TIEMPO o REPETICIONES, NUNCA en metros.
 * - NO suma metros al total de la sesión.
 */
export const SECO = {
	codigo: "Seco",
	/** El volumen se mide en tiempo o repeticiones, nunca en metros (§3.7). */
	volumenEnMetros: false,
	/** No suma metros al total de la sesión (§3.7). */
	sumaMetrosSesion: false,
} as const;

// ═══════════════════════════════════════════════════════════════════════════════
// Reglas de negocio codificadas (§3.3)
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Reglas de comportamiento que el generador y el parser deben respetar (§3.3).
 * Codificadas aquí como referencia ejecutable.
 */
export const REGLAS_EJERCICIOS = {
	/**
	 * REGLA 1 (§3.3): el material «Pull» implica solo-brazos.
	 * Escribir «Brazos Crol» es innecesario cuando Pull está presente.
	 */
	pullImplicaBrazos: true,

	/**
	 * REGLA 2 (§3.3): «Brazos» sin Pull significa arrastrar piernas sin flotación.
	 * Es un ejercicio diferente (y más duro) que con Pull.
	 */
	brazosSinPullEsDiferente: true,

	/**
	 * REGLA 3 (§3.3): cuando se prescribe una zona, el estilo DEBE declararse
	 * salvo que sea el por defecto (Crol).
	 */
	zonaRequiereEstiloExplicitoSiNoCrol: true,

	/**
	 * REGLA 4 (§3.3): el ejercicio por defecto es Crol.
	 * Cuando es el único ejercicio, NO se escribe.
	 */
	ejercicioDefault: "Crol" as const,
} as const;

// ═══════════════════════════════════════════════════════════════════════════════
// Unión de todos los códigos de ejercicio
// ═══════════════════════════════════════════════════════════════════════════════

/** Todos los códigos de ejercicio posibles en el catálogo. */
export type CodigoEjercicio =
	| CodigoEstilo
	| CodigoPies
	| CodigoBrazos
	| (typeof TECNICO)["codigo"]
	| (typeof SECO)["codigo"];
