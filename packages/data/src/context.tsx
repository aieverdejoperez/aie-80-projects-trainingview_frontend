'use client';

import { createContext, useContext, type ReactNode } from 'react';
import type { AuthRepository } from './repositories/auth.repository';
import type { PlanningRepository } from './repositories/planning.repository';

export interface Repositories {
  auth: AuthRepository;
  planning: PlanningRepository;
}

const RepoContext = createContext<Repositories | null>(null);

export function RepoProvider({
  repositories,
  children,
}: {
  repositories: Repositories;
  children: ReactNode;
}) {
  return <RepoContext.Provider value={repositories}>{children}</RepoContext.Provider>;
}

export function useRepo<K extends keyof Repositories>(key: K): Repositories[K] {
  const ctx = useContext(RepoContext);
  if (!ctx) throw new Error(`useRepo("${key}") must be used inside <RepoProvider>`);
  return ctx[key];
}
