/** @type {import('next').NextConfig} */

// Security headers globales (R025 EJ-17 audit P0).
// CSP en mode "Report-Only" para staging hasta verificar inventario completo de
// dominios (Stripe, Veriff, Sumsub, Garmin, Strava, Langfuse, etc).
// Detalle hallazgos: frontend/docs/R025_AUDIT_REPORT.md §F-3.

const isProduction = process.env.NODE_ENV === 'production';

const securityHeaders = [
  // Clickjacking protection
  { key: 'X-Frame-Options', value: 'DENY' },
  // MIME sniff protection
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // Referrer mínimo
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // Permissions policy: deshabilitar APIs no usadas
  {
    key: 'Permissions-Policy',
    value:
      'accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(self "https://js.stripe.com"), usb=()',
  },
  // HSTS solo en prod (staging puede ser HTTP). 1 año + subdomains + preload.
  ...(isProduction
    ? [
        {
          key: 'Strict-Transport-Security',
          value: 'max-age=31536000; includeSubDomains; preload',
        },
      ]
    : []),
];

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  experimental: {
    typedRoutes: true,
  },
  async headers() {
    return [
      {
        // Aplica a todas las rutas
        source: '/:path*',
        headers: securityHeaders,
      },
    ];
  },
  async redirects() {
    return [];
  },
};

export default nextConfig;
