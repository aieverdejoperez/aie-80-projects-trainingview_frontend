// POST /api/client-error — recoge los reportes de los error boundaries del
// navegador y los escribe en el log del servidor (Railway).
//
// Toda la lógica (validación, saneado, rate limit) vive en
// `shared/observability/client-error-handler.ts` para compartirla con el
// back-office, que expone el mismo endpoint en su propio dominio.

import { handleClientErrorReport } from '@/shared/observability/client-error-handler';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request): Promise<Response> {
  return handleClientErrorReport(request);
}
