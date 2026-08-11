// MSW handlers — BUSINESS / billing (listado de facturas).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️ El AppApi NO expone hoy business/*. Este
// handler es la spec ejecutable que permite desarrollar la facturación sin backend.
// Contrato: features/business/billing/api/contracts/business-invoices.contract.ts.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import businessInvoicesFx from './fixtures/business-invoices.json';

const API = getApiBaseUrl();

export const businessInvoicesHandlers = [
  // GET business/invoices → { invoices: BusinessInvoice[] }.
  http.get(`${API}/business/invoices`, () => HttpResponse.json(businessInvoicesFx)),
];
