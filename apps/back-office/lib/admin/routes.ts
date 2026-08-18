// apps/back-office/lib/admin/routes.ts
// ============================================================================
// API pública de las rutas del backoffice (routing-002, aplicado al admin).
// ----------------------------------------------------------------------------
// Toda URL de navegación del backoffice se declara en `routes-config.ts` (el
// SSoT declarativo). Este archivo DERIVA de ese config los builders tipados y
// las constantes que consume el resto del código:
//   - ADMIN_PREFIX, ADMIN_ROUTES, ADMIN_PUBLIC_PATHS, ADMIN_HOME.
// Ningún literal de path del backoffice suelto en el código — se usa
// ADMIN_ROUTES.* (lo enforce el guard `scripts/audit-admin-routes.mjs`).
//
// Por qué config-driven (en vez de hand-authored, como estaba antes):
//   - El árbol de rutas vive en un único sitio declarativo y serializable
//     (`routes-config.ts`), espejo del shape de `apps/web/lib/routes/config.ts`.
//     No se mantiene la lista de paths duplicada en dos sitios.
//   - Los builders se derivan tipados del config: añadir/quitar una ruta en el
//     config se propaga aquí sin tocar este archivo.
//   - CON prefijo de locale: toda ruta del backoffice cuelga de `/es`
//     (`localePrefix: 'always'` en el config). Por ahora solo existe el locale
//     `es`; `ADMIN_PREFIX` es ese locale base (`/es`).
//   - URLs ABSOLUTAS: `adminUrl()` prefija con el dominio del backoffice
//     (`NEXT_PUBLIC_BACKOFFICE_URL`) para emails / canonical / cross-service.
//
// La API pública (nombres de builder y paths exactos) se mantiene idéntica a la
// versión hand-authored anterior; solo cambia de dónde sale (config-driven).
// ============================================================================

import { adminRoutesConfig } from './routes-config';

/**
 * Prefijo base del backoffice = el locale por defecto (`/${DEFAULT_LOCALE}`, hoy
 * `/es`). DERIVADO del config (que a su vez lo deriva de `DEFAULT_LOCALE`): no se
 * escribe el literal del locale aquí. Raíz de todas las rutas admin. Las cookies
 * se scopean a `/` (no a este prefix) para que se envíen en cualquier ruta del
 * locale y el middleware pueda leerlas.
 */
export const ADMIN_PREFIX: string = adminRoutesConfig.prefix;

/**
 * Segmento del panel autenticado, SIN el prefijo de locale (p.ej. `/admin`).
 * Derivado del `prefix` del módulo `panel` en el config — único sitio donde vive
 * el literal `admin`. Lo consume el middleware para distinguir rutas de panel de
 * las públicas (auth) sin hardcodear el segmento.
 */
export const ADMIN_PANEL_PREFIX: string = (() => {
  const p = adminRoutesConfig.modules.panel.prefix;
  return p ? `/${p}` : '';
})();

// ----------------------------------------------------------------------------
// Derivación de builders desde el config
// ----------------------------------------------------------------------------

/** Builder trivial: el backoffice no lleva locale, el path es el valor final. */
type RouteBuilder = () => string;

/**
 * Builder de una página: una función que devuelve el path + (si la página tiene
 * `children` en el config) sus hijos colgando como builders, recursivamente.
 * Espejo del shape del config: una página sin `children` es un builder pelado.
 */
type RouteNode<P> = P extends {
  children: infer C extends Readonly<Record<string, unknown>>;
}
  ? RouteBuilder & { [K in keyof C]: RouteNode<C[K]> }
  : RouteBuilder;

const r =
  (path: string): RouteBuilder =>
  () =>
    path;

/** Junta el prefix base + segmentos en un path absoluto sin dobles slashes. */
const joinPath = (...segments: string[]): string =>
  `${ADMIN_PREFIX}/${segments.filter(Boolean).join('/')}`;

/**
 * Construye recursivamente un builder por página: una función que devuelve el
 * path absoluto, con sus hijos colgando como propiedades (vía `Object.assign`),
 * espejo de la forma del config.
 */
function buildNode(
  node: {
    path: string;
    children?: Readonly<Record<string, { path: string; children?: unknown }>>;
  },
  parentSegments: readonly string[],
): RouteBuilder {
  const segments = [...parentSegments, node.path];
  const builder = r(joinPath(...segments));
  if (!node.children) return builder;
  const children: Record<string, RouteBuilder> = {};
  for (const [key, child] of Object.entries(node.children)) {
    children[key] = buildNode(
      child as {
        path: string;
        children?: Readonly<Record<string, { path: string }>>;
      },
      segments,
    );
  }
  return Object.assign(builder, children);
}

/** Aplana las páginas de todos los módulos del config en un único árbol de builders. */
function deriveRoutes() {
  const out: Record<string, RouteBuilder> = {};
  for (const moduleNode of Object.values(adminRoutesConfig.modules)) {
    const modPrefix = moduleNode.prefix ? [moduleNode.prefix] : [];
    for (const [pageKey, page] of Object.entries(moduleNode.pages)) {
      out[pageKey] = buildNode(page, modPrefix);
    }
  }
  return out;
}

type AdminModules = (typeof adminRoutesConfig)['modules'];

