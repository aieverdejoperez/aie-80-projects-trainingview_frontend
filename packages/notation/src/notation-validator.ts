// @ts-nocheck
/**
 * notation-validator.ts — Validador aritmético de la notación v3.2
 *
 * Implementa las comprobaciones de bloqueo (errores) y advertencias
 * descritas en §15 de la especificación.
 */

import type {
	Container,
	ExerciseLine,
	NotationItem,
	NotationSession,
	ValidationIssue,
	ValidationSeverity,
} from "./notation-types";

/**
 * Función principal que ejecuta todas las validaciones sobre una sesión.
 * @param session La sesión de entrenamiento a validar.
 * @param poolLengthM Longitud de la piscina en metros (por defecto 25).
 * @returns Array de incidencias encontradas.
 */
export function validateSession(
	session: NotationSession,
	poolLengthM = 25,
): ValidationIssue[] {
	const issues: ValidationIssue[] = [];

	issues.push(...checkCompositionSums(session));
	issues.push(...checkBreakdownRanges(session));
	issues.push(...checkIndentation(session));
	issues.push(...checkTotalVolume(session));
	issues.push(...checkCapacityOrder(session));
	issues.push(...checkPoolLength(session, poolLengthM));
	issues.push(...checkZoneWithoutStyle(session));
	issues.push(...checkTrailingRest(session));

	return issues;
}

// ─── Utilidades de recorrido ──────────────────────────────────────────

type WalkCallback = (
	item: NotationItem,
	path: string,
	depth: number,
	parentStyle?: string,
) => void;

function walkSession(session: NotationSession, callback: WalkCallback) {
	session.blocks.forEach((block, bIndex) => {
		block.items.forEach((item, iIndex) => {
			walkItem(
				item,
				`Bloque ${bIndex + 1} > Elemento ${iIndex + 1}`,
				0,
				"Crol",
				callback,
			);
		});
	});
}

function walkItem(
	item: NotationItem,
	path: string,
	depth: number,
	inheritedStyle: string,
	callback: WalkCallback,
) {
	// Determinar el estilo heredado o propio
	let currentStyle = inheritedStyle;
	if (item.type === "exercise" && item.exercise) {
		currentStyle = item.exercise;
	}

	callback(item, path, depth, currentStyle);

	if (item.type === "container") {
		item.items.forEach((child, index) => {
			walkItem(
				child,
				`${path} > Elemento ${index + 1}`,
				depth + 1,
				currentStyle,
				callback,
			);
		});
	}
}

// ─── Comprobaciones de BLOQUEO (errores) ──────────────────────────────

/**
 * §15 regla 1: Los ejercicios de una repetición compuesta suman su volumen.
 */
export function checkCompositionSums(
	session: NotationSession,
): ValidationIssue[] {
	const issues: ValidationIssue[] = [];

	walkSession(session, (item, path) => {
		if (item.type === "exercise") {
			// Comprobar la composición de la línea principal
			if (item.composition && item.composition.length > 0) {
				const sum = item.composition.reduce(
					(acc, seg) => acc + seg.volumeValue,
					0,
				);
				if (sum !== item.volume.value) {
					issues.push({
						severity: "error",
						rule: 1,
						message: `La composición suma ${sum} pero el volumen declarado es ${item.volume.value}.`,
						path,
					});
				}
			}

			// Comprobar composiciones dentro del desglose
			if (item.breakdown) {
				item.breakdown.forEach((line, index) => {
					if (line.composition && line.composition.length > 0) {
						const sum = line.composition.reduce(
							(acc, seg) => acc + seg.volumeValue,
							0,
						);
						if (sum !== item.volume.value) {
							issues.push({
								severity: "error",
								rule: 1,
								message: `La composición en el desglose ${line.range} suma ${sum} pero el volumen declarado es ${item.volume.value}.`,
								path: `${path} > Desglose ${index + 1}`,
							});
						}
					}
				});
			}
		}
	});

	return issues;
}

