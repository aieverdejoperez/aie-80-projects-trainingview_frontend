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
//     que vive en apps/web y NO puede importar internos del back-office.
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
  return REAL_MODULES.some((m) => {
    // 'users': el BackofficeApi solo implementa la LISTA (`GET backoffice/users`).
    // El detalle (`backoffice/users/{id}`) y las mutations (suspend/reactivate/
    // anonymize/bulk/export-rgpd/force-*) siguen FE-first/mock. Por eso este módulo
    // es real SOLO en la raíz de colección, para no enrutar a real subrutas que el
    // backend no expone (romperían). Cuando backend implemente detalle+mutations,
    // quitar este caso especial y `users` pasa a real como el resto de módulos.
    if (m === 'users') return isBackofficeCollectionRoot(path, 'users');
    // Identity access en back-office usa el surface `backoffice/catalog/*`
    // aunque la ruta UI sea `/admin/identity-access`. El backend real ya expone
    // esas operaciones, así que el módulo se activa por el alias funcional y no
    // por el prefijo técnico del path.
    if (m === 'identity-access') {
      return (
        pathHasFragment(path, 'backoffice/catalog') ||
        pathHasFragment(path, 'backoffice/catalog-sync')
      );
    }

    // 'siku': el panel SIKU admin NO pega al BackofficeApi sino al siku-service vía el
    // proxy server-side del back-office (`/bff-siku/*` → SIKU_SERVICE_ORIGIN con
    // SIKU_ADMIN_SECRET). Sus handlers MSW registran esas URLs, así que el módulo casa
    // también ese prefijo — añadir `siku` al CSV apaga el mock del panel igual que en
    // cualquier otro módulo. (El legacy `backoffice/siku/config` cae en la regla genérica.)
    if (m === 'siku' && path.includes('/bff-siku/')) return true;
    return path.includes(`backoffice/${m}`);
  });
}

/**
 * ¿`path` apunta a la RAÍZ de colección `backoffice/<collection>` (la lista), y no a
 * una subruta `backoffice/<collection>/...`? Ignora el query string. Sirve tanto para
 * los paths de contracts (`backoffice/users?skip=…`) como para los `handler.info.path`
 * de MSW (URL absoluta sin query, `…/backoffice/users`).
 */
function isBackofficeCollectionRoot(path: string, collection: string): boolean {
  const noQuery = path.split('?')[0] ?? path;
  return noQuery.endsWith(`backoffice/${collection}`);
}

/**
 * ¿`path` contiene `fragment` respetando frontera de segmento? Evita falsos
 * positivos entre `catalog` y `catalog-sync`, etc.
 */
function pathHasFragment(path: string, fragment: string): boolean {
  const idx = path.indexOf(fragment);
  if (idx === -1) return false;
  const after = path.charAt(idx + fragment.length);
  return after === '' || after === '/' || after === '?';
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
