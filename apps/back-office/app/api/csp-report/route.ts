// CSP violation report endpoint (TV-544/H2).
//
// Recibe POSTs del browser cuando el header Content-Security-Policy-Report-Only
// detecta una violación. Loguea en consola servidor para observación durante el
// período de 2 semanas en staging antes de promover a CSP enforcing.
//
// Formato W3C CSP violation report:
//   { 'csp-report': { 'document-uri': ..., 'violated-directive': ..., 'blocked-uri': ..., ... } }
//
// Cuando llegue Sentry / observability platform en prod, reenviar aquí.

import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const report = (body as { 'csp-report'?: Record<string, unknown> })?.['csp-report'] ?? body;

    if (process.env.NODE_ENV !== 'production') {
      console.warn('[CSP violation]', JSON.stringify(report, null, 2));
    } else {
      console.warn('[CSP violation]', JSON.stringify(report));
    }
  } catch (err) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn('[CSP report parse error]', err);
    }
  }

  return new NextResponse(null, { status: 204 });
}
