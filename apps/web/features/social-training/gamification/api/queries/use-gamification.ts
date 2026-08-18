// social-training/gamification — TanStack Query hooks (resumen, read-only).
//
// Query: resumen de gamificación del usuario (nivel, XP, insignias, racha). Es una
// pantalla de lectura: no hay mutaciones. Envuelve la función tipada del contrato
// gamification.

'use client';

import { useQuery } from '@tanstack/react-query';

import {
  type GamificationSummaryResponse,
  getGamificationSummary,
} from '../contracts/gamification.contract';

export function useGamificationSummaryQuery() {
  return useQuery<GamificationSummaryResponse>({
    queryKey: ['social-training', 'gamification'],
    queryFn: getGamificationSummary,
    staleTime: 60 * 1000,
  });
}
