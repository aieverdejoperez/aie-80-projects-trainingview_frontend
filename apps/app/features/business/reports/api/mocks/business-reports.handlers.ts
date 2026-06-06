// MSW handlers — BUSINESS / reports (series para charts).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️ El AppApi NO expone hoy business/*. Este
// handler es la spec ejecutable que permite desarrollar los informes sin backend.
// Contrato: features/business/reports/api/contracts/business-reports.contract.ts.

import { http, HttpResponse } from 'msw';
import businessReportsFx from './fixtures/business-reports.json';

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? '/api';

export const businessReportsHandlers = [
  // GET business/reports → { revenueByMonth[], clientGrowth[], topServices[] }.
  http.get(`${API}/business/reports`, () => HttpResponse.json(businessReportsFx)),
];
