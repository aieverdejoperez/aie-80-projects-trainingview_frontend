import { z } from 'zod';

export const ComplianceStatusSchema = z.enum(['green', 'yellow', 'red']);
export type ComplianceStatus = z.infer<typeof ComplianceStatusSchema>;

export const CoachAthleteSchema = z.object({
  id: z.string().uuid(),
  athleteId: z.string().uuid(),
  displayName: z.string(),
  email: z.string().email(),
  primarySport: z.string(),
  activePlanName: z.string(),
  complianceStatus: ComplianceStatusSchema,
  complianceRatePercentage: z.number().min(0).max(100),
  lastSessionDate: z.string().nullable(),
  contractStatus: z.enum(['active', 'pending', 'suspended']),
});
export type CoachAthlete = z.infer<typeof CoachAthleteSchema>;

export const CoachRosterResponseSchema = z.object({
  athletes: z.array(CoachAthleteSchema),
  totalAthletes: z.number().int().nonnegative(),
  activeAthletesCount: z.number().int().nonnegative(),
});
export type CoachRosterResponse = z.infer<typeof CoachRosterResponseSchema>;

export const CoachTemplateSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  description: z.string().optional(),
  sportCode: z.string(),
  sessionType: z.string(),
  durationMinutes: z.number().int().positive(),
  intensityLevel: z.string(),
  createdAt: z.string(),
});
export type CoachTemplate = z.infer<typeof CoachTemplateSchema>;

export const CoachTemplatesResponseSchema = z.object({
  templates: z.array(CoachTemplateSchema),
});
export type CoachTemplatesResponse = z.infer<typeof CoachTemplatesResponseSchema>;
