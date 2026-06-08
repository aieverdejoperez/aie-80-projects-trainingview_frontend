// API contract — monitoring/test/protocols (pantalla R020 · tests/protocolos).
//
// FRONTEND-FIRST: el backend (AppApi) NO expone esta ruta. El contrato Zod
// (.strict()) + el mock MSW SON la spec ejecutable. Casing camelCase.
//
// ⚠️ Shape PRELIMINAR — validar con diseño Laurent antes de conectar backend real.
//
// Endpoint:
//   GET monitoring/test/protocols → { protocols: TestProtocol[] }
//     Catálogo de tests tipo FTP / umbral disponibles para ejecutar.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

export const TestProtocolSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    sport: z.string().min(1),
    description: z.string(),
    durationMin: z.number().int().min(0),
  })
  .strict();
export type TestProtocol = z.infer<typeof TestProtocolSchema>;

export const TestProtocolsResponseSchema = z
  .object({
    protocols: z.array(TestProtocolSchema),
  })
  .strict();
export type TestProtocolsResponse = z.infer<typeof TestProtocolsResponseSchema>;

/** GET monitoring/test/protocols — catálogo de protocolos de test. */
export async function getTestProtocols(): Promise<TestProtocolsResponse> {
  const response = await apiClient.get('monitoring/test/protocols').json();
  return TestProtocolsResponseSchema.parse(response);
}
