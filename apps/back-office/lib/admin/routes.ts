// apps/back-office/lib/admin/routes.ts
// ============================================================================
// API pública de las rutas del backoffice (routing-002, aplicado al admin).
// ----------------------------------------------------------------------------
// Toda URL de navegación del backoffice se declara en `routes-config.ts` (el
// SSoT declarativo). Este archivo DERIVA de ese config los builders tipados y
// las constantes que consume el resto del código:
//   - ADMIN_PREFIX, ADMIN_ROUTES, ADMIN_PUBLIC_PATHS, ADMIN_HOME.
// Ningún literal '/admin/...' suelto en el código — se usa ADMIN_ROUTES.* (lo
// enforce el guard `scripts/audit-admin-routes.mjs`).
//
// Por qué config-driven (en vez de hand-authored, como estaba antes):
//   - El árbol de rutas vive en un único sitio declarativo y serializable
//     (`routes-config.ts`), espejo del shape de `apps/app/lib/routes/config.ts`.
//     No se mantiene la lista de paths duplicada en dos sitios.
//   - Los builders se derivan tipados del config: añadir/quitar una ruta en el
//     config se propaga aquí sin tocar este archivo.
//   - SIN prefijo de locale: el backoffice es desktop-only, subdominio propio
//     (admin.trainingview.*), `localePrefix: 'never'` en el config. El campo
//     existe para un futuro multi-locale sin reescribir el shape.
//   - URLs ABSOLUTAS: `adminUrl()` prefija con el dominio del backoffice
//     (`NEXT_PUBLIC_BACKOFFICE_URL`) para emails / canonical / cross-service.
//
// La API pública (nombres de builder y paths exactos) se mantiene idéntica a la
// versión hand-authored anterior; solo cambia de dónde sale (config-driven).
// ============================================================================

import { adminRoutesConfig } from './routes-config';

/** Prefijo base del backoffice. Raíz de todas las rutas admin y scope de cookies. */
export const ADMIN_PREFIX: '/admin' = adminRoutesConfig.prefix;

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
type RouteNode<P> = P extends { children: infer C extends Readonly<Record<string, unknown>> }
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
  node: { path: string; children?: Readonly<Record<string, { path: string; children?: unknown }>> },
  parentSegments: readonly string[] = [],
): RouteBuilder {
  const segments = [...parentSegments, node.path];
  const builder = r(joinPath(...segments));
  if (!node.children) return builder;
  const children: Record<string, RouteBuilder> = {};
  for (const [key, child] of Object.entries(node.children)) {
    children[key] = buildNode(
      child as { path: string; children?: Readonly<Record<string, { path: string }>> },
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
 * en un único árbol — todas las páginas viven directamente bajo `/admin`, así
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

export const ADMIN_ROUTES = deriveRoutes() as AdminRoutesShape;

// ----------------------------------------------------------------------------
// Derivados (public paths, home) — calculados desde el config, no a mano
// ----------------------------------------------------------------------------

/** Recolecta los paths marcados `public: true` en el config (login + hijos). */
function derivePublicPaths(): string[] {
  const paths: string[] = [];
  const visit = (
    node: { path: string; public?: boolean; children?: Readonly<Record<string, unknown>> },
    parentSegments: readonly string[],
  ) => {
    const segments = [...parentSegments, node.path];
    if (node.public) paths.push(joinPath(...segments));
    if (node.children) {
      for (const child of Object.values(node.children)) {
        visit(
          child as { path: string; public?: boolean; children?: Readonly<Record<string, unknown>> },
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

/** Paths accesibles sin sesión admin (consumido por el middleware). */
export const ADMIN_PUBLIC_PATHS: readonly string[] = derivePublicPaths();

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
 * @example adminUrl(ADMIN_ROUTES.login.recovery()) // → 'https://admin.trainingview.com/admin/login/recovery'
 */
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
