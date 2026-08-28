import { tool } from "ai";
import { z } from "zod";

const v6RestMode = z
	.enum(["d", "c"])
	.describe("d = pasivo (descanso), c = activo (ciclo)");

const v6ExerciseNodeSchema: z.ZodType<any> = z.lazy(() =>
	z.object({
		id: z.string(),
		level: z.union([
			z.literal(1),
			z.literal(2),
			z.literal(3),
			z.literal(4),
			z.literal(5),
		]),
		kind: z.enum(["exercise", "info"]),
		multiplier: z.string().optional().describe('Ej: "8x", "3x"'),
		volume: z.string().optional().describe('Ej: "100m", "30\'\'", "45\'"'),
		style: z.string().optional().describe('Ej: "Crol", "Carrera", "Bici"'),
		exerciseType: z.enum(["Tec", "Suave", "Prog", "Sprint"]).optional(),
		zone: z.string().optional().describe('Ej: "Z1", "Z2-Z4"'),
		material: z.array(z.string()).optional(),
		rest: z
			.object({ mode: v6RestMode, value: z.string() })
			.optional()
			.describe('Ej: { mode: "d", value: "30\'\'" }'),
		pace: z.string().optional().describe('Ej: "1:35/100" o "320W"'),
		prefix: z
			.enum([
				"Variación",
				"Patrón",
				"Patrón progresivo",
				"Nota",
				"Bucle continuo",
			])
			.optional(),
		text: z.string().optional().describe("Texto informativo de la línea"),
		notation: z.string().optional().describe("Línea original en notación v3.2"),
		composition: z
			.array(
				z.object({
					volumeRaw: z.string(),
					exercise: z.string(),
				}),
			)
			.optional()
			.describe("Tramos en ejercicios compuestos (ej. 50m Crol / 50m Esp)"),
		children: z.array(v6ExerciseNodeSchema).optional(),
	}),
);

export const sessionTools = {
	apply_session_blocks: tool({
		description:
			"Genera o modifica una sesión de entrenamiento aplicando una lista estructurada de bloques utilizando el árbol jerárquico V6. Úsala siempre que el usuario te pida crear una sesión profesional, detallando series, repeticiones y recuperaciones.",
		parameters: z.object({
			blocks: z
				.array(
					z.object({
						id: z.string(),
						kind: z.enum([
							"warmup",
							"mainset",
							"block",
							"cooldown",
							"rest",
							"notes",
						]),
						label: z
							.string()
							.describe('Cabecera principal. Ej: "800m | Z1a | Rodaje"'),
						nodes: z
							.array(v6ExerciseNodeSchema)
							.describe(
								"Árbol V6 de ejercicios. Úsalo para crear repeticiones y sub-series detalladas.",
							),
						duration_min: z
							.number()
							.optional()
							.describe("Duración total estimada del bloque en minutos"),
						distance_m: z
							.number()
							.optional()
							.describe("Distancia total estimada del bloque en metros"),
						intensity: z.enum(["Z1", "Z2", "Z3", "Z4", "Z5"]).optional(),
					}),
				)
				.describe(
					"Array de bloques de entrenamiento ordenados cronológicamente.",
				),
		}),
		execute: async ({ blocks }) => {
			// En un entorno real, aquí se guardarían los bloques en la base de datos
			// o se emitiría un evento al frontend para actualizar la UI del editor de sesiones.
			return {
				success: true,
				message:
					"Los bloques se han generado y aplicado correctamente en el editor.",
				blocksCount: blocks.length,
				totalDuration: blocks.reduce(
					(acc, curr) => acc + (curr.duration_min || 0),
					0,
				),
			};
		},
	}),

	escalate_medical_concern: tool({
		description:
			"Usa esta herramienta INMEDIATAMENTE si detectas banderas rojas médicas (dolor torácico, riesgo cardiovascular, lesión aguda, sobreentrenamiento severo o trastornos de conducta alimentaria). Esto cortará la generación de la sesión.",
		parameters: z.object({
			reason: z
				.string()
				.describe(
					"Razón clínica por la cual se aborta el entrenamiento y se deriva a un profesional.",
				),
			severity: z
				.enum(["high", "critical"])
				.describe("Nivel de gravedad detectado."),
		}),
		execute: async ({ reason, severity }) => {
			console.warn(
				`[SIKU SAFETY] Medical escalation triggered: ${severity} - ${reason}`,
			);
			return {
				success: false,
				isMedicalEscalation: true,
				fallbackMessage:
					"⚠️ Por seguridad, no puedo recomendarte entrenamiento en estas condiciones. Consulta con un profesional médico o entrenador certificado lo antes posible.",
			};
		},
	}),
};
