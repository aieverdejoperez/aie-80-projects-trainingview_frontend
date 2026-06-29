// MSW handlers — BUSINESS / dashboard (KPIs + tendencia de ingresos).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️ El AppApi NO expone hoy business/*. Este
// handler es la spec ejecutable que permite desarrollar el dashboard sin backend.
// Contrato: features/business/dashboard/api/contracts/business-dashboard.contract.ts.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import businessDashboardFx from './fixtures/business-dashboard.json';

const API = getApiBaseUrl();

export const businessDashboardHandlers = [
  // GET business/dashboard → BusinessDashboard (KPIs + revenueTrend[]).
  http.get(`${API}/business/dashboard`, () => HttpResponse.json(businessDashboardFx)),
];