/** Builders tipados de las páginas de un módulo. */
type ModuleRoutes<M extends keyof AdminModules> = {
  [P in keyof AdminModules[M]['pages']]: RouteNode<AdminModules[M]['pages'][P]>;
};

/**
 * Aplana (intersección) los builders de todas las páginas de todos los módulos
 * en un único árbol — todas las páginas viven directamente bajo `/es`, así
 * que el shape público es plano (login con sus hijos + el resto de páginas).
 * El tipo se infiere del config: añadir una página allí la añade aquí.
 */
type UnionToIntersection<U> = (U extends unknown ? (k: U) => void : never) extends (
  k: infer I,
) => void
  ? I
  : never;

type AdminRoutesShape = UnionToIntersection<
  { [M in keyof AdminModules]: ModuleRoutes<M> }[keyof AdminModules]
>;

const derivedAdminRoutes = deriveRoutes() as AdminRoutesShape;

export const ADMIN_ROUTES = derivedAdminRoutes;

// ----------------------------------------------------------------------------
// Derivados (public paths, home) — calculados desde el config, no a mano
// ----------------------------------------------------------------------------

/**
 * Recolecta los paths marcados `public: true` en el config (login + hijos +
 * forbidden). `withLocale` controla si el resultado lleva el prefijo de locale
 * (`/es/login`) o no (`/login`). El middleware trabaja sobre la ruta SIN locale,
 * así que consume la variante locale-less; el resto del código la quiere con
 * locale para enlazar.
 */
function derivePublicPaths(withLocale: boolean): string[] {
  const paths: string[] = [];
  const join = withLocale
    ? (...segments: string[]) => joinPath(...segments)
    : (...segments: string[]) => `/${segments.filter(Boolean).join('/')}`;
  const visit = (
    node: {
      path: string;
      public?: boolean;
      children?: Readonly<Record<string, unknown>>;
    },
    parentSegments: readonly string[],
  ) => {
    const segments = [...parentSegments, node.path];
    if (node.public) paths.push(join(...segments));
    if (node.children) {
      for (const child of Object.values(node.children)) {
        visit(
          child as {
            path: string;
            public?: boolean;
            children?: Readonly<Record<string, unknown>>;
          },
          segments,
        );
      }
    }
  };
  for (const moduleNode of Object.values(adminRoutesConfig.modules)) {
    const modPrefix = moduleNode.prefix ? [moduleNode.prefix] : [];
    for (const page of Object.values(moduleNode.pages)) {
      visit(page, modPrefix);
    }
  }
  return paths;
}

/** Paths públicos CON prefijo de locale (`/es/login`, …) — para enlazar. */
export const ADMIN_PUBLIC_PATHS: readonly string[] = derivePublicPaths(true);

/**
 * Paths públicos SIN prefijo de locale (`/login`, `/login/2fa`, `/forbidden`).
 * Los consume el middleware, que opera sobre la ruta ya despojada del locale.
 */
export const ADMIN_PUBLIC_PATHS_NO_LOCALE: readonly string[] = derivePublicPaths(false);

/** Home del backoffice (destino por defecto post-login y de "volver al inicio"). */
export const ADMIN_HOME: string = ADMIN_ROUTES.dashboard();

// ----------------------------------------------------------------------------
// URLs absolutas — para emails, canonical y cross-service
// ----------------------------------------------------------------------------

/**
 * Prefija un path del backoffice con el origen del backoffice para producir una
 * URL ABSOLUTA completa. Lee `NEXT_PUBLIC_BACKOFFICE_URL` (env app-local que
 * Next inlinea en build). Por defecto `''` → devuelve el path relativo
 * (mismo-origen), y la URL pasa a ser absoluta en cuanto se setea el dominio
 * del backoffice (p.ej. `https://admin.trainingview.com`).
 *
 * Úsalo cuando necesites la URL completa fuera del navegador del propio
 * backoffice: enlaces en emails, `<link rel="canonical">`, o referencias
 * cross-service. Para navegación interna basta con `ADMIN_ROUTES.*` (relativo).
 *
 * @example adminUrl(ADMIN_ROUTES.login.recovery()) // → 'https://admin.trainingview.com/es/login/recovery'
 */
/**
 * Helper para construir la URL del callback de verificación del magic-link.
 * El token viaja en el último segmento para mantener el patrón funcional de WEB
 * (`/login/magic-link/verify/[token]`) sin acoplarlo al árbol estático.
 */
export function adminMagicLinkVerifyUrl(token: string): string {
  return `${ADMIN_ROUTES.login.magicLink.verify()}/${encodeURIComponent(token)}`;
}

export function adminRecoveryVerifyUrl(token: string): string {
  return `${ADMIN_ROUTES.login.recovery.verify()}/${encodeURIComponent(token)}`;
}

export function adminUrl(path: string): string {
  const base = (process.env.NEXT_PUBLIC_BACKOFFICE_URL ?? adminRoutesConfig.baseUrl ?? '').replace(
    /\/+$/,
    '',
  );
  if (!base) return path;
  return `${base}${path.startsWith('/') ? '' : '/'}${path}`;
}

/**
 * Variante directa por builder: `absoluteAdminRoute(ADMIN_ROUTES.dashboard)`.
 * Azúcar sobre `adminUrl()` para no escribir `adminUrl(builder())` en cada uso.
 */
export function absoluteAdminRoute(builder: () => string): string {
  return adminUrl(builder());
}
