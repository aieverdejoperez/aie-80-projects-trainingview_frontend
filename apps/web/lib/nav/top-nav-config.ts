import type { IconName } from '@/components/ui/icon';
import type { UserRole } from '@/features/auth/api/contracts';
import { SUPPORTED_LOCALES } from '@/lib/i18n/locales';
import { ROUTES } from '@/lib/routes/gen';

// Modelo de navegación SUPERIOR (top-nav + sub-nav contextual) — rediseño Figma
// R007 (node 11407:811). Reemplaza el Sidebar izquierdo legacy por una barra
// superior con sub-navegación horizontal por sección.
//
// routing-002: todas las rutas salen de los builders del registro (ROUTES.*).
// Cero URLs sueltas. Los `id` son identificadores internos estables (no URLs).
//
// La app es role-aware: el usuario alterna entre modos Deportista / Entrenador /
// Empresa con el selector de rol del top-nav; cada modo expone su set de
// secciones (RN-02-034 — al cambiar de contexto se re-renderiza la nav).

export type NavRole = 'deportista' | 'entrenador' | 'empresa';

export const NAV_ROLE_LABEL: Record<NavRole, string> = {
  deportista: 'Deportista',
  entrenador: 'Entrenador',
  empresa: 'Empresa',
};

export interface TopSubItem {
  id: string;
  label: string;
  route: string;
  /** Icono del sub-item (Figma muestra icono + etiqueta en cada uno). */
  icon: IconName;
  /** Inserta un divisor vertical ANTES de este item (separa grupos). */
  dividerBefore?: boolean;
}

export interface TopNavSection {
  id: string;
  label: string;
  icon: IconName;
  /** Ruta de aterrizaje al pulsar la sección en la barra primaria. */
  route: string;
  /** Sub-navegación contextual (segunda fila). Sin `sub` ⇒ no hay segunda fila. */
  sub?: TopSubItem[];
  /** Roles que ven esta sección. */
  roles: NavRole[];
}

const ALL_ROLES: NavRole[] = ['deportista', 'entrenador', 'empresa'];

