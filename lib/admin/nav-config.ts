// Admin sidebar navigation config — 19 secciones R025.C01–C19 + acceso/security agrupados.
// Cada item declara su permiso requerido (mostrar/ocultar UI). Server enforce es separate.

import type { IconName } from '@/components/ui/icon';
import type { AdminPermission } from './types';

export interface AdminNavLeaf {
  id: string;
  label: string;
  route: string;
  icon: IconName;
  /** Permiso necesario para mostrar el link. Si null → siempre visible para admins. */
  requires?: AdminPermission | null;
  frame?: string; // R25.C0NN — para Excel/registry
}

export interface AdminNavSection {
  section: string;
  color: 'platform' | 'product' | 'business' | 'system';
  items: AdminNavLeaf[];
}

export const ADMIN_NAV: AdminNavSection[] = [
  {
    section: 'PLATAFORMA',
    color: 'platform',
    items: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        route: '/admin/dashboard',
        icon: 'dashboard',
        frame: 'R25.C01',
      },
      {
        id: 'users',
        label: 'Usuarios',
        route: '/admin/users',
        icon: 'users',
        requires: 'users.read',
        frame: 'R25.C02',
      },
      {
        id: 'moderation',
        label: 'Moderación',
        route: '/admin/moderation',
        icon: 'review',
        requires: 'moderation.read',
        frame: 'R25.C03',
      },
      {
        id: 'disputes',
        label: 'Disputas',
        route: '/admin/disputes',
        icon: 'contract',
        requires: 'disputes.read',
        frame: 'R25.C04',
      },
    ],
  },
  {
    section: 'SEGURIDAD & AUDITORÍA',
    color: 'platform',
    items: [
      {
        id: 'audit',
        label: 'Audit log',
        route: '/admin/audit',
        icon: 'report',
        requires: 'audit.read',
        frame: 'R25.C05',
      },
      {
        id: 'security',
        label: 'Panel seguridad',
        route: '/admin/security',
        icon: 'privacy',
        requires: 'security.read',
        frame: 'R25.C06',
      },
    ],
  },
  {
    section: 'PRODUCTO',
    color: 'product',
    items: [
      {
        id: 'feature-flags',
        label: 'Feature flags',
        route: '/admin/feature-flags',
        icon: 'sliders',
        requires: 'feature_flags.read',
        frame: 'R25.C07',
      },
      {
        id: 'dictionaries',
        label: 'Diccionarios',
        route: '/admin/dictionaries',
        icon: 'library',
        requires: 'dictionaries.read',
        frame: 'R25.C08',
      },
      {
        id: 'siku',
        label: 'SIKU AI',
        route: '/admin/siku',
        icon: 'zap',
        requires: 'siku.read',
        frame: 'R25.C09',
      },
      {
        id: 'themes',
        label: 'Themes',
        route: '/admin/themes',
        icon: 'palette',
        requires: 'themes.read',
        frame: 'R25.C10',
      },
      {
        id: 'i18n',
        label: 'i18n',
        route: '/admin/i18n',
        icon: 'globe',
        requires: 'i18n.read',
        frame: 'R25.C11',
      },
    ],
  },
  {
    section: 'NEGOCIO',
    color: 'business',
    items: [
      {
        id: 'notifications',
        label: 'Notificaciones',
        route: '/admin/notifications',
        icon: 'bell',
        requires: 'notifications.read',
        frame: 'R25.C12',
      },
      {
        id: 'billing',
        label: 'Billing',
        route: '/admin/billing',
        icon: 'pay',
        requires: 'billing.read',
        frame: 'R25.C13',
      },
      {
        id: 'coupons',
        label: 'Cupones',
        route: '/admin/coupons',
        icon: 'star',
        requires: 'coupons.read',
        frame: 'R25.C14',
      },
      {
        id: 'kyc',
        label: 'KYC / KYB',
        route: '/admin/kyc',
        icon: 'profile',
        requires: 'kyc.read',
        frame: 'R25.C15',
      },
      {
        id: 'kb',
        label: 'Knowledge Base',
        route: '/admin/kb',
        icon: 'bookopen',
        requires: 'kb.read',
        frame: 'R25.C16',
      },
      {
        id: 'tickets',
        label: 'Tickets',
        route: '/admin/tickets',
        icon: 'ticket',
        requires: 'tickets.read',
        frame: 'R25.C17',
      },
      {
        id: 'events',
        label: 'Eventos',
        route: '/admin/events',
        icon: 'event',
        requires: 'events.read',
        frame: 'R25.C18',
      },
      {
        id: 'tokens-mkt',
        label: 'Tokens · Marketplace',
        route: '/admin/tokens',
        icon: 'store',
        requires: 'tokens.read',
        frame: 'R25.C19',
      },
    ],
  },
];

export const ADMIN_SECTION_COLORS: Record<AdminNavSection['color'], string> = {
  platform: 'var(--color-primary)',
  product: 'var(--color-accent)',
  business: 'var(--color-primary-light)',
  system: 'var(--color-text-muted)',
};
