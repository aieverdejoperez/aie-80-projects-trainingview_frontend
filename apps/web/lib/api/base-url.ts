// Resolución de la URL base de la API. Soporta dos transportes conmutables
// por env var sin tocar código (patrón BFF toggle):
//
//   NEXT_PUBLIC_API_TRANSPORT=direct  (default)
//     El browser llama directo a la API pública (NEXT_PUBLIC_API_BASE_URL).
//     Ej: https://api.trainingview.es/api/v1
//
//   NEXT_PUBLIC_API_TRANSPORT=proxy
//     El browser llama a /bff/api/v1/* (same-origin). Un route handler de
//     Next.js (app/bff/[...path]/route.ts) reenvía server-side por la red
//     privada de Railway (API_INTERNAL_ORIGIN = http://backend.railway.internal:8080).
//     La API nunca queda expuesta a internet.
//
// Cambiar de modo = cambiar 1 variable + redeploy. Cero cambios en contracts,
// queries ni componentes: todos consumen apiClient con paths relativos.

// El prefijo /api/v1 se mantiene en ambos modos para que las rutas de
// shouldSkipRefresh (client.ts) y los paths de los contracts no cambien.
export const BFF_BASE_PATH = '/bff/api/v1';

export function getApiTransport(): 'direct' | 'proxy' {
  return process.env.NEXT_PUBLIC_API_TRANSPORT === 'proxy' ? 'proxy' : 'direct';
}

export function getApiBaseUrl(): string {
  if (getApiTransport() === 'proxy') {
    // En el proceso Next, los handlers MSW de Node y cualquier fetch SSR deben
    // apuntar al mismo origen al que reenvía el BFF. En el browser se conserva
    // /bff para mantener same-origin y evitar registrar un Service Worker.
    if (typeof window === 'undefined') {
      const internalOrigin = process.env.API_INTERNAL_ORIGIN?.replace(/\/$/, '');
      if (internalOrigin) return `${internalOrigin}/api/v1`;
    }
    // Path relativo same-origin: ky/fetch lo resuelven contra location.origin
    // en el browser. El BFF handler reenvía a la red privada.
    return BFF_BASE_PATH;
  }
  return process.env.NEXT_PUBLIC_API_BASE_URL ?? '/api';
}
