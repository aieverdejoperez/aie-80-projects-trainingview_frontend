import { ROUTES } from '@/lib/routes/gen';
// Nav configuration — drives the sidebar, command palette, breadcrumbs.
// Ported from trainingview-app/nav-config.jsx (Fase 2 migration).
//
// routing-002: los `route` salen SIEMPRE de los builders del registro
// (lib/routes/gen.ts). Cero strings de URL sueltos. Los `id` son identificadores
// internos (lookup de color/estado) y no son URLs — se mantienen estables.

import type { IconName } from '@/components/ui/icon';

export interface NavBadge {
  text: string;
  kind?: 'pro' | 'soft' | 'danger';
}

export interface NavLeaf {
  id: string;
  label: string;
  icon: IconName | string;
  route: string;
  rId?: string;
  badge?: string | NavBadge;
  soon?: boolean;
}

export interface NavItem extends NavLeaf {
  expandable?: boolean;
  children?: NavLeaf[];
}

export interface NavSection {
  section: string;
  color: 'primary' | 'training' | 'bussines';
  items: NavItem[];
}

export const NAV: NavSection[] = [
  {
    section: 'PRINCIPAL',
    color: 'primary',
    items: [
      {
        id: 'inicio',
        label: 'Inicio',
        icon: 'home',
        route: ROUTES.app.home(),
        rId: 'R007',
      },
      {
        id: 'feed',
        label: 'Feed Social',
        icon: 'users',
        route: ROUTES.app.feed(),
        rId: 'R009',
      },
      {
        id: 'mensajes',
        label: 'Mensajes',
        icon: 'message',
        route: ROUTES.app.messages(),
        rId: 'R010',
        badge: '3',
      },
    ],
  },
  {
    section: 'TRAINING',
    color: 'training',
    items: [
      {
        id: 'planning',
        label: 'Planning',
        icon: 'calendar',
        expandable: true,
        route: ROUTES.app.season(),
        children: [
          {
            id: 'programacion',
            label: 'Programación',
            icon: 'calendar',
            route: ROUTES.app.season.programming(),
            rId: 'R011',
          },
          {
            id: 'sesiones',
            label: 'Sesiones',
            icon: 'session',
            route: ROUTES.app.season.sessions(),
            rId: 'R012',
          },
          {
            id: 'temporadas',
            label: 'Planificación',
            icon: 'seasons',
            route: ROUTES.app.season.plan(),
            rId: 'R013',
          },
          {
            id: 'mis-coaches',
            label: 'Mis Coaches',
            icon: 'coach',
            route: ROUTES.app.season.myCoaches(),
            rId: 'R014',
          },
          {
            id: 'mi-equipo',
            label: 'Mi Equipo',
            icon: 'team',
            route: ROUTES.app.season.myTeam(),
            rId: 'R015',
          },
          {
            id: 'performance',
            label: 'Performance',
            icon: 'perf',
            route: ROUTES.app.season.performance(),
            rId: 'R016',
          },
          {
            id: 'biblioteca',
            label: 'Biblioteca',
            icon: 'library',
            // Transversal, no de temporada (Carles 2026-07-09): ruta top-level /library.
            route: ROUTES.app.library(),
            rId: 'R017',
          },
        ],
      },
      {
        id: 'monitoring',
        label: 'Monitoring',
        icon: 'monitor',
        expandable: true,
        route: ROUTES.app.monitoring.devices(),
        children: [
          {
            id: 'outdoor',
            label: 'Outdoor',
            icon: 'outdoor',
            route: ROUTES.app.monitoring.outdoor(),
            rId: 'R018',
          },
          {
            id: 'indoor',
            label: 'Indoor',
            icon: 'indoor',
            route: ROUTES.app.monitoring.indoor(),
            rId: 'R019',
          },
          {
            id: 'test',
            label: 'Test / Training',
            icon: 'test',
            route: ROUTES.app.monitoring.test(),
            rId: 'R020',
          },
          {
            id: 'dispositivos',
            label: 'Dispositivos',
            icon: 'device',
            route: ROUTES.app.monitoring.devices(),
            rId: 'R021',
          },
          {
            id: 'streaming',
            label: 'Streaming',
            icon: 'stream',
            route: ROUTES.app.monitoring.streaming(),
            rId: 'R022',
          },
        ],
      },
      {
        id: 'social-training',
        label: 'Social Training',
        icon: 'globe',
        expandable: true,
        route: ROUTES.app.socialTraining(),
        children: [
          {
            id: 'grupos',
            label: 'Grupos',
            icon: 'group',
            route: ROUTES.app.socialTraining.groups(),
            rId: 'R023',
          },
          {
            id: 'retos',
            label: 'Retos',
            icon: 'trophy',
            route: ROUTES.app.socialTraining.challenges(),
            rId: 'R024',
          },
          {
            id: 'rutas',
            label: 'Rutas',
            icon: 'route',
            route: ROUTES.app.socialTraining.routes(),
            rId: 'R025',
          },
          {
            id: 'eventos',
            label: 'Eventos',
            icon: 'event',
            route: ROUTES.app.socialTraining.events(),
            rId: 'R026',
          },
          {
            id: 'gamificacion',
            label: 'Gamificación',
            icon: 'game',
            route: ROUTES.app.socialTraining.gamification(),
            rId: 'R027',
          },
        ],
      },
    ],
  },
  {
    section: 'BUSSINES',
    color: 'bussines',
    items: [
      {
        id: 'negocio',
        label: 'Gestor Negocio',
        icon: 'briefcase',
        expandable: true,
        route: ROUTES.app.business(),
        badge: { text: 'PRO', kind: 'pro' },
        children: [
          {
            id: 'neg-dashboard',
            label: 'Dashboard',
            icon: 'dashboard',
            route: ROUTES.app.business.dashboard(),
            rId: 'R029',
          },
          {
            id: 'neg-clientes',
            label: 'Clientes',
            icon: 'client',
            route: ROUTES.app.business.clients(),
            rId: 'R030',
          },
          {
            id: 'neg-servicios',
            label: 'Servicios',
            icon: 'service',
            route: ROUTES.app.business.services(),
            rId: 'R031',
          },
          {
            id: 'neg-facturacion',
            label: 'Facturación',
            icon: 'bill',
            route: ROUTES.app.business.billing(),
            rId: 'R032',
          },
          {
            id: 'neg-reportes',
            label: 'Reportes',
            icon: 'report',
            route: ROUTES.app.business.reports(),
            rId: 'R034',
          },
          {
            id: 'neg-marketing',
            label: 'Marketing',
            icon: 'marketing',
            route: ROUTES.app.business.marketing(),
            rId: 'R035',
            soon: true,
          },
        ],
      },
      {
        id: 'train-link',
        label: 'Train-Link',
        icon: 'link',
        expandable: true,
        route: ROUTES.app.trainLink(),
        children: [
          {
            id: 'tl-network',
            label: 'Network',
            icon: 'network',
            route: ROUTES.app.trainLink.network(),
            rId: 'R036',
          },
          {
            id: 'tl-propuestas',
            label: 'Propuestas',
            icon: 'proposal',
            route: ROUTES.app.trainLink.proposals(),
            rId: 'R037',
          },
          {
            id: 'tl-contratos',
            label: 'Contratos',
            icon: 'contract',
            route: ROUTES.app.trainLink.contracts(),
            rId: 'R038',
          },
          {
            id: 'tl-pagos',
            label: 'Pagos',
            icon: 'pay',
            route: ROUTES.app.trainLink.payments(),
            rId: 'R039',
          },
          {
            id: 'tl-reviews',
            label: 'Reviews',
            icon: 'review',
            route: ROUTES.app.trainLink.reviews(),
            rId: 'R040',
          },
          {
            id: 'tl-config',
            label: 'Config',
            icon: 'cog',
            route: ROUTES.app.trainLink.config(),
            rId: 'R041',
          },
        ],
      },
      {
        id: 'marketplace',
        label: 'Marketplace',
        icon: 'bag',
        route: ROUTES.app.marketplace(),
        rId: 'Hub',
      },
    ],
  },
];

