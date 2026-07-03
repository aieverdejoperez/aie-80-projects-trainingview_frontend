// MSW handlers — BUSINESS / reports (series para charts).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️ El AppApi NO expone hoy business/*. Este
// handler es la spec ejecutable que permite desarrollar los informes sin backend.
// Contrato: features/business/reports/api/contracts/business-reports.contract.ts.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import businessReportsFx from './fixtures/business-reports.json';

const API = getApiBaseUrl();

export const businessReportsHandlers = [
  // GET business/reports → { revenueByMonth[], clientGrowth[], topServices[] }.
  http.get(`${API}/business/reports`, () => HttpResponse.json(businessReportsFx)),
];
