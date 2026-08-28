// @ts-nocheck
/**
 * notation-renderer.ts — Generador de texto para notación v3.2
 *
 * Convierte el modelo NotationSession en el texto que leen los nadadores.
 */

import type {
	BreakdownLine,
	CompositionSegment,
	Container,
	ExerciseLine,
	Material,
	NotationBlock,
	NotationItem,
	NotationSession,
	Rest,
	SessionTotals,
	Volume,
} from "./notation-types";

/**
 * Convierte una sesión completa en texto notación v3.2 (§1, §18).
 */
export function renderSession(session: NotationSession): string {
	const parts: string[] = [];

	// 1. Atributos de la sesión (§18)
	if (session.attributes) {
		const attrParts: string[] = [];
		if (session.attributes.type) attrParts.push(session.attributes.type);
		if (session.attributes.role) attrParts.push(session.attributes.role);
		if (session.attributes.load) attrParts.push(session.attributes.load);

		if (attrParts.length > 0) {
			parts.push(attrParts.join(" · "));
		}
	}

	// 2. Bloques (§12)
	if (session.blocks && session.blocks.length > 0) {
		const renderedBlocks = session.blocks.map(renderBlock);
		parts.push(...renderedBlocks);
	}

	return parts.join("\n\n");
}

/**
 * Renderiza un bloque entero (§12).
 */
export function renderBlock(block: NotationBlock): string {
	return block.items.map((item) => renderItem(item, 0)).join("\n");
}

/**
 * Renderiza un elemento genérico con su nivel de sangría.
 */
export function renderItem(item: NotationItem, indent: number): string {
	if (item.type === "exercise") {
		return renderExerciseLine(item, indent);
	}
	return renderContainer(item, indent);
}

/**
 * Renderiza una línea de ejercicio normal (§2).
 */
export function renderExerciseLine(line: ExerciseLine, indent: number): string {
	const spaces = " ".repeat(indent * 4);
	let result = `${spaces}- `;

	if (line.multiplier > 1) {
		result += `${line.multiplier}x`;
	}

	// §3.4: las palabras cualitativas (Suave, Máx) se funden con el volumen
	// cuando son el ÚNICO dato de la línea (sin ejercicio, sin material, sin rest, sin composición).
	const isQualitativeWord =
		line.intensity && ["Suave", "Máx"].includes(line.intensity);
	const hasOtherFields =
		line.exercise ||
		line.rest ||
		line.composition ||
		(line.materials && line.materials.length > 0) ||
		line.strokeCount ||
		line.pace;
	const shouldFuse = isQualitativeWord && !hasOtherFields;

	if (shouldFuse) {
		result += `${renderVolume(line.volume)} ${line.intensity}`;
	} else {
		result += renderVolume(line.volume);

		const fields: string[] = [];

		// Composición o ejercicio principal
		if (line.composition && line.composition.length > 0) {
			fields.push(renderComposition(line.composition));
		} else if (line.exercise) {
			fields.push(line.exercise);
		}

		if (line.intensity) fields.push(line.intensity);
		if (line.rest) fields.push(renderRest(line.rest));
		if (line.materials && line.materials.length > 0)
			fields.push(renderMaterials(line.materials));
		if (line.strokeCount) fields.push(line.strokeCount);
		if (line.pace) fields.push(line.pace);

		if (fields.length > 0) {
			result += ` | ${fields.join(" | ")} |`;
		}
	}

	if (line.breakdown && line.breakdown.length > 0) {
		result += `\n${renderBreakdown(line.breakdown, indent + 1)}`;
	}

	return result;
}

/**
 * Renderiza un contenedor (serie o bloque repetido) (§8).
 */
export function renderContainer(container: Container, indent: number): string {
	const spaces = " ".repeat(indent * 4);
	let header = `${spaces}- ${container.multiplier}x`;

	if (container.rest) {
		header += ` | ${renderRest(container.rest)}:`;
	} else {
		header += ":";
	}

	const children = container.items
		.map((item) => renderItem(item, indent + 1))
		.join("\n");
	return `${header}\n${children}`;
}

/**
 * Renderiza el desglose de repeticiones (§6, §9).
 */