// Secciones primarias del top-nav. Orden y etiquetas fieles a Figma R007
// (Inicio · Atletas · Calendario · Mensajes · Negocio · Marketplace para el modo
// Entrenador); el modo Deportista sustituye "Atletas"/"Negocio" por "Social".
export const TOP_NAV: TopNavSection[] = [
  {
    id: 'inicio',
    label: 'Inicio',
    icon: 'home',
    route: ROUTES.app.home(),
    roles: ALL_ROLES,
  },
  {
    id: 'mi-equipo',
    label: 'Teams',
    icon: 'team',
    route: ROUTES.app.myTeam(),
    roles: ALL_ROLES,
  },
  {
    id: 'social-training',
    label: 'Social',
    icon: 'globe',
    route: ROUTES.app.socialTraining(),
    roles: ['deportista'],
    sub: [
      {
        // EL MURO ES LA RAIZ, y aun asi lleva entrada propia en el sub-menu: sin
        // ella no hay forma de VOLVER al muro desde Grupos o Retos salvo pulsando
        // «Social» arriba, que no se lee como «volver al muro».
        id: 'soc-muro',
        label: 'Mi muro',
        route: ROUTES.app.socialTraining(),
        icon: 'users',
      },
      {
        // «Descubrir» baja de la raiz: es una accion puntual, no lo que se mira a
        // diario. Sin esta entrada quedaria inalcanzable desde la interfaz.
        id: 'soc-descubrir',
        label: 'Descubrir',
        route: ROUTES.app.socialTraining.discover(),
        icon: 'search',
      },
      {
        id: 'soc-grupos',
        label: 'Grupos',
        route: ROUTES.app.socialTraining.groups(),
        icon: 'group',
      },
      {
        id: 'soc-retos',
        label: 'Retos',
        route: ROUTES.app.socialTraining.challenges(),
        icon: 'trophy',
      },
      {
        id: 'soc-rutas',
        label: 'Rutas',
        route: ROUTES.app.socialTraining.routes(),
        icon: 'route',
      },
      {
        id: 'soc-eventos',
        label: 'Eventos',
        route: ROUTES.app.socialTraining.events(),
        icon: 'event',
      },
      {
        id: 'soc-gamificacion',
        label: 'Gamificación',
        route: ROUTES.app.socialTraining.gamification(),
        icon: 'game',
      },
    ],
  },
  {
    id: 'atletas',
    label: 'Atletas',
    icon: 'team',
    route: ROUTES.app.athletes(),
    roles: ['entrenador', 'empresa'],
    // Sub-nav fiel a Figma R007: Todos · Grupos · Solicitudes · Rendimiento.
    sub: [
      {
        id: 'atl-todos',
        label: 'Todos',
        route: ROUTES.app.athletes(),
        icon: 'team',
      },
      {
        id: 'atl-grupos',
        label: 'Grupos',
        route: ROUTES.app.athletes.groups(),
        icon: 'group',
      },
      {
        id: 'atl-solicitudes',
        label: 'Solicitudes',
        route: ROUTES.app.athletes.requests(),
        icon: 'bell',
      },
      {
        id: 'atl-rendimiento',
        label: 'Rendimiento',
        route: ROUTES.app.athletes.performance(),
        icon: 'perf',
      },
    ],
  },
  {
    id: 'calendario',
    // Etiqueta del top-nav: "Temporada" (cambio pedido por Carles — arriba se llama
    // "Temporada"). El área de rutas se renombró /planning→/season (singular); la
    // carpeta de feature `features/planning/` se mantiene a propósito.
    //
    // Las rutas de esta sección son TEMPLATES con el token `[seasonSlug]`
    // (ROUTES.app.season.bySeason.*): la TEMPORADA vertebra la sección
    // (/season/<slug>/…). El TopNav interpola el slug de la activa al renderizar
    // (withSeasonSlug); los matchers de abajo entienden el token.
    label: 'Temporada',
    icon: 'calendar',
    route: ROUTES.app.season.bySeason.programming(),
    // EL ENTRENADOR TAMBIEN VE TEMPORADA. Estaba en `['deportista', 'empresa']`, asi
    // que en modo Entrenador la entrada DESAPARECIA del menu y no habia forma de llegar
    // a `/season/<slug>/...` pulsando nada — justo la seccion donde un entrenador
    // trabaja: programacion, plan, sesiones y rendimiento de sus atletas.
    //
    // No es una decision de producto que se tome aqui: el comentario de cabecera de
    // este mismo fichero YA declara el orden de Figma R007 para el modo Entrenador como
    // «Inicio · Atletas · Calendario · Mensajes · Negocio · Marketplace», y `calendario`
    // es el `id` de esta seccion. El codigo contradecia a su propia especificacion.
    roles: ALL_ROLES,
    // Sub-nav fiel a Figma (16884:10673): icono + etiqueta, grupos separados por
    // divisor — Calendario·Planificación·Sesión │ Teams·Personal │ Performance.
    //
    // "Privacidad" ya NO está aquí. Esta fila son SITIOS DONDE SE TRABAJA, y se recorre
    // varias veces al día; la privacidad de una temporada es una PROPIEDAD suya que se
    // revisa de uvas a peras (antes de compartir, o para comprobar que nada quedó
    // público sin querer). Ocupando un hueco fijo entre Planificación y Sesión estorbaba
    // el camino diario y además rompía la agrupación del Figma. Vive ahora en el menú
    // "…" de cada temporada en /season/seasons, junto a editar, duplicar y borrar, que
    // es donde están el resto de propiedades de una temporada. La RUTA no cambia:
    // /season/[slug]/privacy sigue existiendo y los enlaces guardados siguen valiendo.
    // (Biblioteca se promovió a SECCIÓN PRIMARIA — petición Carles 2026-07-07: la quiere
    // en la barra superior a la derecha de Temporada, no dentro del sub-nav.)
    // ("Temporada"→"Planificación" en el sub-item: el board dentro de una temporada
    // es su PLANIFICACIÓN — doctrina Temporada≠Planificación, Carles 2026-07-09.)
    sub: [
      {
        id: 'programacion',
        label: 'Programación',
        route: ROUTES.app.season.bySeason.programming(),
        icon: 'seasons',
      },
      {
        id: 'planificacion',
        label: 'Planificación',
        route: ROUTES.app.season.bySeason.plan(),
        icon: 'calendar',
      },
      {
        id: 'performance',
        label: 'Performance',
        route: ROUTES.app.season.bySeason.performance(),
        icon: 'perf',
        dividerBefore: true,
      },
      {
        id: 'privacidad',
        label: 'Privacidad',
        route: ROUTES.app.season.bySeason.privacy(),
        icon: 'privacy',
        dividerBefore: true,
      },
    ],
  },
  {
    // Biblioteca como SECCIÓN PRIMARIA (petición Carles 2026-07-07), a la derecha de
    // Temporada. Página única sin sub-nav. Es TRANSVERSAL, NO de una temporada
    // (Carles 2026-07-09): ruta top-level /library (sin [seasonSlug]); las viejas
    // /season/*/library redirigen aquí. En /library resalta la sección Biblioteca.
    id: 'biblioteca',
    label: 'Biblioteca',
    icon: 'library',
    route: ROUTES.app.library(),
    roles: ALL_ROLES,
  },
  {
    id: 'mensajes',
    label: 'Mensajes',
    icon: 'message',
    route: ROUTES.app.messages(),
    roles: ALL_ROLES,
    // Sub-nav fiel a Figma R007: las pestañas navegan a páginas hijas
    // para los diferentes filtros de la bandeja.
    sub: [
      {
        id: 'msg-todos',
        label: 'Todos',
        route: ROUTES.app.messages(),
        icon: 'message',
      },
      {
        id: 'msg-equipos',
        label: 'Equipos',
        route: ROUTES.app.messages.groups(),
        icon: 'team',
      },
      {
        id: 'msg-atletas',
        label: 'Atletas',
        route: ROUTES.app.messages.athletes(),
        icon: 'profile',
      },
      {
        id: 'msg-archivados',
        label: 'Archivados',
        route: ROUTES.app.messages.archived(),
        icon: 'library',
      },
    ],
  },
  {
    id: 'negocio',
    label: 'Negocio',
    icon: 'briefcase',
    route: ROUTES.app.business.dashboard(),
    roles: ['entrenador', 'empresa'],
    // Sub-nav fiel a Figma R007: Resumen · Clientes · Facturación · Servicios ·
    // Informes (mismas rutas existentes; solo cambian etiquetas y orden).
    sub: [
      {
        id: 'neg-resumen',
        label: 'Resumen',
        route: ROUTES.app.business.dashboard(),
        icon: 'dashboard',
      },
      {
        id: 'neg-clientes',
        label: 'Clientes',
        route: ROUTES.app.business.clients(),
        icon: 'client',
      },
      {
        id: 'neg-facturacion',
        label: 'Facturación',
        route: ROUTES.app.business.billing(),
        icon: 'bill',
      },
      {
        id: 'neg-servicios',
        label: 'Servicios',
        route: ROUTES.app.business.services(),
        icon: 'service',
      },
      {
        id: 'neg-informes',
        label: 'Informes',
        route: ROUTES.app.business.reports(),
        icon: 'report',
      },
    ],
  },
  {
    id: 'marketplace',
    label: 'Marketplace',
    icon: 'bag',
    route: ROUTES.app.marketplace(),
    roles: ALL_ROLES,
    // Sub-nav fiel a Figma R007: Descubrir · Centros · Actividades · Eventos ·
    // Mis compras. Base `/marketplace` = "Descubrir".
    sub: [
      {
        id: 'mkt-descubrir',
        label: 'Descubrir',
        route: ROUTES.app.marketplace(),
        icon: 'search',
      },
      {
        id: 'mkt-centros',
        label: 'Centros',
        route: ROUTES.app.marketplace.centers(),
        icon: 'store',
      },
      {
        id: 'mkt-actividades',
        label: 'Actividades',
        route: ROUTES.app.marketplace.activities(),
        icon: 'monitor',
      },
      {
        id: 'mkt-eventos',
        label: 'Eventos',
        route: ROUTES.app.marketplace.events(),
        icon: 'event',
      },
      {
        id: 'mkt-compras',
        label: 'Mis compras',
        route: ROUTES.app.marketplace.purchases(),
        icon: 'bag',
      },
    ],
  },
];

