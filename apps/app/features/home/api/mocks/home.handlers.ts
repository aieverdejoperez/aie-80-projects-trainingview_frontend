// MSW handlers — home (R007 dashboard). FE-first: el mock es la spec ejecutable.

import { http, HttpResponse } from 'msw';
import homeDashboardFx from './fixtures/home-dashboard.json';

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? '/api';

export const homeHandlers = [
  // GET home/dashboard → widgets de la home (stats + próxima sesión + coach + actividad + grupo)
  http.get(`${API}/home/dashboard`, () => HttpResponse.json(homeDashboardFx)),
];
