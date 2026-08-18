import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

const ZoneSchema = z
  .object({
    zone: z.string(),
    minutes: z.number().int().nullable(),
    distanceKm: z.number().nullable(),
  })
  .strict();
const SessionSchema = z
  .object({
    name: z.string(),
    offsetDays: z.number().int(),
    sportDisciplineId: z.string(),
    type: z.string(),
    durationMinutes: z.number().int(),
    intensity: z.string(),
    description: z.string(),
    category: z.string().nullable(),
    distanceKm: z.number().nullable(),
    zones: z.array(ZoneSchema),
  })
  .strict();
const MicroSchema = z
  .object({
    name: z.string(),
    startOffsetDays: z.number().int(),
    durationDays: z.number().int(),
    focus: z.string(),
    notes: z.string(),
    targetTss: z.number().int().nullable(),
    sessions: z.array(SessionSchema),
  })
  .strict();
const MesoSchema = z
  .object({
    name: z.string(),
    startOffsetDays: z.number().int(),
    durationDays: z.number().int(),
    type: z.string(),
    focusLabel: z.string().nullable(),
    objectives: z.array(z.string()),
    micros: z.array(MicroSchema),
  })
  .strict();
const MacroSchema = z
  .object({
    name: z.string(),
    startOffsetDays: z.number().int(),
    durationDays: z.number().int(),
    color: z.string().nullable(),
    objectives: z.array(z.string()),
    mesos: z.array(MesoSchema),
  })
  .strict();
export const TemplatePlanSchema = z
  .object({
    name: z.string(),
    periodizationModel: z.string().nullable(),
    durationDays: z.number().int(),
    macros: z.array(MacroSchema),
  })
  .strict();
export const PlanningTemplateSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    durationDays: z.number().int(),
    createdAtUtc: z.string(),
    updatedAtUtc: z.string(),
    plan: TemplatePlanSchema,
    disciplineSummary: z.array(
      z
        .object({
          sportDisciplineId: z.string().uuid(),
          sessionCount: z.number().int().min(0),
          totalMinutes: z.number().int().min(0),
        })
        .strict(),
    ),
  })
  .strict();
export const PlanningTemplateListSchema = z
  .object({ items: z.array(PlanningTemplateSchema) })
  .strict();
export type PlanningTemplate = z.infer<typeof PlanningTemplateSchema>;
export async function getPlanningTemplates() {
  return PlanningTemplateListSchema.parse(await apiClient.get('planning/templates').json());
}
export async function createPlanningTemplate(planificationId: string, name: string) {
  return PlanningTemplateSchema.parse(
    await apiClient.post('planning/templates', { json: { planificationId, name } }).json(),
  );
}
export async function applyPlanningTemplate(
  templateId: string,
  seasonId: string,
  startDate: string,
  name?: string,
) {
  return z
    .object({ plan: z.string(), season: z.string() })
    .strict()
    .parse(
      await apiClient
        .post(`planning/templates/${templateId}/apply`, {
          json: { seasonId, startDate, name },
        })
        .json(),
    );
}
