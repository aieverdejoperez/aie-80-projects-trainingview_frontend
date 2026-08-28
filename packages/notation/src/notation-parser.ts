// @ts-nocheck
/**
 * notation-parser.ts — Parseador de texto a JSON de la notación v3.2
 * §1 El modelo: seis niveles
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
	SessionAttributes,
	SessionLoad,
	SessionRole,
	SessionType,
	Volume,
} from "./notation-types";

export class NotationParseError extends Error {
	constructor(
		message: string,
		public lineNumber: number,
		public lineContent: string,
	) {
		super(
			`Error en línea ${lineNumber}: ${message}\nContenido: ${lineContent}`,
		);
		this.name = "NotationParseError";
	}
}

/**
 * Parsea un valor de tiempo crudo (ej: "45\"", "1'", "1'30\"") y lo convierte a segundos.
 */
export function parseTimeValue(raw: string): number {
	let seconds = 0;
	const matchMin = raw.match(/(\d+)'/);
	if (matchMin) {
		seconds += Number.parseInt(matchMin[1], 10) * 60;
	}
	const matchSec = raw.match(/(\d+)"/);
	if (matchSec) {
		seconds += Number.parseInt(matchSec[1], 10);
	}
	return seconds;
}

/**
 * Parsea el volumen de una repetición (§3.2).
 */
export function parseVolume(raw: string): Volume {
	if (raw.endsWith("m")) {
		const val = Number.parseInt(raw.slice(0, -1), 10);
		return { raw, value: val, unit: "meters" };
	}
	return { raw, value: parseTimeValue(raw), unit: "time" };
}

/**
 * Parsea el descanso o ciclo (§3.5).
 */
export function parseRest(raw: string): Rest {
	const mode = raw.startsWith("c.") ? "c" : "d";
	const timeRaw = raw.substring(3); // quita "d./" o "c./"
	return {
		mode,
		raw: timeRaw,
		seconds: parseTimeValue(timeRaw),
	};
}

/**
 * Parsea los materiales y su carga (§3.6).
 */
export function parseMaterials(raw: string): Material[] {
	const parts = raw
		.split(" - ")
		.map((p) => p.trim())
		.filter(Boolean);
	return parts.map((p) => {
		const match = p.match(/^(.+?)(?:\s*\((.+?)\))?$/);
		if (!match) return { name: p };
		const res: Material = { name: match[1].trim() };
		if (match[2]) res.load = match[2].trim();
		return res;
	});
}

/**
 * Parsea una composición (§4).
 */
export function parseComposition(raw: string): CompositionSegment[] {
	let cleanRaw = raw.trim();
	if (cleanRaw.startsWith("(") && cleanRaw.endsWith(")")) {
		cleanRaw = cleanRaw.slice(1, -1);
	}
	const parts = cleanRaw.split("/").map((p) => p.trim());
	return parts.map((part) => {
		const match = part.match(/^(\d+(?:m|'|"))\s+(.+)$/);
		if (!match) {
			throw new Error(`Composición inválida: ${part}`);
		}
		const volRaw = match[1];
		const exercise = match[2].trim();
		const vol = parseVolume(volRaw);
		return {
			volumeRaw: vol.raw,
			volumeValue: vol.value,
			volumeUnit: vol.unit,
			exercise,
		};
	});
}

/**
 * Parsea un rango de desglose (§6).
 */
export function parseBreakdownRange(raw: string): { from: number; to: number } {
	const parts = raw
		.split("-")
		.map((p) => Number.parseInt(p.replace("º", ""), 10));
	if (parts.length === 1) {
		return { from: parts[0], to: parts[0] };
	}
	return { from: parts[0], to: parts[1] };
}

/**
 * Comprueba si un string parece intensidad.
 */
function isIntensity(val: string): boolean {
	if (/^Z\d[a-b]?$/.test(val)) return true; // Z1, Z2, Z3a
	if (/^\d+-?\d*%$/.test(val)) return true; // 80%, 80-85%
	if (["Suave", "Máx"].includes(val)) return true;
	return false;
}

/**
 * Comprueba si un string parece descanso.
 */
function isRest(val: string): boolean {
	return val.startsWith("d./") || val.startsWith("c./");
}

/**
 * Comprueba si un string es una composición.
 */
function isComposition(val: string): boolean {
	let clean = val;
	if (clean.startsWith("(") && clean.endsWith(")")) {
		clean = clean.slice(1, -1);
	}
	return clean.includes("/") && !isRest(clean);
}

/**
 * Comprueba si un string tiene pinta de ser material
 * Si no es intensidad, ni descanso, ni composición (y estamos en el fallback de campos).
 */
function isMaterialOrPaceOrStroke(val: string): boolean {
	if (val.includes("br/")) return true;
	if (val.includes(":") && val.includes("/")) return true; // pace
	return true; // resto es material
}

/**
 * Parsea los campos genéricos de una línea separada por barras.
 */
function parseFields(
	fields: string[],
	lineIndex: number,
	lineContent: string,
): Partial<ExerciseLine> {
	const result: Partial<ExerciseLine> = {};
	for (const field of fields) {
		const f = field.trim();
		if (!f) continue;

		if (isIntensity(f)) {
			result.intensity = f;
		} else if (isRest(f)) {
			result.rest = parseRest(f);
		} else if (isComposition(f)) {
			try {
				result.composition = parseComposition(f);
			} catch (e: any) {
				throw new NotationParseError(e.message, lineIndex, lineContent);
			}
		} else if (f.includes("br/")) {
			result.strokeCount = f;
		} else if (f.includes(":") && f.includes("/")) {
			result.pace = f;
		} else if (
			/^(\d+)?m?\s*(Crol|Esp\.|Brz\.|Marip\.|Estilos|Pies|Brazos|Tec|Seco)/.test(
				f,
			) ||
			["Puños Cerrados", "Punto Muerto", "Doble Entrada", "Pull"].includes(f) ||
			!result.exercise
		) {
			if (!isMaterialOrPaceOrStroke(f)) continue;
			// check if it's actually material by elimination, but exercise usually comes before materials if not specified
			if (!result.exercise && !result.composition) {
				result.exercise = f;
			} else {
				result.materials = parseMaterials(f);
			}
		} else {
			if (result.materials) {
				result.materials.push(...parseMaterials(f));
			} else {
				result.materials = parseMaterials(f);
			}
		}
	}
	return result;
}

/**
 * Parsea el string principal de la sesión en su modelo JSON.
 */
export function parseSession(text: string): NotationSession {
	const lines = text.split(/\r?\n/);
	const session: NotationSession = { blocks: [] };

	let currentBlock: NotationBlock | null = null;

	// Track hierarchy via indentation
	// 0: top level items
	// 4: container children
	// 8: interval children
	// 12: breakdown children
	const stack: { indent: number; item: NotationItem | BreakdownLine | null }[] =
		[];

	for (let i = 0; i < lines.length; i++) {
		const rawLine = lines[i];
		if (!rawLine.trim()) {
			currentBlock = null; // Blank line ends a block
			stack.length = 0; // Clear stack
			continue;
		}

		// Comprobar atributos de sesión en la primera línea que no esté vacía ni empiece por "-" ni tenga sangría
		if (i === 0 || (session.blocks.length === 0 && !currentBlock)) {
			if (!rawLine.trimStart().startsWith("-")) {
				const parts = rawLine.split(" · ").map((p) => p.trim());
				const attrs: SessionAttributes = {};
				for (const p of parts) {
					if (["Selectiva", "Compleja", "Suplementaria"].includes(p))
						attrs.type = p as SessionType;
					if (["Principal", "Complementaria"].includes(p))
						attrs.role = p as SessionRole;
					if (["Desarrollo", "Mantenimiento", "Recuperación"].includes(p))
						attrs.load = p as SessionLoad;
				}
				if (Object.keys(attrs).length > 0) {
					session.attributes = attrs;
					continue;
				}
			}
		}

		// Determine block
		if (!currentBlock) {
			currentBlock = { items: [] };
			session.blocks.push(currentBlock);
			stack.push({ indent: -1, item: null }); // Root of block
		}

		const indent = rawLine.length - rawLine.trimStart().length;
		if (indent % 4 !== 0) {
			throw new NotationParseError(
				"La sangría debe ser múltiplo de 4.",
				i + 1,
				rawLine,
			);
		}

		const content = rawLine.trimStart();
		if (!content.startsWith("- ")) {
			throw new NotationParseError(
				'Toda línea debe empezar por "- ".',
				i + 1,
				rawLine,
			);
		}
		const innerContent = content.substring(2).trim();

		// Check if breakdown line
		const matchBreakdown = innerContent.match(/^(\d+º(?:-\d+º)?)\s+(.*)$/);
		if (matchBreakdown) {
			// Es una línea de desglose
			const range = matchBreakdown[1];
			const restOfLine = matchBreakdown[2];

			const parts = restOfLine
				.split("|")
				.map((p) => p.trim())
				.filter(Boolean);
			const parsedRange = parseBreakdownRange(range);

			const breakdown: BreakdownLine = {
				range,
				from: parsedRange.from,
				to: parsedRange.to,
			};

			Object.assign(breakdown, parseFields(parts, i + 1, rawLine));

			// Find parent exercise
			let parentEx: ExerciseLine | undefined;
			for (let j = stack.length - 1; j >= 0; j--) {
				if (
					stack[j].indent < indent &&
					stack[j].item &&
					(stack[j].item as any).type === "exercise"
				) {
					parentEx = stack[j].item as ExerciseLine;
					break;
				}
			}

			if (!parentEx) {
				throw new NotationParseError(
					"Línea de desglose sin ejercicio padre válido.",
					i + 1,
					rawLine,
				);
			}
			if (!parentEx.breakdown) parentEx.breakdown = [];
			parentEx.breakdown.push(breakdown);

			// Ajustar stack
			while (stack.length > 0 && stack[stack.length - 1].indent >= indent) {
				stack.pop();
			}
			stack.push({ indent, item: breakdown as any });

			continue;
		}

		// Si termina en ":" es un Contenedor
		if (innerContent.endsWith(":")) {
			const parts = innerContent
				.slice(0, -1)
				.split("|")
				.map((p) => p.trim());
			const nxPart = parts[0]; // ej: "3x"
			let multiplier = 1;
			if (nxPart.endsWith("x")) {
				multiplier = Number.parseInt(nxPart.slice(0, -1), 10);
			} else {
				throw new NotationParseError(
					"Contenedor debe empezar con Nx.",
					i + 1,
					rawLine,
				);
			}

			const container: Container = { type: "container", multiplier, items: [] };
			if (parts[1]) {
				if (isRest(parts[1])) {
					container.rest = parseRest(parts[1]);
				}
			}

			// Insert in parent
			let inserted = false;
			while (stack.length > 0) {
				const top = stack[stack.length - 1];
				if (top.indent < indent) {
					if (top.item && (top.item as Container).type === "container") {
						(top.item as Container).items.push(container);
					} else if (top.indent === -1) {
						currentBlock.items.push(container);
					} else {
						throw new NotationParseError(
							"Padre inválido para contenedor.",
							i + 1,
							rawLine,
						);
					}
					inserted = true;
					break;
				}
				stack.pop();
			}

			stack.push({ indent, item: container });
			continue;
		}

		// Sino, es Ejercicio
		// Forma compacta: 2x(3x200m/3')/10'
		const compactMatch = innerContent.match(/^(\d+)x\((.+?)\)\/(.+)$/);
		if (compactMatch) {
			const outMult = Number.parseInt(compactMatch[1], 10);
			const innerStr = compactMatch[2];
			const outRestStr = compactMatch[3];

			const outRest = parseRest(
				outRestStr.startsWith("d./") || outRestStr.startsWith("c./")
					? outRestStr
					: `d./${outRestStr}`,
			);

			const innerMatch = innerStr.match(/^(\d+)x(.+?)\/(.+)$/);
			if (!innerMatch)
				throw new NotationParseError(
					"Forma compacta inválida.",
					i + 1,
					rawLine,
				);

			const inMult = Number.parseInt(innerMatch[1], 10);
			const volStr = innerMatch[2];
			const inRestStr = innerMatch[3];

			const vol = parseVolume(volStr);
			const inRest = parseRest(
				inRestStr.startsWith("d./") || inRestStr.startsWith("c./")
					? inRestStr
					: `d./${inRestStr}`,
			);

			const line: ExerciseLine = {
				type: "exercise",
				multiplier: inMult,
				volume: vol,
				rest: inRest,
			};

			const container: Container = {
				type: "container",
				multiplier: outMult,
				rest: outRest,
				items: [line],
			};

			currentBlock.items.push(container);
			stack.push({ indent, item: container });
			continue;
		}

		// Línea normal de ejercicio
		// Quita la barra final si existe
		let lineToParse = innerContent;
		if (lineToParse.endsWith("|")) lineToParse = lineToParse.slice(0, -1);

		const parts = lineToParse.split("|").map((p) => p.trim());
		const volPart = parts.shift() || "";

		let multiplier = 1;
		let volumeRaw = volPart;
		let exerciseFused: string | undefined;
		let intensityFused: string | undefined;

		const nxMatch = volPart.match(/^(\d+)x(.*)$/);
		if (nxMatch) {
			multiplier = Number.parseInt(nxMatch[1], 10);
			volumeRaw = nxMatch[2].trim();
		}

		// Check fusion: 50m Suave
		const fusionMatch = volumeRaw.match(/^(.+?m|.+?'|.+?")\s+(Suave|Máx)$/);
		if (fusionMatch) {
			volumeRaw = fusionMatch[1];
			intensityFused = fusionMatch[2];
		} else {
			const spaceMatch = volumeRaw.match(/^(.+?m|.+?'|.+?")\s+(.+)$/);
			if (spaceMatch) {
				volumeRaw = spaceMatch[1];
				exerciseFused = spaceMatch[2];
			}
		}

		const volume = parseVolume(volumeRaw);

		const exLine: ExerciseLine = { type: "exercise", multiplier, volume };
		if (intensityFused) exLine.intensity = intensityFused;
		if (exerciseFused) exLine.exercise = exerciseFused;

		const parsed = parseFields(parts, i + 1, rawLine);
		Object.assign(exLine, parsed);

		// Insert in parent
		while (stack.length > 0) {
			const top = stack[stack.length - 1];
			if (top.indent < indent) {
				if (top.item && (top.item as Container).type === "container") {
					(top.item as Container).items.push(exLine);
				} else if (top.indent === -1) {
					currentBlock.items.push(exLine);
				} else {
					throw new NotationParseError(
						"Padre inválido para ejercicio.",
						i + 1,
						rawLine,
					);
				}
				break;
			}
			stack.pop();
		}

		stack.push({ indent, item: exLine });
	}

	// Quitar bloques vacíos
	session.blocks = session.blocks.filter((b) => b.items.length > 0);

	return session;
}