export const SETTINGS_NAV: NavLeaf[] = [
  {
    id: 'perfil',
    label: 'Perfil',
    icon: 'profile',
    route: ROUTES.app.settings.profile(),
    rId: 'R047',
  },
  {
    /**
     * Integraciones va SEGUNDA, justo detrás del perfil, y no enterrada entre suscripción
     * y preferencias como estaba. Aquí se conectan el reloj, el potenciómetro y las
     * plataformas de las que sale TODO el dato de entrenamiento: si esto no está
     * enchufado, media app no tiene nada que enseñar. Es lo primero que se toca al abrir
     * la cuenta y lo primero que se revisa cuando dejan de entrar actividades, así que
     * era el ajuste con más tráfico en el sitio menos visible de la lista.
     */
    id: 'integraciones',
    label: 'Integraciones',
    icon: 'plug',
    route: ROUTES.app.settings.integrations(),
    rId: 'R050',
  },
  {
    id: 'seguridad',
    label: 'Seguridad',
    icon: 'shield',
    route: ROUTES.app.settings.security(),
    rId: 'R24.C02',
  },
  {
    id: 'privacidad',
    label: 'Privacidad',
    icon: 'privacy',
    route: ROUTES.app.settings.privacy(),
    rId: 'R048',
  },
  {
    id: 'notificaciones',
    label: 'Notificaciones',
    icon: 'bell',
    route: ROUTES.app.settings.notifications(),
    rId: 'R049',
  },
  {
    id: 'suscripcion',
    label: 'Suscripción',
    icon: 'star',
    route: ROUTES.app.settings.subscription(),
    rId: 'R051',
  },
  {
    id: 'preferencias',
    label: 'Preferencias',
    icon: 'sliders',
    route: ROUTES.app.settings.preferences(),
    rId: 'R052',
  },
];