export function renderBreakdown(
	lines: BreakdownLine[],
	indent: number,
): string {
	const spaces = " ".repeat(indent * 4);
	const maxRangeLen = Math.max(...lines.map((l) => l.range.length));

	return lines
		.map((line) => {
			let str = `${spaces}- ${line.range.padEnd(maxRangeLen, " ")}`;
			const fields: string[] = [];

			if (line.composition && line.composition.length > 0) {
				fields.push(renderComposition(line.composition));
			} else if (line.exercise) {
				fields.push(line.exercise);
			}

			if (line.intensity) fields.push(line.intensity);
			if (line.rest) fields.push(renderRest(line.rest));
			if (line.materials && line.materials.length > 0)
				fields.push(renderMaterials(line.materials));

			if (fields.length > 0) {
				str += `   ${fields.join(" | ")} |`;
			}

			return str.trimEnd(); // Evita espacios finales innecesarios si no hay campos
		})
		.join("\n");
}

/**
 * Renderiza el volumen.
 */
export function renderVolume(vol: Volume): string {
	return vol.raw;
}

/**
 * Renderiza la pausa o ciclo de salida (§3.5).
 */
export function renderRest(rest: Rest): string {
	return `${rest.mode}./${rest.raw}`;
}

/**
 * Renderiza los materiales con sus posibles cargas (§3.6).
 */
export function renderMaterials(materials: Material[]): string {
	return materials
		.map((m) => (m.load ? `${m.name} (${m.load})` : m.name))
		.join(" - ");
}

/**
 * Renderiza una composición de ejercicios dentro de una repetición (§4).
 */
export function renderComposition(segments: CompositionSegment[]): string {
	return segments.map((s) => `${s.volumeRaw} ${s.exercise}`).join("/");
}

/**
 * Calcula los totales de la sesión respetando las reglas de aritmética (§13, §10).
 */
export function calculateTotals(session: NotationSession): SessionTotals {
	let distanceMeters = 0;
	let timeSeconds = 0;
	let drylandSeconds = 0;
	let restSeconds = 0;

	function processItems(items: NotationItem[], mult: number) {
		for (let i = 0; i < items.length; i++) {
			const item = items[i];
			if (!item) continue;
			const isLast = i === items.length - 1;

			if (item.type === "container") {
				const itemMult = item.multiplier;
				if (item.rest && item.rest.mode === "d") {
					restSeconds += item.rest.seconds * (itemMult - 1) * mult;
				}
				processItems(item.items, itemMult * mult);
			} else if (item.type === "exercise") {
				const reps = item.multiplier;
				const totalReps = reps * mult;

				const isDryland =
					item.exercise?.includes("Seco") ||
					item.composition?.some((s) => s.exercise.includes("Seco"));

				if (isDryland) {
					if (item.volume.unit === "time") {
						drylandSeconds += item.volume.value * totalReps;
					}
				} else {
					if (item.volume.unit === "meters") {
						distanceMeters += item.volume.value * totalReps;
					} else if (item.volume.unit === "time") {
						timeSeconds += item.volume.value * totalReps;
					}
				}

				if (item.breakdown && item.breakdown.length > 0) {
					// §6 + §7: el desglose puede heredar el descanso de la línea padre
					// si un tramo del desglose no declara rest propio, se usa el del padre.
					item.breakdown.forEach((brk) => {
						const effectiveRest = brk.rest || item.rest; // Herencia del padre
						if (effectiveRest && effectiveRest.mode === "d") {
							let numReps = brk.to - brk.from + 1;
							if (brk.to === reps) {
								numReps -= 1; // La última repetición del intervalo entero no lleva
							}
							restSeconds += effectiveRest.seconds * numReps * mult;
						}
					});
				} else {
					if (item.rest && item.rest.mode === "d") {
						if (reps > 1) {
							restSeconds += item.rest.seconds * (reps - 1) * mult;
						} else if (reps === 1 && !isLast) {
							restSeconds += item.rest.seconds * mult;
						}
					}
				}
			}
		}
	}

	if (session.blocks) {
		session.blocks.forEach((block) => {
			processItems(block.items, 1);
		});
	}

	return { distanceMeters, timeSeconds, drylandSeconds, restSeconds };
}
