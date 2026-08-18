// Query de la recomendación diaria S2 (GET /api/siku/daily — SIKU_SPEC.md §4.2).
//
// Configuración deliberadamente conservadora: el endpoint tiene rate limit de
// 20 requests/DÍA por usuario (§11) y su payload es determinista por día (caché
// diaria del servicio), así que no se reintenta en error (un beta sin
// ANTHROPIC_API_KEY responde 503 — reintentar solo quemaría cuota) y el dato se
// considera fresco durante una hora. Si la query falla, el container cae al campo
// `siku` mockeado del dashboard: el widget nunca se queda en blanco.

import { useQuery } from '@tanstack/react-query';
import { fetchSikuDaily } from '../contracts/siku-daily.contract';

export const SIKU_DAILY_QUERY_KEY = ['siku', 'daily'] as const;

export function useSikuDailyQuery() {
  return useQuery({
    queryKey: SIKU_DAILY_QUERY_KEY,
    queryFn: fetchSikuDaily,
    staleTime: 60 * 60 * 1000,
    retry: false,
    refetchOnWindowFocus: false,
  });
}
