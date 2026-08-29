// El fallo no era la red: era la URL.
//
// Esta query llamaba a `fetch('/api/v1/coach/templates')` con la ruta escrita a mano, y esa
// ruta NO EXISTE en ninguno de los dos transportes del proyecto: en modo `direct` la API
// vive en `NEXT_PUBLIC_API_BASE_URL` y en modo `proxy` en `/bff/api/v1/*` (ver
// `lib/api/base-url.ts`). Es decir, la petición fallaba SIEMPRE.
//
// Y al fallar devolvía MOCK_TEMPLATES en silencio, así que el entrenador veía una lista de
// atletas INVENTADOS creyendo que era la suya. Un error a la vista es molesto; datos
// falsos presentados como reales es otra cosa.
//
// El endpoint SÍ existe: `GET /api/v1/coach/templates` responde 401 sin sesión en la API de
// beta —401 es «existe», 404 sería «no desplegado» (CLAUDE.md §6)— y está implementado en
// `backend/src/Apps/AppApi/Endpoints/CoachEndpoints.cs`. Pasando por `apiClient`, que ya
// resuelve el prefijo y adjunta la sesión, funciona de verdad.
//
// Ya no hay respaldo mock: si falla, react-query lo marca como error y la pantalla lo
// dice. El fixture se conserva para los tests, que es donde un mock tiene sentido.

import { apiClient } from '@/lib/api/client';
import { useQuery } from '@tanstack/react-query';
import type { CoachTemplatesResponse } from '../contracts/coach.contract';

export function useCoachTemplatesQuery() {
  return useQuery<CoachTemplatesResponse>({
    queryKey: ['coach', 'templates'],
    queryFn: async () => {
      return await apiClient
        .get('coach/templates', { headers: { 'X-Active-Role': 'coach' } })
        .json<CoachTemplatesResponse>();
    },
  });
}
