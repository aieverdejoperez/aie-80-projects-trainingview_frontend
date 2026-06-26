import type { CreateSession, Session } from '@tv/types/planning';

export interface PlanningRepository {
  getSessions(athleteId: string): Promise<Session[]>;
  getSessionById(id: string): Promise<Session>;
  createSession(data: CreateSession): Promise<Session>;
  updateSession(id: string, data: Partial<CreateSession>): Promise<Session>;
  deleteSession(id: string): Promise<void>;
  completeSession(id: string): Promise<Session>;
}
