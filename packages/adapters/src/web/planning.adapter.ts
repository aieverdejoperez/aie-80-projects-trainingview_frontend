// Web adapter: planning domain → Railway API.

import type { PlanningRepository } from '@tv/data';
import type { CreateSession, Session } from '@tv/types/planning';
import ky from 'ky';

const API_BASE = process.env['NEXT_PUBLIC_API_URL'] ?? '';
const client = ky.create({ prefixUrl: API_BASE, credentials: 'include', retry: 0 });

export const webPlanningAdapter: PlanningRepository = {
  getSessions: (athleteId: string): Promise<Session[]> =>
    client.get(`api/v1/planning/sessions`, { searchParams: { athleteId } }).json(),

  getSessionById: (id: string): Promise<Session> =>
    client.get(`api/v1/planning/sessions/${id}`).json(),

  createSession: (data: CreateSession): Promise<Session> =>
    client.post('api/v1/planning/sessions', { json: data }).json(),

  updateSession: (id: string, data: Partial<CreateSession>): Promise<Session> =>
    client.patch(`api/v1/planning/sessions/${id}`, { json: data }).json(),

  deleteSession: (id: string): Promise<void> =>
    client.delete(`api/v1/planning/sessions/${id}`).then(() => undefined),

  completeSession: (id: string): Promise<Session> =>
    client.post(`api/v1/planning/sessions/${id}/complete`).json(),
};
