/** @type {import('next').NextConfig} */

// apps/siku-service — motor de IA SIKU, servicio propio (SIKU_SPEC.md §2.1 v1.2).
// API-routes-only: sin páginas, sin UI. apps/web y la app externa lo consumen como
// clientes HTTP/SSE simétricos vía CORS (no same-origin, a diferencia de cuando vivía
// dentro de apps/web).

const nextConfig = {
  output: 'standalone',
  reactStrictMode: true,
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  // @tv/siku es el motor completo (agentic loop, schemas, KB). Mismo mecanismo
  // verificado en apps/web (spike 2026-07-01, SIKU_SPEC.md §2.4).
  transpilePackages: ['@tv/siku'],
  // El KB de prompts (.md) se lee vía fs en tiempo de ejecución (packages/siku/src/
  // prompt/kb-loader.ts), no se importa como JS — el standalone build no lo sigue por
  // su cuenta sin esto.
  outputFileTracingIncludes: {
    '/api/siku/**/*': ['../../packages/siku/src/prompt/kb/*.md'],
  },
};

export default nextConfig;
