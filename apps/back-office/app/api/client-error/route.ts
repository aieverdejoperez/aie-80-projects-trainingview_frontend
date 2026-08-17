// POST /api/client-error — mismo endpoint que en la app de producto, para que
// los error boundaries del back-office dejen rastro en SU servidor (el
// back-office corre en otro dominio: un beacon relativo no llegaría al de web).
//
// La lógica es la compartida en `@shared/observability/client-error-handler`.

import { handleClientErrorReport } from '@shared/observability/client-error-handler';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request): Promise<Response> {
  return handleClientErrorReport(request);
}
