import { NextResponse } from 'next/server';

// GET /api/health — introspección de config + commit del bundle.
// Post-deploy: curl https://www.trainingview.es/api/health → verificar que
// MOCK_API=false, MOCK_AUTH_DEFAULT=false, apiHost no es localhost.
//
// CRÍTICO: este endpoint es el healthcheck de Railway. NUNCA debe lanzar ni
// devolver !=200, o el deploy se descarta aunque la app esté sana. Por eso lee
// process.env directamente (defensivo) en vez de importar lib/env.ts, que hace
// throw en config inválida. La validación estricta de env vive en lib/env.ts
// para el resto de la app; el healthcheck solo reporta, no valida.

export const dynamic = 'force-dynamic';

function safeHost(urlStr: string | undefined): string {
  if (!urlStr) return '';
  try {
    return new URL(urlStr).host;
  } catch {
    return urlStr;
  }
}

export function GET() {
  return NextResponse.json({
    status: 'ok',
    nodeEnv: process.env.NODE_ENV ?? 'unknown',
    mockApi: process.env.NEXT_PUBLIC_MOCK_API === 'true',
    mockAuthDefault: process.env.NEXT_PUBLIC_MOCK_AUTH_DEFAULT === 'true',
    transport: process.env.NEXT_PUBLIC_API_TRANSPORT === 'proxy' ? 'proxy' : 'direct',
    apiHost: safeHost(process.env.NEXT_PUBLIC_API_BASE_URL),
    backofficeApiHost: safeHost(process.env.NEXT_PUBLIC_BACKOFFICE_API_BASE_URL),
    locale: process.env.NEXT_PUBLIC_DEFAULT_LOCALE ?? 'es',
    commit: process.env.RAILWAY_GIT_COMMIT_SHA?.slice(0, 7) ?? 'unknown',
    deployedAt: process.env.RAILWAY_DEPLOYMENT_ID ?? 'unknown',
    timestamp: new Date().toISOString(),
  });
}
