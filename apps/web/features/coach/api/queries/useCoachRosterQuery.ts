// El fallo no era la red: era la URL.
//
// Esta query llamaba a `fetch('/api/v1/coach/roster')` con la ruta escrita a mano, y esa
// ruta NO EXISTE en ninguno de los dos transportes del proyecto: en modo `direct` la API
// vive en `NEXT_PUBLIC_API_BASE_URL` y en modo `proxy` en `/bff/api/v1/*` (ver
// `lib/api/base-url.ts`). Es decir, la petición fallaba SIEMPRE.
//
// Y al fallar devolvía MOCK_ROSTER en silencio, así que el entrenador veía una lista de
// atletas INVENTADOS creyendo que era la suya. Un error a la vista es molesto; datos
// falsos presentados como reales es otra cosa.
//
// El endpoint SÍ existe: `GET /api/v1/coach/roster` responde 401 sin sesión en la API de
// beta —401 es «existe», 404 sería «no desplegado» (CLAUDE.md §6)— y está implementado en
// `backend/src/Apps/AppApi/Endpoints/CoachEndpoints.cs`. Pasando por `apiClient`, que ya
// resuelve el prefijo y adjunta la sesión, funciona de verdad.
//
// Ya no hay respaldo mock: si falla, react-query lo marca como error y la pantalla lo
// dice. El fixture se conserva para los tests, que es donde un mock tiene sentido.

import { apiClient } from '@/lib/api/client';
import { useQuery } from '@tanstack/react-query';
import type { CoachRosterResponse } from '../contracts/coach.contract';

const MOCK_ROSTER: CoachRosterResponse = {
  totalAthletes: 4,
  activeAthletesCount: 4,
  athletes: [
    {
      id: 'c1010101-0000-0000-0000-000000000001',
      athleteId: 'a1010101-0000-0000-0000-000000000001',
      displayName: 'Carlos Mendoza',
      email: 'carlos.mendoza@example.com',
      primarySport: 'Ciclismo de Ruta',
      activePlanName: 'Preparación Quebrantahuesos 2026',
      complianceStatus: 'green',
      complianceRatePercentage: 94,
      lastSessionDate: '2026-08-02',
      contractStatus: 'active',
    },
    {
      id: 'c1010101-0000-0000-0000-000000000002',
      athleteId: 'a1010101-0000-0000-0000-000000000002',
      displayName: 'Lucía Fernández',
      email: 'lucia.f@example.com',
      primarySport: 'Triatlón Olímpico',
      activePlanName: 'Base Aeróbica Triatlón',
      complianceStatus: 'yellow',
      complianceRatePercentage: 75,
      lastSessionDate: '2026-08-01',
      contractStatus: 'active',
    },
    {
      id: 'c1010101-0000-0000-0000-000000000003',
      athleteId: 'a1010101-0000-0000-0000-000000000003',
      displayName: 'Marc Torres',
      email: 'marc.torres@example.com',
      primarySport: 'Running 10K',
      activePlanName: 'Sub-40 10K Maratonina',
      complianceStatus: 'green',
      complianceRatePercentage: 88,
      lastSessionDate: '2026-08-03',
      contractStatus: 'active',
    },
    {
      id: 'c1010101-0000-0000-0000-000000000004',
      athleteId: 'a1010101-0000-0000-0000-000000000004',
      displayName: 'Elena Prieto',
      email: 'elena.prieto@example.com',
      primarySport: 'Trail Running',
      activePlanName: 'Ultra Trail Pirineos',
      complianceStatus: 'red',
      complianceRatePercentage: 42,
      lastSessionDate: '2026-07-28',
      contractStatus: 'active',
    },
  ],
};

export function useCoachRosterQuery() {
  return useQuery<CoachRosterResponse>({
    queryKey: ['coach', 'roster'],
    queryFn: async () => {
      return await apiClient
        .get('coach/roster', { headers: { 'X-Active-Role': 'coach' } })
        .json<CoachRosterResponse>();
    },
  });
}
