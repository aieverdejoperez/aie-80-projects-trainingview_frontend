// MSW handler — catálogo de disciplinas (SportsCatalog · R12 alta-actividad).
//
//   GET /sports-catalog/disciplines → SportDiscipline[] (fixture de 8 deportes)
//
// Espejo ejecutable del endpoint que el backend está implementando en paralelo
// (tv-be-alta, junto a SportsCatalogMetricsEndpoints). El fixture cumple el propio
// contrato (sports-disciplines.contract.ts): GUID reales por disciplina, `code`
// estable como clave de mapeo del FE.
//
// La URL se resuelve con `getApiBaseUrl()`, nunca leyendo `process.env` directo.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import sportsDisciplinesFx from './fixtures/sports-disciplines.json';

const API = getApiBaseUrl();

export const sportsDisciplinesHandlers = [
  http.get(`${API}/sports-catalog/disciplines`, () => HttpResponse.json(sportsDisciplinesFx)),
];
