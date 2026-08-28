import fs from "node:fs";
import path from "node:path";

export interface SikuContext {
	userId?: string;
	sport?: string;
	currentRoute?: string;
	activePlanningId?: string;
	surface?: string;
	activeSessionTitle?: string;
	activeSessionDate?: string;
	activeSessionTime?: string;
	activeSessionStatus?: string;
	currentLoadMetrics?: {
		readiness?: number;
		acuteLoad?: number;
		chronicLoad?: number;
		sessions_7d?: number;
	};
	topologicalBands?: Array<{
		label: string;
		unit: "w" | "bpm" | "pace" | "speed";
		value_min: number | null;
		value_max: number | null;
	}>;
}

/**
 * Carga un archivo de la Base de Conocimiento (Knowledge Base).
 */
function loadKbFile(filename: string): string {
	try {
		const filePath = path.join(process.cwd(), "src", "prompt", "kb", filename);
		return fs.readFileSync(filePath, "utf-8");
	} catch (error) {
		console.warn(
			`[SystemPromptBuilder] No se pudo cargar el archivo KB: ${filename}`,
		);
		return "";
	}
}

/**
 * Ensambla el System Prompt completo uniendo los archivos estáticos de la base de conocimiento
 * con el contexto dinámico del atleta en tiempo real.
 */
export function buildSystemPrompt(context: SikuContext): string {
	const parts: string[] = [];

	// 1. Identidad y Tono (Core)
	const identity = loadKbFile("siku-identity.md");
	if (identity) parts.push(identity);

	// 2. Seguridad Clínica (Guardarraíl Crítico)
	const safety = loadKbFile("safety.md");
	if (safety) parts.push(safety);

	// 3. Reglas de Notación (Estructuración de Sesiones)
	const notation = loadKbFile("notation-v5.md");
	if (notation) parts.push(notation);

	// 3.5 Reglas Fisiológicas Élite
	const planningRules = loadKbFile("planning-rules.md");
	if (planningRules) parts.push(planningRules);

	// 4. Contexto del Atleta y Sesión (Dinámico)
	let contextPrompt = "\n# Contexto en Tiempo Real\n";
	contextPrompt += `- ID: ${context.userId || "Desconocido"}\n`;
	contextPrompt += `- Deporte principal: ${context.sport || "Desconocido"}\n`;

	if (context.activeSessionTitle || context.activeSessionDate) {
		contextPrompt += "\n**Sesión Actual (en edición):**\n";
		if (context.activeSessionTitle)
			contextPrompt += `- Título: ${context.activeSessionTitle}\n`;
		if (context.activeSessionDate)
			contextPrompt += `- Fecha: ${context.activeSessionDate}\n`;
		if (context.activeSessionTime)
			contextPrompt += `- Hora: ${context.activeSessionTime}\n`;
		if (context.activeSessionStatus)
			contextPrompt += `- Estado: ${context.activeSessionStatus}\n`;
		contextPrompt += "\n";
	}

	if (context.currentLoadMetrics) {
		contextPrompt += `- Carga Crónica: ${context.currentLoadMetrics.chronicLoad || "N/A"}\n`;
		contextPrompt += `- Fatiga Aguda: ${context.currentLoadMetrics.acuteLoad || "N/A"}\n`;
		contextPrompt += `- Readiness (Disposición): ${context.currentLoadMetrics.readiness ?? "N/A"} `;

		// Interpretación rápida del Readiness
		const readiness = context.currentLoadMetrics.readiness;
		if (readiness !== undefined) {
			if (readiness < -35)
				contextPrompt += "(CRÍTICO: RIESGO DE SOBREENTRENAMIENTO EXTREMO)\n";
			else if (readiness < -20) contextPrompt += "(Fatiga alta)\n";
			else if (readiness < -10) contextPrompt += "(Fatiga moderada)\n";
			else if (readiness < 5) contextPrompt += "(Fresco / Neutro)\n";
			else contextPrompt += "(Muy fresco / Pérdida de forma)\n";
		}

		contextPrompt += `- Sesiones en los últimos 7 días: ${context.currentLoadMetrics.sessions_7d || "N/A"}\n`;
	} else {
		contextPrompt += "- Estado de Carga: No hay datos recientes disponibles.\n";
	}

	if (context.topologicalBands && context.topologicalBands.length > 0) {
		contextPrompt += "\n# Perfil Fisiológico del Atleta (Zonas)\n";
		contextPrompt +=
			"Usa estas zonas para prescribir intensidades precisas. Las bandas definen los umbrales fisiológicos actuales del atleta.\n";
		context.topologicalBands.forEach((band) => {
			const min = band.value_min !== null ? band.value_min : "-";
			const max = band.value_max !== null ? band.value_max : "-";
			contextPrompt += `- Zona ${band.label}: ${min} a ${max} ${band.unit}\n`;
		});
	}

	// 5. Semilla de Variabilidad (Opción 3)
	// Forzamos al LLM a rotar estructuras para que las sesiones no parezcan siempre "4x1000m"
	const structures = [
		"Piramidal (ej. 1-2-3-2-1)",
		"Bloques decrecientes (más volumen al principio, más intensidad al final)",
		"Intervalos cortos muy densos (micro-intervalos tipo 40s/20s)",
		"Fartlek desestructurado (cambios de ritmo por sensaciones)",
		"Lineal clásica (series idénticas, ej. 5x3 min)",
	];
	const randomStructure =
		structures[Math.floor(Math.random() * structures.length)];

	contextPrompt += "\n# Directiva de Variabilidad Estructural\n";
	contextPrompt += `Para evitar la monotonía, hoy DEBES priorizar la siguiente estructura para la Parte Principal (si aplica y no contradice el Readiness): **${randomStructure}**.\n`;

	// TODO (Opción 2): Aquí iría el fetch a la BD Vectorial (pgvector)
	// const scientificDocs = await retrieveScientificRAG(context.sport, userPrompt);
	// contextPrompt += `\n# Literatura Científica Relevante (RAG)\n${scientificDocs}`;

	parts.push(contextPrompt);

	return parts.join("\n\n---\n\n");
}