/** Mapea el rol canónico del backend (UserRole) al modo de navegación. */
export function navRoleFromUserRole(role?: UserRole | null): NavRole {
  switch (role) {
    case 'coach':
    case 'health_professional':
      return 'entrenador';
    case 'business_owner':
    case 'org_admin':
    case 'event_manager':
    case 'marketing_manager':
    case 'hr_recruiter':
      return 'empresa';
    default:
      return 'deportista';
  }
}

/** Secciones primarias visibles para un modo de navegación. */
export function topNavForRole(role: NavRole): TopNavSection[] {
  return TOP_NAV.filter((s) => s.roles.includes(role));
}

/**
 * Resuelve la sección activa a partir del pathname: hace match contra la ruta de
 * la sección o de cualquiera de sus sub-items; gana el match más específico
 * (ruta más larga). Devuelve null si ninguna sección coincide.
 */
/** Quita el prefijo de locale del pathname (/es/home → /home) para comparar con
 * las rutas del registro, que se generan SIN locale (withLocale(path) sin arg). */
function stripLocale(pathname: string): string {
  const seg = pathname.split('/')[1] ?? '';
  if (seg && (SUPPORTED_LOCALES as readonly string[]).includes(seg)) {
    const rest = pathname.slice(seg.length + 1);
    return rest === '' ? '/' : rest;
  }
  return pathname;
}

