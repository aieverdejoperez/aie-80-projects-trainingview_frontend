// Snapshot de carga de entrenamiento del atleta (SIKU_SPEC.md §9 / LEARNING_SPEC —
// ingesta propia). Es el dato que le FALTABA a SIKU para razonar de verdad: hasta
// ahora S2/S1 solo veían perfil + calendario (plan), nunca carga/fatiga REAL.
//
// Origen (regla dura: SIKU no le pide NADA a Pedro): el CLIENTE empuja el contexto
// que ya tiene (el dashboard de apps/web ya calcula Carga Crónica/Fatiga Aguda/Readiness) a POST
// /api/siku/ingest/load; SIKU lo guarda en su Postgres propio (athlete_load) y lo
// lee en /daily y en el tool athlete.get_load. Cuando el backend real compute estas
// métricas, el cliente empuja números reales en vez de mockeados — SIKU no cambia.
//
// TODO nullable a propósito: la carga parcial es la norma (un atleta sin sesiones
// recientes no tiene Readiness); el prompt exige honestidad ("sin datos de carga recientes")
// en vez de inventar — cero PII (§12.1): solo métricas agregadas, jamás GPS/FC crudos.

import { z } from "zod";

/** Resumen de la última sesión COMPLETADA (para razonar "ayer entrenaste fuerte"). */
export const AthleteLastSessionSchema = z
	.object({
		/** YYYY-MM-DD de la sesión. */
		date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
		/** Deporte (code estable, p.ej. "swimming"). */
		sport: z.string().min(1),
		/** Carga tridimensional de la sesión, si se calculó. */
		neuromuscular: z.number().min(0).nullable(),
		cardiovascular: z.number().min(0).nullable(),
		metabolic: z.number().min(0).nullable(),
		duration_min: z.number().min(0).nullable(),
	})
	.strict();
export type AthleteLastSession = z.infer<typeof AthleteLastSessionSchema>;

/** Estado de carga del atleta "a día de hoy". */
export const AthleteLoadSchema = z
	.object({
		neuromuscular: z.number().min(0).nullable(),
		cardiovascular: z.number().min(0).nullable(),
		metabolic: z.number().min(0).nullable(),
		/** Sesiones completadas en los últimos 7 días. */
		sessions_7d: z.number().int().min(0).nullable(),
		/** La sesión completada más reciente. */
		last_session: AthleteLastSessionSchema.nullable(),
	})
	.strict();
export type AthleteLoad = z.infer<typeof AthleteLoadSchema>;

/**
 * Body de POST /api/siku/ingest/load: el cliente empuja el snapshot de carga actual.
 * El servidor estampa el día (todayUtc) — la carga es "a fecha de hoy", sin líos de
 * timezone cliente/servidor. Al menos un campo debe traer señal real (no todo null):
 * empujar un snapshot vacío no aporta y ensuciaría la firma de contexto de S2.
 */
export const AthleteLoadIngestSchema = AthleteLoadSchema.refine(
	(load: any) =>
		load.neuromuscular !== null ||
		load.cardiovascular !== null ||
		load.metabolic !== null ||
		load.sessions_7d !== null ||
		load.last_session !== null,
	{ message: "El snapshot de carga no puede venir completamente vacío" },
);
export type AthleteLoadIngest = z.infer<typeof AthleteLoadIngestSchema>;
