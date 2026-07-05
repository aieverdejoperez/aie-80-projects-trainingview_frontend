// Zod schemas de los INPUTS de los server tools de S1 (session.generate / session.refine /
// session.validate). Los JSON Schema de tools/registry.ts solo GUÍAN la forma del output
// del modelo; la validación estricta real ocurre server-side con estos schemas antes de
// ejecutar cada handler (ver runServerTool en streaming/agentic-loop.ts). Deben reflejar
// 1:1 los tipos de input declarados en tools/session.ts.

import { z } from 'zod';
import { SessionBlockSchema } from './session.schema';
import { SportSlugSchema } from './siku-context.schema';

export const PoolLengthSchema = z.union([z.literal(25), z.literal(50), z.literal(100)]);

export const SessionGenerateInputSchema = z.object({
  blocks: z.array(SessionBlockSchema),
  sport: SportSlugSchema,
  pool_length_m: PoolLengthSchema.optional(),
});
export type SessionGenerateInputParsed = z.infer<typeof SessionGenerateInputSchema>;

export const SessionRefineInputSchema = z.object({
  previous_blocks: z.array(SessionBlockSchema),
  blocks: z.array(SessionBlockSchema),
  sport: SportSlugSchema,
  pool_length_m: PoolLengthSchema.optional(),
});
export type SessionRefineInputParsed = z.infer<typeof SessionRefineInputSchema>;

export const SessionValidateInputSchema = z.object({
  blocks: z.array(SessionBlockSchema),
  sport: SportSlugSchema,
  pool_length_m: PoolLengthSchema.optional(),
});
export type SessionValidateInputParsed = z.infer<typeof SessionValidateInputSchema>;

// ─── platform.info (tool independiente de info de plataforma) ────────────────
//
// Áreas de la plataforma con sección propia en el KB `prompt/kb/platform-guide.md`
// (formato contractual `## <slug> — <Título>`). Cambiar un slug aquí exige cambiar
// el heading del KB en el mismo commit (lo guarda el test platform-info.test.ts).

export const PlatformTopicSchema = z.enum([
  'inicio',
  'calendario',
  'temporadas',
  'sesiones',
  'zonas',
  'ajustes',
  'onboarding',
]);
export type PlatformTopic = z.infer<typeof PlatformTopicSchema>;

export const PlatformInfoInputSchema = z.object({
  topic: PlatformTopicSchema,
  /** Pregunta original del usuario, acotada — solo trazabilidad, el handler es determinista por topic. */
  question: z.string().max(300).optional(),
});
export type PlatformInfoInputParsed = z.infer<typeof PlatformInfoInputSchema>;

// ─── Tools de lectura de datos reales (SIKU_LEARNING_SPEC.md §9) ─────────────
//
// Mismo patrón F1: los JSON Schema del registry solo GUÍAN al modelo; estos schemas
// son la validación estricta real antes de proxiar al AppApi (tools/athlete-data.ts).

/** athlete.get_profile no toma parámetros (siempre el usuario autenticado del Bearer). */
export const AthleteGetProfileInputSchema = z.object({});
export type AthleteGetProfileInputParsed = z.infer<typeof AthleteGetProfileInputSchema>;

/** athlete.get_load tampoco toma parámetros (carga del usuario autenticado). */
export const AthleteGetLoadInputSchema = z.object({});
export type AthleteGetLoadInputParsed = z.infer<typeof AthleteGetLoadInputSchema>;

export const AthleteGetZonesInputSchema = z.object({
  /** GUID del perfil deportivo — el modelo lo obtiene de athlete.get_profile. */
  sport_profile_id: z.string().uuid(),
});
export type AthleteGetZonesInputParsed = z.infer<typeof AthleteGetZonesInputSchema>;

export const CalendarGetUpcomingInputSchema = z.object({
  /** Ventana hacia delante en días (default 7 en el handler). */
  days: z.number().int().min(1).max(31).optional(),
});
export type CalendarGetUpcomingInputParsed = z.infer<typeof CalendarGetUpcomingInputSchema>;
