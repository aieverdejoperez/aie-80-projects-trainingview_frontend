// MSW handlers — monitoring/devices (pantalla pivote R021).
// Doctrina API-ready: cada componente llama función tipada del contrato; MSW resuelve aquí.
//
// FRONTEND-FIRST: el backend NO expone estas rutas. El contrato Zod (.strict()) +
// estos mocks SON la spec ejecutable. Fixtures construidos para parsear contra los
// response schemas strict de devices.contract.ts.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import deviceConnectionFx from './fixtures/device-connection.json';
import devicesFx from './fixtures/devices.json';

const API = getApiBaseUrl();

export const devicesHandlers = [
  // GET monitoring/devices → { devices: MonitoringDevice[] }
  http.get(`${API}/monitoring/devices`, () => HttpResponse.json(devicesFx)),

  // POST monitoring/devices/{id}/connect → { ok: true, device }
  http.post(`${API}/monitoring/devices/:id/connect`, () => HttpResponse.json(deviceConnectionFx)),

  // POST monitoring/devices/{id}/disconnect → { ok: true, device }
  http.post(`${API}/monitoring/devices/:id/disconnect`, () =>
    HttpResponse.json({
      ...deviceConnectionFx,
      device: { ...deviceConnectionFx.device, connected: false },
    }),
  ),
];
