// API contract — monitoring/streaming/config (pantalla R022 · streaming).
//
// FRONTEND-FIRST: el backend (AppApi) NO expone esta ruta. El contrato Zod
// (.strict()) + el mock MSW SON la spec ejecutable. Casing camelCase.
//
// ⚠️ Shape PRELIMINAR — validar con diseño Laurent antes de conectar backend real.
//
// Endpoint:
//   GET monitoring/streaming/config → StreamingConfigResponse
//     `provider` / `streamUrl` solo presentes cuando `available` es true.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

export const StreamingConfigResponseSchema = z
  .object({
    available: z.boolean(),
    provider: z.string().min(1).optional(),
    streamUrl: z.string().url().nullable().optional(),
  })
  .strict();
export type StreamingConfigResponse = z.infer<typeof StreamingConfigResponseSchema>;

/** GET monitoring/streaming/config — configuración de streaming en vivo. */
export async function getStreamingConfig(): Promise<StreamingConfigResponse> {
  const response = await apiClient.get('monitoring/streaming/config').json();
  return StreamingConfigResponseSchema.parse(response);
}
