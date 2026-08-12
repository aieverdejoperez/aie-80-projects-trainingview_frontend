// Desktop adapter: planning domain → SQLite via Tauri commands.

import type { PlanningRepository } from '@tv/data';
import type { CreateSession, Session } from '@tv/types/planning';
import { invoke } from '@tauri-apps/api/core';

export const desktopPlanningAdapter: PlanningRepository = {
  getSessions: (athleteId: string): Promise<Session[]> =>
    invoke('planning_get_sessions', { athleteId }),

  getSessionById: (id: string): Promise<Session> =>
    invoke('planning_get_session', { id }),

  createSession: (data: CreateSession): Promise<Session> =>
    invoke('planning_create_session', { data }),

  updateSession: (id: string, data: Partial<CreateSession>): Promise<Session> =>
    invoke('planning_update_session', { id, data }),

  deleteSession: (id: string): Promise<void> =>
    invoke('planning_delete_session', { id }),

  completeSession: (id: string): Promise<Session> =>
    invoke('planning_complete_session', { id }),
};