/**
 * Match de un path (sin locale) contra una ruta del registro. Las rutas de la
 * sección Temporada son templates con el token `[seasonSlug]`: ese segmento
 * matchea cualquier valor, y además se acepta la variante legacy SIN slug
 * (/season/calendar) para que la sección quede activa durante el puente.
 */
function pathMatchesRoute(p: string, route: string): boolean {
  const candidates = route.includes('[') ? [route, route.replace(/\/\[[^\]]+\]/, '')] : [route];
  for (const cand of candidates) {
    if (cand.includes('[')) {
      const routeSegs = cand.split('/').filter(Boolean);
      const pathSegs = p.split('/').filter(Boolean);
      if (
        pathSegs.length >= routeSegs.length &&
        routeSegs.every((seg, i) => seg.startsWith('[') || seg === pathSegs[i])
      ) {
        return true;
      }
    } else if (p === cand || p.startsWith(`${cand}/`)) {
      return true;
    }
  }
  return false;
}

export function resolveActiveSection(
  pathname: string,
  sections: TopNavSection[],
): TopNavSection | null {
  const p = stripLocale(pathname);
  let best: { section: TopNavSection; len: number } | null = null;
  for (const section of sections) {
    const routes = [section.route, ...(section.sub?.map((s) => s.route) ?? [])];
    for (const r of routes) {
      if (pathMatchesRoute(p, r) && (!best || r.length > best.len)) {
        best = { section, len: r.length };
      }
    }
  }
  return best?.section ?? null;
}

/** True si la ruta de un item está activa para el pathname dado (token-aware). */
export function isRouteActive(pathname: string, route: string): boolean {
  return pathMatchesRoute(stripLocale(pathname), route);
}

/**
 * Id del sub-item activo. NO vale `isRouteActive` por item: ese hace match por PREFIJO,
 * que es lo correcto para la sección primaria —«Atletas» tiene que seguir encendida
 * dentro de sus hijas— pero en la sub-navegación enciende también al padre, porque la
 * ruta del padre es prefijo de la de sus hijas. Resultado observado: «Todos» y «Grupos»
 * marcados a la vez, y el usuario sin saber dónde está.
 *
 * Gana el match MÁS ESPECÍFICO (la ruta más larga), igual que hace
 * `resolveActiveSection` entre secciones. Devuelve `null` si no casa ninguno.
 */
export function resolveActiveSubItemId(
  pathname: string,
  items: readonly { id: string; route: string }[],
): string | null {
  const p = stripLocale(pathname);
  let best: { id: string; len: number } | null = null;
  for (const item of items) {
    if (!pathMatchesRoute(p, item.route)) continue;
    const len = item.route.length;
    if (!best || len > best.len) best = { id: item.id, len };
  }
  return best?.id ?? null;
}
