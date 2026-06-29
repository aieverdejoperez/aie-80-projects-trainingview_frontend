// MSW handlers — SIKU (generación / refinamiento IA de sesiones + guardado de draft).
// Doctrina API-ready: cada componente llama función tipada del contrato; MSW resuelve aquí.
//
// FRONTEND-FIRST: el backend (AppApi) NO expone siku/generate · siku/refine · sessions/save.
// El contrato Zod (.strict()) + estos mocks SON la spec ejecutable (TV-705/TV-699). Los
// fixtures están construidos para validar contra los response schemas strict de los contracts.
//
// Cubre los 3 endpoints declarados en features/siku/api/contracts/.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import saveSessionFx from './fixtures/save-session.json';
import sikuGenerateFx from './fixtures/siku-generate.json';
import sikuRefineFx from './fixtures/siku-refine.json';

const API = getApiBaseUrl();

export const sikuHandlers = [
  // POST siku/generate → SikuGenerateResponse (reply + blocks[] + totales)
  http.post(`${API}/siku/generate`, () => HttpResponse.json(sikuGenerateFx)),

  // POST siku/refine → SikuRefineResponse (misma forma que generate)
  http.post(`${API}/siku/refine`, () => HttpResponse.json(sikuRefineFx)),

  // POST sessions/save → SaveSessionResponse ({ ok: true, session_id })
  http.post(`${API}/sessions/save`, () => HttpResponse.json(saveSessionFx)),
];
