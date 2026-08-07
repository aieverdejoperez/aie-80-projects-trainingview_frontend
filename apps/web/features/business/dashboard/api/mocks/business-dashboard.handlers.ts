// MSW handlers — BUSINESS / resumen (pulso del negocio + reclamación de cobros).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️ El AppApi NO expone hoy business/*. Estos
// handlers son la spec ejecutable que permite desarrollar el Resumen sin backend.
// Contrato: features/business/dashboard/api/contracts/business-dashboard.contract.ts.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import businessDashboardFx from './fixtures/business-dashboard.json';

const API = getApiBaseUrl();

export const businessDashboardHandlers = [
  // GET business/dashboard → BusinessDashboard (pulso + cobros + renovaciones + actividad).
  http.get(`${API}/business/dashboard`, () => HttpResponse.json(businessDashboardFx)),

  // POST business/payments/:paymentId/reminder → acuse de la reclamación.
  // 404 si el cobro no está entre los vencidos: reclamar algo que no existe es un error
  // del cliente, no un no-op silencioso.
  http.post(`${API}/business/payments/:paymentId/reminder`, ({ params }) => {
    const payment = businessDashboardFx.overduePayments.find((p) => p.id === params.paymentId);
    if (!payment) {
      return HttpResponse.json({ message: 'Payment not found' }, { status: 404 });
    }
    return HttpResponse.json({
      paymentId: payment.id,
      remindedAtUtc: new Date().toISOString(),
    });
  }),
];
