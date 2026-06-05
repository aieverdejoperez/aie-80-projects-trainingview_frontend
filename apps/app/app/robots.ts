import type { MetadataRoute } from 'next';

// app/robots.ts (TV-563) — robots.txt nativo de Next 15.
//
// DIRECTIVA DE SEGURIDAD (Carles): el backend y el admin quedan SIEMPRE ocultos en
// los ficheros públicos (robots.txt, sitemap.xml). Nadie debe deducir su existencia.
//
// Por eso este robots NO enumera /admin, ni rutas del backoffice, ni el origen de la
// API .NET: listar un path en `disallow` lo ANUNCIA. Además ninguno vive en este dominio
// — el back-office es una app aparte (dominio admin propio) y la API .NET es otro origen.
//
// Estrategia: permitir el crawl público y apuntar al sitemap (que solo contiene páginas
// públicas). Las áreas privadas del PRODUCTO (home, planning, settings…) están detrás de
// auth (un crawler sin sesión sólo ve el login) y se marcan `noindex` a nivel de página,
// NO revelándolas aquí. Único disallow: `/api/`, ruta universal de cualquier app Next
// (hygiene anti-indexado de respuestas), que no señala nada del backend real.

const BASE = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3100').replace(/\/$/, '');

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: '/api/',
      },
    ],
    sitemap: `${BASE}/sitemap.xml`,
  };
}
