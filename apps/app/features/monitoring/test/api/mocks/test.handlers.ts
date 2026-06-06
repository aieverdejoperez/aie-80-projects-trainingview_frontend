// MSW handlers — monitoring/test (pantalla R020 · tests/protocolos).
// Doctrina API-ready: cada componente llama función tipada del contrato; MSW resuelve aquí.
//
// FRONTEND-FIRST: el backend NO expone esta ruta. El contrato Zod (.strict()) + este
// mock SON la spec ejecutable. Fixture con 3 protocolos (FTP / rampa / umbral).

import { http, HttpResponse } from 'msw';
import testProtocolsFx from './fixtures/test-protocols.json';

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? '/api';

export const testHandlers = [
  // GET monitoring/test/protocols → { protocols: TestProtocol[] }
  http.get(`${API}/monitoring/test/protocols`, () => HttpResponse.json(testProtocolsFx)),
];
