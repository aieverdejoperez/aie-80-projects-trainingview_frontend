import { env } from '@/lib/env';
import { NextResponse } from 'next/server';

// GET /api/health — introspección de config + commit del bundle.
// Post-deploy: curl https://www.trainingview.es/api/health → verificar que
// MOCK_API=false, MOCK_AUTH_DEFAULT=false, apiBase no es localhost.
// 5s de check vs descubrir el bug 2 días después en prod.

export const dynamic = 'force-dynamic';

function safeHost(urlStr: string): string {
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
    nodeEnv: env.NODE_ENV,
    mockApi: env.NEXT_PUBLIC_MOCK_API,
    mockAuthDefault: env.NEXT_PUBLIC_MOCK_AUTH_DEFAULT,
    apiHost: safeHost(env.NEXT_PUBLIC_API_BASE_URL),
    backofficeApiHost: safeHost(env.NEXT_PUBLIC_BACKOFFICE_API_BASE_URL),
    locale: env.NEXT_PUBLIC_DEFAULT_LOCALE,
    commit: process.env.RAILWAY_GIT_COMMIT_SHA?.slice(0, 7) ?? 'unknown',
    deployedAt: process.env.RAILWAY_DEPLOYMENT_ID ?? 'unknown',
    timestamp: new Date().toISOString(),
  });
}
