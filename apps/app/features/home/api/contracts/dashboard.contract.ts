// API contract — GET /api/v1/home/dashboard (R007 — Home/Dashboard post-login).
//
// FRONTEND-FIRST: el backend no expone esta ruta; el contrato strict + el mock SON la
// spec ejecutable. Modela los widgets de la home: 4 stat cards + próxima sesión + tarjeta
// de coach + actividad reciente (7d) + destacado de grupo + retos activos. Shape preliminar — validar con
// el diseño de Laurent cuando exporte el frame R007. Hoy la página usa datos placeholder;
// este contrato es a lo que se cableará (ver app/(app)/home/page.tsx).

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

const DeltaToneSchema = z.enum(['up', 'down', 'neutral']);

export const HomeStatSchema = z
  .object({
    key: z.string().min(1),
    label: z.string().min(1),
    /** Valor ya formateado para mostrar (p.ej. "42.8 km", "5h 32'", "92%"). */
    value: z.string().min(1),
    /** Texto de variación opcional (p.ej. "↑ +12% vs. la anterior"). */
    delta: z.string().nullable(),
    deltaTone: DeltaToneSchema,
  })
  .strict();
export type HomeStat = z.infer<typeof HomeStatSchema>;

export const HomeNextSessionSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    /** Cuándo: "Hoy · 18:30". */
    scheduleLabel: z.string().min(1),
    /** Duración/estructura: "45 min · Recuperación 2 min". */
    durationLabel: z.string(),
    detail: z.string(),
    assignedBy: z.string().nullable(),
    status: z.enum(['pending', 'completed', 'skipped', 'in_progress']),
  })
  .strict();
export type HomeNextSession = z.infer<typeof HomeNextSessionSchema>;

export const HomeCoachSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    initials: z.string().min(1).max(3),
    online: z.boolean(),
    /** "responde en <1h". */
    responseTime: z.string(),
  })
  .strict();
export type HomeCoach = z.infer<typeof HomeCoachSchema>;

export const HomeRecentActivitySchema = z
  .object({
    id: z.string().min(1),
    /** "Ayer · Run Z2 fácil". */
    label: z.string().min(1),
    /** Métrica formateada: "8.2 km · 45'" o "—". */
    metric: z.string(),
  })
  .strict();
export type HomeRecentActivity = z.infer<typeof HomeRecentActivitySchema>;

export const HomeGroupHighlightSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    activeMembers: z.number().int().min(0),
    memberInitials: z.array(z.string().min(1).max(2)),
    summary: z.string(),
  })
  .strict();
export type HomeGroupHighlight = z.infer<typeof HomeGroupHighlightSchema>;

export const HomeChallengeSchema = z
  .object({
    id: z.string().min(1),
    /** "Reto semanal · 50 km". */
    title: z.string().min(1),
    /** Progreso formateado: "32 / 50 km". */
    progressLabel: z.string().min(1),
    /** Porcentaje 0–100 para la barra de progreso. */
    progressPct: z.number().int().min(0).max(100),
  })
  .strict();
export type HomeChallenge = z.infer<typeof HomeChallengeSchema>;

export const HomeDashboardResponseSchema = z
  .object({
    /** Nombre del usuario para el saludo (el endpoint devuelve el contexto del usuario). */
    userName: z.string().min(1),
    stats: z.array(HomeStatSchema),
    nextSession: HomeNextSessionSchema.nullable(),
    coach: HomeCoachSchema.nullable(),
    recentActivity: z.array(HomeRecentActivitySchema),
    groupHighlight: HomeGroupHighlightSchema.nullable(),
    challenges: z.array(HomeChallengeSchema),
  })
  .strict();
export type HomeDashboardResponse = z.infer<typeof HomeDashboardResponseSchema>;

export async function getHomeDashboard(): Promise<HomeDashboardResponse> {
  const response = await apiClient.get('home/dashboard').json();
  return HomeDashboardResponseSchema.parse(response);
}
