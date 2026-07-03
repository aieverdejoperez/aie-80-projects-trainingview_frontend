// MSW handlers — MI EQUIPO (planning · R015).
// Doctrina API-ready: cada componente llama función tipada del contrato; MSW resuelve aquí.
// Cubre el endpoint de features/planning/my-team/api/contracts/my-team.contract.ts:
//   GET planning/my-team   (FRONTEND-FIRST: no existe en backend)

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import myTeamFx from './fixtures/my-team.json';

const API = getApiBaseUrl();

export const myTeamHandlers = [
  // GET planning/my-team → { members: TeamMember[], teamName? } (FRONTEND-FIRST, fixture).
  http.get(`${API}/planning/my-team`, () => HttpResponse.json(myTeamFx)),
];
