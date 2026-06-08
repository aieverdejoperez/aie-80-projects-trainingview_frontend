// MSW handlers — BUSINESS / marketing (campañas + código de referido).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️ El AppApi NO expone hoy business/*. Este
// handler es la spec ejecutable que permite desarrollar marketing sin backend.
// Contrato: features/business/marketing/api/contracts/business-marketing.contract.ts.

import { http, HttpResponse } from 'msw';
import businessMarketingFx from './fixtures/business-marketing.json';

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? '/api';

export const businessMarketingHandlers = [
  // GET business/marketing → { campaigns[], referralCode }.
  http.get(`${API}/business/marketing`, () => HttpResponse.json(businessMarketingFx)),
];
