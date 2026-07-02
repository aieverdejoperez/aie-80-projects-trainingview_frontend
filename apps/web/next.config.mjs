/** @type {import('next').NextConfig} */

// Security headers globales (R025 EJ-17 audit P0).
// CSP en mode "Report-Only" para staging hasta verificar inventario completo de
// dominios (Stripe, Veriff, Sumsub, Garmin, Strava, Langfuse, etc).
// Detalle hallazgos: frontend/docs/R025_AUDIT_REPORT.md §F-3.

const isProduction = process.env.NODE_ENV === 'production';

const securityHeaders = [
  // Clickjacking protection. En PROD: DENY total (sin cambios). En DEV: se OMITE para
  // que el editor visual interno (Anonfy, http://localhost:3000) pueda embeber el
  // frontend (http://localhost:3100) en su iframe de edición. La postura de prod no se
  // relaja: el editor solo corre en local contra el frontend en local.
  ...(isProduction ? [{ key: 'X-Frame-Options', value: 'DENY' }] : []),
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
  // CSP Report-Only (TV-544/H2). Audit 2026-05-21.
  // Dejar 2 semanas en staging observando violations en /api/csp-report antes
  // de promover a 'Content-Security-Policy' (enforcing). PostHog removido en
  // TV-539 → no en allowlist; reañadir cuando vuelva al roadmap.
  {
    key: 'Content-Security-Policy-Report-Only',
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net https://www.googletagmanager.com https://js.stripe.com",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data:",
      "connect-src 'self' http://localhost:5174 http://localhost:5274 https://*.supabase.co https://api.stripe.com",
      "frame-src 'self' https://js.stripe.com",
      // En prod nadie puede embebernos. En dev, permitir al editor Anonfy (localhost:3000)
      // embeber el frontend para edición visual vía iframe.
      isProduction ? "frame-ancestors 'none'" : "frame-ancestors 'self' http://localhost:3000",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
      'report-uri /api/csp-report',
    ].join('; '),
  },
];

const nextConfig = {
  output: 'standalone',
  reactStrictMode: true,
  poweredByHeader: false,
  // @tv/siku es el primer paquete de packages/* consumido desde apps/web (los demás
  // — @tv/types, @tv/data, @tv/adapters — sólo se usan hoy desde apps/desktop/Tauri).
  // transpilePackages permite a Next.js compilar su TS fuente directamente, sin build
  // step propio del paquete. Verificado con spike 2026-07-01 (SIKU_SPEC.md §2.4).
  transpilePackages: ['@tv/siku'],
  // @tv/siku's KB prompt content lives in .md files read via fs at runtime
  // (packages/siku/src/prompt/kb-loader.ts), not imported as JS — the standalone
  // build's file tracer doesn't follow those on its own, so they're not copied into
  // .next/standalone without this. Verified with a real build (SIKU_SPEC.md Phase 2).
  outputFileTracingIncludes: {
    '/api/siku/**/*': ['../../packages/siku/src/prompt/kb/*.md'],
  },
  // Source maps de producción deshabilitados explícitamente (TV-672/H3, audit 2026-05-21).
  // El default de Next en prod ya es false, pero explícito > implícito: si el flag se
  // voltea, se publicarían los TS originales + secretos + paths internos al navegador.
  productionBrowserSourceMaps: false,
  // typedRoutes regenera tipos en cada cambio (overhead alto con 100+ rutas).
  // En dev se desactiva por defecto; CI/build siguen generándolos.
  // Movido fuera de experimental.* en Next 15.5 (la flag se promocionó a top-level).
  typedRoutes: process.env.NODE_ENV !== 'development',
  // Router Cache (client-side): por defecto en Next 15 las rutas dinámicas tienen
  // staleTime 0 → cada revisita re-pide el RSC al servidor y re-muestra el skeleton
  // (gasto de servidor inútil + parpadeo). Con staleTimes cacheamos el RSC en cliente:
  // revisitar una ruta ya vista dentro de la ventana NO toca el servidor ni recarga.
  experimental: {
    staleTimes: {
      dynamic: 180, // s — rutas dinámicas (la mayoría): 3 min de caché de navegación
      static: 300, // s — rutas estáticas
    },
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
