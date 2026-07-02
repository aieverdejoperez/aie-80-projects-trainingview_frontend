// SikuContext + surface enum. See SIKU_SPEC.md §9.1/§10.2.
//
// `packages/siku` cannot import from `apps/web` (it must stay consumable by the
// monitoring platform / MCP server without pulling in Next.js — SIKU_SPEC.md §2.4),
// so sport-relevant enums are re-declared here rather than imported. Source of truth
// for SportSlug: `apps/web/lib/data/calendar-types.ts` (`ActivityType`) — re-verify
// this list against that file if it ever drifts; there is no shared package for it yet.

import { z } from 'zod';
import { SessionBlockSchema } from './session.schema';

export const SikuSurfaceSchema = z.enum(['session_generator', 'plan_mutator', 'monitoring_reader']);
export type SikuSurface = z.infer<typeof SikuSurfaceSchema>;

export const SportSlugSchema = z.enum([
  'running',
  'trail',
  'cycling',
  'cycling-road',
  'swimming',
  'strength',
  'physio',
  'nutrition',
  'psychology',
  'recovery',
  'brick',
  'mobility',
  'rest',
]);
export type SportSlug = z.infer<typeof SportSlugSchema>;

export const SikuContextSchema = z.object({
  surface: SikuSurfaceSchema,
  userId: z.string(),
  sport: SportSlugSchema,
  currentRoute: z.string(),
  // Hydrated from the relevant Zustand store on the active surface (S1/S3):
  activePlanningId: z.string().optional(),
  activeSessionBlocks: z.array(SessionBlockSchema).optional(),
  currentLoadMetrics: z
    .object({
      ctl: z.number(),
      atl: z.number(),
      tsb: z.number(),
    })
    .optional(),
  activeMicroId: z.string().optional(),
  seasonDateRange: z.object({ start: z.string(), end: z.string() }).optional(),
});
export type SikuContext = z.infer<typeof SikuContextSchema>;
