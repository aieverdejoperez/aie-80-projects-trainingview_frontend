import type { IconName } from '@/components/ui/icon';
import type { UserRole } from '@/features/auth/api/contracts';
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
    id: 'atletas',
    label: 'Atletas',
    icon: 'team',
    route: ROUTES.app.planning.myTeam(),
    roles: ['entrenador', 'empresa'],
    sub: [
      { id: 'mi-equipo', label: 'Mi equipo', route: ROUTES.app.planning.myTeam(), icon: 'team' },
      {
        id: 'mis-coaches',
        label: 'Mis coaches',
        route: ROUTES.app.planning.myCoaches(),
        icon: 'coach',
      },
      { id: 'network', label: 'Network', route: ROUTES.app.trainLink.network(), icon: 'network' },
    ],
  },
  {
    id: 'social',
    label: 'Social',
    icon: 'users',
    route: ROUTES.app.feed(),
    roles: ['deportista'],
    sub: [
      { id: 'feed', label: 'Feed', route: ROUTES.app.feed(), icon: 'users' },
      { id: 'grupos', label: 'Grupos', route: ROUTES.app.socialTraining.groups(), icon: 'group' },
      {
        id: 'retos',
        label: 'Retos',
        route: ROUTES.app.socialTraining.challenges(),
        icon: 'trophy',
      },
      { id: 'rutas', label: 'Rutas', route: ROUTES.app.socialTraining.routes(), icon: 'route' },
      { id: 'eventos', label: 'Eventos', route: ROUTES.app.socialTraining.events(), icon: 'event' },
    ],
  },
  {
    id: 'calendario',
    label: 'Calendario',
    icon: 'calendar',
    route: ROUTES.app.planning.calendar(),
    roles: ALL_ROLES,
    // Sub-nav fiel a Figma (16884:10673): icono + etiqueta, 3 grupos separados por
    // divisor — Calendario·Temporada·Sesión │ Teams·Personal │ Performance·Biblioteca.
    sub: [
      {
        id: 'calendario',
        label: 'Calendario',
        route: ROUTES.app.planning.calendar(),
        icon: 'calendar',
      },
      {
        id: 'temporada',
        label: 'Temporada',
        route: ROUTES.app.planning.seasons(),
        icon: 'seasons',
      },
      { id: 'sesion', label: 'Sesión', route: ROUTES.app.planning.sessions(), icon: 'session' },
      {
        id: 'teams',
        label: 'Teams',
        route: ROUTES.app.planning.myTeam(),
        icon: 'team',
        dividerBefore: true,
      },
      {
        id: 'personal',
        label: 'Personal',
        route: ROUTES.app.planning.myCoaches(),
        icon: 'profile',
      },
      {
        id: 'performance',
        label: 'Performance',
        route: ROUTES.app.planning.performance(),
        icon: 'perf',
        dividerBefore: true,
      },
      {
        id: 'biblioteca',
        label: 'Biblioteca',
        route: ROUTES.app.planning.library(),
        icon: 'library',
      },
    ],
  },
  {
    id: 'mensajes',
    label: 'Mensajes',
    icon: 'message',
    route: ROUTES.app.messages(),
    roles: ALL_ROLES,
  },
  {
    id: 'negocio',
    label: 'Negocio',
    icon: 'briefcase',
    route: ROUTES.app.business.dashboard(),
    roles: ['entrenador', 'empresa'],
    sub: [
      {
        id: 'neg-dashboard',
        label: 'Dashboard',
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
        id: 'neg-servicios',
        label: 'Servicios',
        route: ROUTES.app.business.services(),
        icon: 'service',
      },
      {
        id: 'neg-facturacion',
        label: 'Facturación',
        route: ROUTES.app.business.billing(),
        icon: 'bill',
      },
      {
        id: 'neg-reportes',
        label: 'Reportes',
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
export function resolveActiveSection(
  pathname: string,
  sections: TopNavSection[],
): TopNavSection | null {
  let best: { section: TopNavSection; len: number } | null = null;
  for (const section of sections) {
    const routes = [section.route, ...(section.sub?.map((s) => s.route) ?? [])];
    for (const r of routes) {
      if ((pathname === r || pathname.startsWith(`${r}/`)) && (!best || r.length > best.len)) {
        best = { section, len: r.length };
      }
    }
  }
  return best?.section ?? null;
}

/** True si la ruta de un item está activa para el pathname dado. */
export function isRouteActive(pathname: string, route: string): boolean {
  return pathname === route || pathname.startsWith(`${route}/`);
}