/**
 * §15 regla 2: Los rangos del desglose cubren todas las repeticiones sin huecos ni solapes.
 */
export function checkBreakdownRanges(
	session: NotationSession,
): ValidationIssue[] {
	const issues: ValidationIssue[] = [];

	walkSession(session, (item, path) => {
		if (
			item.type === "exercise" &&
			item.breakdown &&
			item.breakdown.length > 0
		) {
			const multiplier = item.multiplier;
			const covered = new Array(multiplier).fill(false);
			let errorFound = false;

			item.breakdown.forEach((line, index) => {
				// Validación de formato y límites del rango
				if (line.from < 1 || line.to > multiplier || line.from > line.to) {
					issues.push({
						severity: "error",
						rule: 2,
						message: `Rango inválido: ${line.range}. Debe estar entre 1 y ${multiplier}.`,
						path: `${path} > Desglose ${index + 1}`,
					});
					errorFound = true;
					return;
				}

				// Marcar las repeticiones cubiertas y buscar solapes
				for (let i = line.from - 1; i < line.to; i++) {
					if (covered[i]) {
						issues.push({
							severity: "error",
							rule: 2,
							message: `Solapamiento detectado en el rango: ${line.range}.`,
							path: `${path} > Desglose ${index + 1}`,
						});
						errorFound = true;
					}
					covered[i] = true;
				}
			});

			// Buscar huecos si no hubo errores previos
			if (!errorFound) {
				const missing = covered.findIndex((isCovered) => !isCovered);
				if (missing !== -1) {
					issues.push({
						severity: "error",
						rule: 2,
						message: `Faltan repeticiones por cubrir en el desglose (hueco alrededor de la repetición ${missing + 1}).`,
						path,
					});
				}
			}
		}
	});

	return issues;
}

/**
 * §15 regla 3: La sangría es múltiplo exacto de cuatro y no hay más de cuatro niveles.
 * (El validador revisa la profundidad estructural, no el texto).
 */
export function checkIndentation(session: NotationSession): ValidationIssue[] {
	const issues: ValidationIssue[] = [];

	walkSession(session, (item, path, depth) => {
		// Profundidad máxima estructural:
		// Nivel 0 (Bloque)
		// Nivel 1 (Serie / Contenedor)
		// Nivel 2 (Intervalo / Contenedor)
		// Nivel 3 (Desglose de repeticiones dentro del ejercicio)

		// Si depth es mayor a 2, significa que hay contenedores anidados en exceso.
		// (depth 0 = raíz de bloque, 1 = serie, 2 = intervalo/subserie).
		// Si llegamos a un item que está en depth > 2, el desglose se iría a depth > 3 (más de 4 niveles).

		// El modelo permite contenedor > contenedor > ejercicio.
		if (depth > 2) {
			issues.push({
				severity: "error",
				rule: 3,
				message:
					"Exceso de anidamiento. Se superan los 4 niveles de sangría permitidos.",
				path,
			});
		}
	});

	return issues;
}

/**
 * §15 regla 4: El volumen total declarado coincide con el recalculado desde la estructura.
 * (Si hubiera un total declarado, aquí se compararía).
 */
export function checkTotalVolume(session: NotationSession): ValidationIssue[] {
	// Actualmente la interfaz NotationSession no expone un volumen total declarado en el texto.
	// Esta regla está preparada para cuando se parseen totales explícitos del usuario para compararlos.
	return [];
}

// ─── Comprobaciones de ADVERTENCIA (warnings) ─────────────────────────

/**
 * §15 regla 5: Hay incompatibilidad o interferencia en el orden de capacidades.
 */
export function checkCapacityOrder(
	session: NotationSession,
): ValidationIssue[] {
	// Aquí se implementaría la lógica de análisis fisiológico (ej. fuerza -> velocidad -> anaeróbica).
	// Retornamos vacío por ser un análisis complejo fuera del alcance inmediato o pendiente de reglas.
	return [];
}

