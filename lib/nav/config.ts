// Nav configuration — drives the sidebar, command palette, breadcrumbs.
// Ported from trainingview-app/nav-config.jsx (Fase 2 migration).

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
      { id: 'inicio', label: 'Inicio', icon: 'home', route: '/inicio', rId: 'R007' },
      { id: 'feed', label: 'Feed Social', icon: 'users', route: '/feed', rId: 'R009' },
      {
        id: 'mensajes',
        label: 'Mensajes',
        icon: 'message',
        route: '/mensajes',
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
        route: '/planning',
        children: [
          {
            id: 'calendario',
            label: 'Calendario',
            icon: 'calendar',
            route: '/planning/calendario',
            rId: 'R011',
          },
          {
            id: 'sesiones',
            label: 'Sesiones',
            icon: 'session',
            route: '/planning/sesiones',
            rId: 'R012',
          },
          {
            id: 'temporadas',
            label: 'Temporadas',
            icon: 'seasons',
            route: '/planning/temporadas',
            rId: 'R013',
          },
          {
            id: 'mis-coaches',
            label: 'Mis Coaches',
            icon: 'coach',
            route: '/planning/mis-coaches',
            rId: 'R014',
          },
          {
            id: 'mi-equipo',
            label: 'Mi Equipo',
            icon: 'team',
            route: '/planning/mi-equipo',
            rId: 'R015',
          },
          {
            id: 'performance',
            label: 'Performance',
            icon: 'perf',
            route: '/planning/performance',
            rId: 'R016',
          },
          {
            id: 'biblioteca',
            label: 'Biblioteca',
            icon: 'library',
            route: '/planning/biblioteca',
            rId: 'R017',
          },
        ],
      },
      {
        id: 'monitoring',
        label: 'Monitoring',
        icon: 'monitor',
        expandable: true,
        route: '/monitoring',
        children: [
          {
            id: 'outdoor',
            label: 'Outdoor',
            icon: 'outdoor',
            route: '/monitoring/outdoor',
            rId: 'R018',
          },
          {
            id: 'indoor',
            label: 'Indoor',
            icon: 'indoor',
            route: '/monitoring/indoor',
            rId: 'R019',
          },
          {
            id: 'test',
            label: 'Test / Training',
            icon: 'test',
            route: '/monitoring/test',
            rId: 'R020',
          },
          {
            id: 'dispositivos',
            label: 'Dispositivos',
            icon: 'device',
            route: '/monitoring/dispositivos',
            rId: 'R021',
          },
          {
            id: 'streaming',
            label: 'Streaming',
            icon: 'stream',
            route: '/monitoring/streaming',
            rId: 'R022',
          },
        ],
      },
      {
        id: 'social-training',
        label: 'Social Training',
        icon: 'globe',
        expandable: true,
        route: '/social-training',
        children: [
          {
            id: 'grupos',
            label: 'Grupos',
            icon: 'group',
            route: '/social-training/grupos',
            rId: 'R023',
          },
          {
            id: 'retos',
            label: 'Retos',
            icon: 'trophy',
            route: '/social-training/retos',
            rId: 'R024',
          },
          {
            id: 'rutas',
            label: 'Rutas',
            icon: 'route',
            route: '/social-training/rutas',
            rId: 'R025',
          },
          {
            id: 'eventos',
            label: 'Eventos',
            icon: 'event',
            route: '/social-training/eventos',
            rId: 'R026',
          },
          {
            id: 'gamificacion',
            label: 'Gamificación',
            icon: 'game',
            route: '/social-training/gamificacion',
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
        route: '/negocio',
        badge: { text: 'PRO', kind: 'pro' },
        children: [
          {
            id: 'neg-dashboard',
            label: 'Dashboard',
            icon: 'dashboard',
            route: '/negocio/dashboard',
            rId: 'R029',
          },
          {
            id: 'neg-clientes',
            label: 'Clientes',
            icon: 'client',
            route: '/negocio/clientes',
            rId: 'R030',
          },
          {
            id: 'neg-servicios',
            label: 'Servicios',
            icon: 'service',
            route: '/negocio/servicios',
            rId: 'R031',
          },
          {
            id: 'neg-facturacion',
            label: 'Facturación',
            icon: 'bill',
            route: '/negocio/facturacion',
            rId: 'R032',
          },
          {
            id: 'neg-reportes',
            label: 'Reportes',
            icon: 'report',
            route: '/negocio/reportes',
            rId: 'R034',
          },
          {
            id: 'neg-marketing',
            label: 'Marketing',
            icon: 'marketing',
            route: '/negocio/marketing',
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
        route: '/train-link',
        children: [
          {
            id: 'tl-network',
            label: 'Network',
            icon: 'network',
            route: '/train-link/network',
            rId: 'R036',
          },
          {
            id: 'tl-propuestas',
            label: 'Propuestas',
            icon: 'proposal',
            route: '/train-link/propuestas',
            rId: 'R037',
          },
          {
            id: 'tl-contratos',
            label: 'Contratos',
            icon: 'contract',
            route: '/train-link/contratos',
            rId: 'R038',
          },
          { id: 'tl-pagos', label: 'Pagos', icon: 'pay', route: '/train-link/pagos', rId: 'R039' },
          {
            id: 'tl-reviews',
            label: 'Reviews',
            icon: 'review',
            route: '/train-link/reviews',
            rId: 'R040',
          },
          {
            id: 'tl-config',
            label: 'Config',
            icon: 'cog',
            route: '/train-link/config',
            rId: 'R041',
          },
        ],
      },
      { id: 'marketplace', label: 'Marketplace', icon: 'bag', route: '/marketplace', rId: 'Hub' },
    ],
  },
];

export const SETTINGS_NAV: NavLeaf[] = [
  { id: 'perfil', label: 'Perfil', icon: 'profile', route: '/settings/perfil', rId: 'R047' },
  {
    id: 'seguridad',
    label: 'Seguridad',
    icon: 'shield',
    route: '/settings/seguridad',
    rId: 'R24.C02',
  },
  {
    id: 'privacidad',
    label: 'Privacidad',
    icon: 'privacy',
    route: '/settings/privacidad',
    rId: 'R048',
  },
  {
    id: 'notificaciones',
    label: 'Notificaciones',
    icon: 'bell',
    route: '/settings/notificaciones',
    rId: 'R049',
  },
  {
    id: 'integraciones',
    label: 'Integraciones',
    icon: 'plug',
    route: '/settings/integraciones',
    rId: 'R050',
  },
  {
    id: 'suscripcion',
    label: 'Suscripción',
    icon: 'star',
    route: '/settings/suscripcion',
    rId: 'R051',
  },
  {
    id: 'preferencias',
    label: 'Preferencias',
    icon: 'sliders',
    route: '/settings/preferencias',
    rId: 'R052',
  },
];

export const NAV_ICON_COLORS: Record<string, string> = {
  inicio: 'var(--color-primary-light)',
  feed: 'var(--color-info)',
  mensajes: 'var(--color-bussines)',
  planning: 'var(--color-primary-light)',
  calendario: 'var(--color-primary-light)',
  sesiones: 'var(--color-warn)',
  temporadas: 'var(--color-sport-triathlon)',
  'mis-coaches': 'var(--color-success)',
  'mi-equipo': 'var(--color-primary-light)',
  performance: 'var(--color-sport-running)',
  biblioteca: 'var(--color-warn)',
  monitoring: 'var(--color-training)',
  outdoor: 'var(--color-success)',
  indoor: 'var(--color-warn)',
  test: 'var(--color-sport-running)',
  dispositivos: 'var(--color-primary-light)',
  streaming: 'var(--color-sport-yoga)',
  'social-training': 'var(--color-training)',
  grupos: 'var(--color-info)',
  retos: 'var(--color-warn)',
  rutas: 'var(--color-success)',
  eventos: 'var(--color-sport-yoga)',
  gamificacion: 'var(--color-bussines)',
  negocio: 'var(--color-bussines)',
  'neg-dashboard': 'var(--color-primary-light)',
  'neg-clientes': 'var(--color-success)',
  'neg-servicios': 'var(--color-warn)',
  'neg-facturacion': 'var(--color-sport-running)',
  'neg-reportes': 'var(--color-sport-triathlon)',
  'neg-marketing': 'var(--color-sport-yoga)',
  'train-link': 'var(--color-bussines)',
  'tl-network': 'var(--color-info)',
  'tl-propuestas': 'var(--color-warn)',
  'tl-contratos': 'var(--color-success)',
  'tl-pagos': 'var(--color-sport-triathlon)',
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
          out.push({ ...c, crumb: `${sec.section.toLowerCase()} / ${it.label}` });
      } else {
        out.push({ ...it, crumb: sec.section.toLowerCase() });
      }
    }
  }
  for (const s of SETTINGS_NAV) out.push({ ...s, crumb: 'settings' });
  return out;
})();

export function buildCrumb(pathname: string): { crumb: string; title: string } {
  if (pathname.startsWith('/perfil/')) return { crumb: 'App', title: 'Perfil Social' };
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
  if (pathname === '/inicio') return { crumb: 'Principal', title: 'Inicio' };
  return { crumb: 'App', title: '—' };
}
