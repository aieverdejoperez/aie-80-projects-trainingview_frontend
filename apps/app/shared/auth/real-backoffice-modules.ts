// shared/auth — mock SELECTIVO del back-office.
//
// Ciertos módulos del backoffice (auth, sports-catalog, billing-sales/coupons)
// pegan al API REAL; el resto sigue mockeado con MSW. Se gobierna por la env var
// `NEXT_PUBLIC_REAL_BACKOFFICE_MODULES` (lista separada por comas). Vacía = TODO
// mock (local dev intacto): el comportamiento por defecto no cambia.
//
// Vive en `shared/auth` (no en back-office/lib) porque lo consumen DOS frentes:
//   - El back-office (`lib/admin/real-modules.ts` re-exporta de aquí) para el
//     login real y el filtrado de handlers MSW.
//   - El cliente HTTP compartido (`lib/api/client.ts` + `lib/auth/refresh-session.ts`),
//     que vive en apps/app y NO puede importar internos del back-office.
// Una sola fuente de verdad para la lista de módulos reales.

const RAW = process.env.NEXT_PUBLIC_REAL_BACKOFFICE_MODULES ?? '';

/**
 * Módulos del backoffice que pegan al API real (resto = mock MSW).
 * Ej. con `NEXT_PUBLIC_REAL_BACKOFFICE_MODULES=auth,sports-catalog,billing-sales`
 * → `['auth', 'sports-catalog', 'billing-sales']`.
 */
export const REAL_MODULES: readonly string[] = RAW.split(',')
  .map((s) => s.trim())
  .filter(Boolean);

/** ¿El módulo `key` (p.ej. 'auth') está configurado como real? */
export function isRealModule(key: string): boolean {
  return REAL_MODULES.includes(key);
}

/**
 * ¿El `path` (un path tipo `backoffice/sports-catalog/sports` o una URL completa
 * como `http://host/api/v1/backoffice/billing-sales/coupons`) pertenece a un
 * módulo configurado como real?
 *
 * Empareja por el segmento `backoffice/<m>` para cada `m` de REAL_MODULES, de
 * modo que tanto los paths de los contracts como los `handler.info.path` de MSW
 * (que llevan el prefijo absoluto del API) casen igual.
 */
export function isRealApiPath(path: string): boolean {
  return REAL_MODULES.some((m) => path.includes(`backoffice/${m}`));
}

/**
 * ¿`pathname` es una ruta del panel admin (back-office)? Detección
 * LOCALE-PREFIXED: `/{locale}/admin` (p.ej. `/es/admin`, `/es/admin/coupons`),
 * NO `/admin` a secas. El back-office monta todas sus rutas bajo el locale
 * (`localePrefix: 'always'`), así que detectar `/admin` directo (lo que rompió
 * el refresh anterior) nunca casaría y dejaría las sesiones admin reales sin
 * refresh. Helper reutilizable entre client.ts y refresh-session.ts.
 */
export function isAdminPathname(pathname: string): boolean {
  return /^\/[a-z]{2}\/admin(\/|$)/.test(pathname);
}
