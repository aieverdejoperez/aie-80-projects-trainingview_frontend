/** @type {import('next').NextConfig} */

const isProduction = process.env.NODE_ENV === 'production';

// Derivar el origen del API real para incluirlo en connect-src de la CSP.
// En staging/beta: https://beta-backoffice-api.trainingview.es/api/v1 → https://beta-backoffice-api.trainingview.es
// En local: vacío (localhost ya incluido abajo).
const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? '';
const apiOrigin = (() => {
  try {
    return apiBaseUrl ? new URL(apiBaseUrl).origin : '';
  } catch {
    return '';
  }
})();

const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value:
      'accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(self "https://js.stripe.com"), usb=()',
  },
  ...(isProduction
    ? [
        {
          key: 'Strict-Transport-Security',
          value: 'max-age=31536000; includeSubDomains; preload',
        },
      ]
    : []),
  {
    key: 'Content-Security-Policy-Report-Only',
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net https://www.googletagmanager.com https://js.stripe.com",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data:",
      `connect-src 'self' http://localhost:5174 http://localhost:5274${apiOrigin ? ` ${apiOrigin}` : ''} https://*.supabase.co https://api.stripe.com`,
      "frame-src 'self' https://js.stripe.com",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
      'report-uri /api/csp-report',
    ].join('; '),
  },
];

const nextConfig = {
  output: 'standalone',
  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: true },
  reactStrictMode: true,
  poweredByHeader: false,
  typedRoutes: true,
  // Router Cache: revisitar una sección ya vista usa caché de cliente (no re-pide al
  // servidor ni re-muestra skeleton), igual que la app principal.
  experimental: {
    staleTimes: { dynamic: 180, static: 300 },
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
      // Assets con hash de contenido → cachear para siempre (seguro: cambia el nombre al cambiar).
      {
        source: '/_next/static/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      // HTML del back-office (admin, por-usuario, sensible) → NUNCA cachear en CDN/navegador.
      // Señal explícita para que Cloudflare no sirva HTML viejo apuntando a chunks borrados.
      // Las rutas llevan prefijo de locale (`/es/...`).
      {
        source: '/:locale/:path*',
        headers: [{ key: 'Cache-Control', value: 'private, no-store, must-revalidate' }],
      },
      {
        source: '/',
        headers: [{ key: 'Cache-Control', value: 'private, no-store, must-revalidate' }],
      },
    ];
  },
  async redirects() {
    return [];
  },
};

export default nextConfig;
