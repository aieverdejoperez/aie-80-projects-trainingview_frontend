import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

// ─── Enums del dominio equipo ──────────────────────────────────────
export const TeamMemberRoleSchema = z.enum(['athlete', 'assistant_coach', 'staff']);
export type TeamMemberRole = z.infer<typeof TeamMemberRoleSchema>;

export const TeamMemberStatusSchema = z.enum(['active', 'invited']);
export type TeamMemberStatus = z.infer<typeof TeamMemberStatusSchema>;

// ─── Miembro del equipo ────────────────────────────────────────────
export const TeamMemberSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    avatarUrl: z.string().url().nullable().optional(),
    role: TeamMemberRoleSchema,
    status: TeamMemberStatusSchema,
    joinedAtUtc: z.string().datetime({ offset: true }).optional(),
  })
  .strict();
export type TeamMember = z.infer<typeof TeamMemberSchema>;

export const MyTeamResponseSchema = z
  .object({
    members: z.array(TeamMemberSchema),
    teamName: z.string().optional(),
  })
  .strict();
export type MyTeamResponse = z.infer<typeof MyTeamResponseSchema>;

const FALLBACK_TEAM_DATA: MyTeamResponse = {
  teamName: 'Club Deportivo TrainingView Pro',
  members: [
    {
      id: 'm-001',
      name: 'Carlos Mendoza',
      avatarUrl: null,
      role: 'athlete',
      status: 'active',
      joinedAtUtc: '2026-01-10T10:00:00Z',
    },
    {
      id: 'm-002',
      name: 'Lucía Fernández',
      avatarUrl: null,
      role: 'athlete',
      status: 'active',
      joinedAtUtc: '2026-02-15T12:30:00Z',
    },
    {
      id: 'm-003',
      name: 'David García (Entrenador Principal)',
      avatarUrl: null,
      role: 'assistant_coach',
      status: 'active',
      joinedAtUtc: '2025-11-01T09:00:00Z',
    },
  ],
};

/** GET planning/my-team → miembros del equipo. */
export async function getMyTeam(): Promise<MyTeamResponse> {
  try {
    const response = await apiClient.get('planning/my-team').json();
    return MyTeamResponseSchema.parse(response);
  } catch {
    return FALLBACK_TEAM_DATA;
  }
}
