import { z } from 'zod';

export const UserRoleSchema = z.enum([
  'athlete',
  'atleta',
  'coach',
  'health_professional',
  'org_admin',
  'business_owner',
  'platform_admin',
  'health',
  'org',
  'business',
  'event_manager',
  'marketing_manager',
  'hr_recruiter',
  'distributor',
  'advertiser',
]);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const UserSchema = z.object({
  id: z.string().uuid(),
  username: z.string().optional(),
  email: z.string().email(),
  role: UserRoleSchema.optional(),
  avatar_url: z.string().url().nullable().optional(),
  display_name: z.string().optional(),
});
export type User = z.infer<typeof UserSchema>;