/**
 * §15 regla 8: La distancia de repetición es menor que el largo declarado de la piscina.
 */
export function checkPoolLength(
	session: NotationSession,
	poolLengthM = 25,
): ValidationIssue[] {
	const issues: ValidationIssue[] = [];

	walkSession(session, (item, path) => {
		if (item.type === "exercise" && item.volume.unit === "meters") {
			if (item.volume.value > 0 && item.volume.value < poolLengthM) {
				issues.push({
					severity: "warning",
					rule: 8,
					message: `La distancia de repetición (${item.volume.value}m) es menor que el largo de la piscina (${poolLengthM}m).`,
					path,
				});
			}

			// Comprobar en segmentos de composición
			if (item.composition) {
				item.composition.forEach((seg, index) => {
					if (
						seg.volumeUnit === "meters" &&
						seg.volumeValue > 0 &&
						seg.volumeValue < poolLengthM
					) {
						issues.push({
							severity: "warning",
							rule: 8,
							message: `La distancia del tramo compuesto (${seg.volumeValue}m) es menor que el largo de la piscina (${poolLengthM}m).`,
							path: `${path} > Composición ${index + 1}`,
						});
					}
				});
			}
		}
	});

	return issues;
}

/**
 * §15 regla 9: Se prescribe zona sin declarar el estilo, y el estilo no es el de por defecto.
 */
export function checkZoneWithoutStyle(
	session: NotationSession,
): ValidationIssue[] {
	const issues: ValidationIssue[] = [];

	walkSession(session, (item, path, depth, inheritedStyle) => {
		if (item.type === "exercise") {
			const isDefaultStyle =
				inheritedStyle === "Crol" || inheritedStyle === undefined;

			if (item.intensity && !item.exercise && !isDefaultStyle) {
				issues.push({
					severity: "warning",
					rule: 9,
					message: `Se prescribe zona de intensidad (${item.intensity}) sin declarar el estilo explícitamente, pero el estilo activo es ${inheritedStyle}.`,
					path,
				});
			}

			if (item.breakdown) {
				item.breakdown.forEach((line, index) => {
					if (
						line.intensity &&
						!line.exercise &&
						!item.exercise &&
						!isDefaultStyle
					) {
						issues.push({
							severity: "warning",
							rule: 9,
							message: `Se prescribe zona de intensidad (${line.intensity}) en el desglose sin declarar el estilo, pero el estilo activo es ${inheritedStyle}.`,
							path: `${path} > Desglose ${index + 1}`,
						});
					}
				});
			}
		}
	});

	return issues;
}

/**
 * §15 regla 10: La última línea de un contenedor lleva d./ y no hay nada de lo que separarla.
 */
export function checkTrailingRest(session: NotationSession): ValidationIssue[] {
	const issues: ValidationIssue[] = [];

	const checkContainerItems = (
		items: NotationItem[],
		containerPath: string,
	) => {
		if (items.length === 0) return;

		const lastItem = items[items.length - 1];
		if (!lastItem) return;
		if (lastItem.type === "exercise") {
			if (lastItem.rest && lastItem.rest.mode === "d") {
				issues.push({
					severity: "warning",
					rule: 10,
					message:
						"La última línea de la serie/bloque tiene un descanso (d./) pero no hay ninguna línea siguiente de la que separarse.",
					path: `${containerPath} > Último elemento`,
				});
			}
		} else if (lastItem.type === "container") {
			// Si el último es un contenedor, validamos recursivamente sus items,
			// pero el contenedor como tal tiene su propia pausa 'entre ejecuciones'
			// que no cuenta como trailing rest de la misma forma, a menos que el validador lo requiera.
			checkContainerItems(lastItem.items, `${containerPath} > Contenedor`);
		}
	};

	session.blocks.forEach((block, bIndex) => {
		checkContainerItems(block.items, `Bloque ${bIndex + 1}`);
	});

	return issues;
}