// Acentos DECORATIVOS del icono de cada entrada de menú. No tienen nada que ver con
// el deporte de una sesión: son variedad cromática de la propia navegacion. Hasta
// 2026-07 nueve de ellos tiraban de los tokens `--color-sport-*` (triathlon, running,
// yoga), que eran una paleta de DEPORTES duplicada y en contradicción con el color que
// sirve el catálogo. Al retirarla estos acentos pasan a los tokens semánticos del
// tema, que es lo que siempre fueron.
export const NAV_ICON_COLORS: Record<string, string> = {
  inicio: 'var(--color-primary-light)',
  feed: 'var(--color-info)',
  mensajes: 'var(--color-bussines)',
  planning: 'var(--color-primary-light)',
  calendario: 'var(--color-primary-light)',
  sesiones: 'var(--color-warn)',
  temporadas: 'var(--color-info)',
  'mis-coaches': 'var(--color-success)',
  'mi-equipo': 'var(--color-primary-light)',
  performance: 'var(--color-success)',
  biblioteca: 'var(--color-warn)',
  monitoring: 'var(--color-training)',
  outdoor: 'var(--color-success)',
  indoor: 'var(--color-warn)',
  test: 'var(--color-success)',
  dispositivos: 'var(--color-primary-light)',
  streaming: 'var(--color-bussines)',
  'social-training': 'var(--color-training)',
  grupos: 'var(--color-info)',
  retos: 'var(--color-warn)',
  rutas: 'var(--color-success)',
  eventos: 'var(--color-bussines)',
  gamificacion: 'var(--color-bussines)',
  negocio: 'var(--color-bussines)',
  'neg-dashboard': 'var(--color-primary-light)',
  'neg-clientes': 'var(--color-success)',
  'neg-servicios': 'var(--color-warn)',
  'neg-facturacion': 'var(--color-success)',
  'neg-reportes': 'var(--color-info)',
  'neg-marketing': 'var(--color-bussines)',
  'train-link': 'var(--color-bussines)',
  'tl-network': 'var(--color-info)',
  'tl-propuestas': 'var(--color-warn)',
  'tl-contratos': 'var(--color-success)',
  'tl-pagos': 'var(--color-info)',
  'tl-reviews': 'var(--color-warn)',
  'tl-config': 'var(--color-text-muted)',
  marketplace: 'var(--color-bussines)',
};

// Flat lookup: route → section + parent + leaf
export interface RouteInfo {
  section: NavSection;
  parent: NavItem | null;
  item: NavLeaf;
}

export const ROUTE_INDEX: Record<string, RouteInfo> = (() => {
  const idx: Record<string, RouteInfo> = {};
  for (const sec of NAV) {
    for (const it of sec.items) {
      idx[it.route] = { section: sec, parent: null, item: it };
      if (it.children) {
        for (const c of it.children) {
          idx[c.route] = { section: sec, parent: it, item: c };
        }
      }
    }
  }
  return idx;
})();

// Flat searchable list for Cmd+K
export interface SearchRoute extends NavLeaf {
  crumb: string;
}

export const SEARCH_ROUTES: SearchRoute[] = (() => {
  const out: SearchRoute[] = [];
  for (const sec of NAV) {
    for (const it of sec.items) {
      if (it.children) {
        for (const c of it.children)
          out.push({
            ...c,
            crumb: `${sec.section.toLowerCase()} / ${it.label}`,
          });
      } else {
        out.push({ ...it, crumb: sec.section.toLowerCase() });
      }
    }
  }
  for (const s of SETTINGS_NAV) out.push({ ...s, crumb: 'settings' });
  return out;
})();

export function buildCrumb(pathname: string): { crumb: string; title: string } {
  const info = ROUTE_INDEX[pathname];
  if (info) {
    const secLabel = info.section.section.charAt(0) + info.section.section.slice(1).toLowerCase();
    return {
      crumb: info.parent ? `${secLabel} · ${info.parent.label}` : secLabel,
      title: info.item.label,
    };
  }
  const setting = SETTINGS_NAV.find((s) => s.route === pathname);
  if (setting) return { crumb: 'Settings', title: setting.label };
  if (pathname === ROUTES.app.home()) return { crumb: 'Principal', title: 'Inicio' };
  return { crumb: 'App', title: '—' };
}
