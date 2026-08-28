// SikuContext + surface enum. See SIKU_SPEC.md §9.1/§10.2.
//
// `packages/siku` cannot import from `apps/web` (it must stay consumable by the
// monitoring platform / MCP server without pulling in Next.js — SIKU_SPEC.md §2.4),
// so sport-relevant enums are re-declared here rather than imported. Source of truth
// for SportSlug: `apps/web/lib/data/calendar-types.ts` (`ActivityType`) — re-verify
// this list against that file if it ever drifts; there is no shared package for it yet.

import { z } from "zod";
import { SessionBlockSchema } from "./session.schema";

// [S2] 'daily_recommender' es superficie de pleno derecho (SIKU_SPEC.md §1) pero NO
// entra por POST /stream (su endpoint es GET /api/siku/daily y no recibe SikuContext
// del cliente) — el route de /stream restringe con su propio enum de 3 superficies.
// Ahora soporta perfiles de chat dinámicos desde la BD.
export const SikuSurfaceSchema = z.string().min(1).max(100);
export type SikuSurface = z.infer<typeof SikuSurfaceSchema>;

export const SportSlugSchema = z.enum([
	"running",
	"trail",
	"cycling",
	"cycling-road",
	"swimming",
	"strength",
	"physio",
	"nutrition",
	"psychology",
	"recovery",
	"brick",
	"mobility",
	"rest",
]);
export type SportSlug = z.infer<typeof SportSlugSchema>;

// `currentRoute` y `userId` se interpolan tal cual en el system prompt
// (prompt/builder.ts) — sin acotarlos, un cliente malicioso podría inyectar
// instrucciones arbitrarias vía estos campos. `currentRoute` viene de `usePathname()`
// en apps/web (puede ser '' si aún no hay pathname): solo un path relativo con chars
// de ruta Next.js. `userId` es el nameidentifier del JWT (o 'unknown' en cliente).
const CURRENT_ROUTE_REGEX = /^(\/[a-zA-Z0-9\-_/[\]().%]*)?$/;

export const SikuContextSchema = z.object({
	surface: SikuSurfaceSchema,
	userId: z.string().max(100),
	sport: SportSlugSchema,
	currentRoute: z.string().max(200).regex(CURRENT_ROUTE_REGEX, {
		message:
			"currentRoute debe ser un path relativo de la app (p.ej. /es/planning/sessions)",
	}),
	// Hydrated from the relevant Zustand store on the active surface (S1/S3):
	activePlanningId: z.string().optional(),
	activeSessionBlocks: z.array(SessionBlockSchema).optional(),
	activeSessionId: z.string().optional(),
	activeSessionTitle: z.string().optional(),
	activeSessionDate: z.string().optional(),
	activeSessionTime: z.string().optional(),
	activeSessionStatus: z.string().optional(),
	currentLoadMetrics: z
		.object({
			chronicLoad: z.number(),
			acuteLoad: z.number(),
			readiness: z.number(),
		})
		.optional(),
	activeMicroId: z.string().optional(),
	seasonDateRange: z.object({ start: z.string(), end: z.string() }).optional(),
	/**
	 * Zonas topológicas del atleta para que la IA entienda el perfil fisiológico
	 * y sea capaz de inferir ritmos (paces) a partir de intenciones de zonas, o viceversa.
	 */
	topologicalBands: z
		.array(
			z.object({
				label: z.string(),
				unit: z.enum(["w", "bpm", "pace", "speed"]),
				value_min: z.number().nullable(),
				value_max: z.number().nullable(),
			}),
		)
		.optional(),
});
export type SikuContext = z.infer<typeof SikuContextSchema>;
