// Admin sidebar navigation config — 22 secciones R025.C01–C22 + acceso/security agrupados.
// Cada item declara su permiso requerido (mostrar/ocultar UI). Server enforce es separate.

import { ADMIN_ROUTES } from '@/lib/admin/routes';
import type { IconName } from '@shared/ui';
import type { AdminPermission } from './types';

export interface AdminNavLeaf {
  id: string;
  label: string;
  route: string;
  icon: IconName;
  /** Permiso necesario para mostrar el link. Si null → siempre visible para admins. */
  requires?: AdminPermission | null;
  /** Figma frame / traceability metadata para tests y auditoría visual. */
  frame?: string;
}

// `sectionId` es la clave estable que resuelve la label de la sección vía el
// diccionario i18n (navDict.sections). `section` queda como fallback textual.
export type AdminNavSectionId = 'platform' | 'security' | 'product' | 'business';

export interface AdminNavSection {
  sectionId: AdminNavSectionId;
  section: string;
  color: 'platform' | 'product' | 'business' | 'system';
  items: AdminNavLeaf[];
}

export const ADMIN_NAV: AdminNavSection[] = [
  {
    sectionId: 'platform',
    section: 'PLATAFORMA',
    color: 'platform',
    items: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        route: ADMIN_ROUTES.dashboard(),
        icon: 'dashboard',
      },
      {
        id: 'users',
        label: 'Usuarios',
        route: ADMIN_ROUTES.users(),
        icon: 'users',
        requires: 'users.read',
      },
      {
        id: 'moderation',
        label: 'Moderación',
        route: ADMIN_ROUTES.moderation(),
        icon: 'review',
        requires: 'moderation.read',
      },
      {
        id: 'disputes',
        label: 'Disputas',
        route: ADMIN_ROUTES.disputes(),
        icon: 'contract',
        requires: 'disputes.read',
      },
    ],
  },
  {
    sectionId: 'security',
    section: 'SEGURIDAD & AUDITORÍA',
    color: 'platform',
    items: [
      {
        id: 'audit',
        label: 'Audit log',
        route: ADMIN_ROUTES.audit(),
        icon: 'report',
        requires: 'audit.read',
      },
      {
        id: 'security',
        label: 'Panel seguridad',
        route: ADMIN_ROUTES.security(),
        icon: 'privacy',
        requires: 'security.read',
      },
    ],
  },
  {
    sectionId: 'product',
    section: 'PRODUCTO',
    color: 'product',
    items: [
      {
        id: 'feature-flags',
        label: 'Feature flags',
        route: ADMIN_ROUTES.featureFlags(),
        icon: 'sliders',
        requires: 'feature_flags.read',
      },
      {
        id: 'dictionaries',
        label: 'Diccionarios',
        route: ADMIN_ROUTES.dictionaries(),
        icon: 'library',
        requires: 'dictionaries.read',
      },
      {
        id: 'sports',
        label: 'Deportes',
        route: ADMIN_ROUTES.sports(),
        icon: 'bookopen',
        requires: 'dictionaries.read',
        frame: 'TV-447',
      },
      {
        id: 'disciplines',
        label: 'Modalidades',
        route: ADMIN_ROUTES.disciplines(),
        icon: 'library',
        requires: 'dictionaries.read',
        frame: 'R25.C20',
      },
      {
        id: 'exercises',
        label: 'Ejercicios',
        route: ADMIN_ROUTES.exercises(),
        icon: 'library',
        requires: 'dictionaries.read',
        frame: 'R25.C21',
      },
      {
        id: 'siku',
        label: 'SIKU AI',
        route: ADMIN_ROUTES.siku(),
        icon: 'zap',
        requires: 'siku.read',
      },
      {
        id: 'themes',
        label: 'Themes',
        route: ADMIN_ROUTES.themes(),
        icon: 'palette',
        requires: 'themes.read',
      },
      {
        id: 'i18n',
        label: 'i18n',
        route: ADMIN_ROUTES.i18n(),
        icon: 'globe',
        requires: 'i18n.read',
      },
    ],
  },
  {
    sectionId: 'business',
    section: 'NEGOCIO',
    color: 'business',
    items: [
      {
        id: 'notifications',
        label: 'Notificaciones',
        route: ADMIN_ROUTES.notifications(),
        icon: 'bell',
        requires: 'notifications.read',
      },
      {
        id: 'billing',
        label: 'Billing',
        route: ADMIN_ROUTES.billing(),
        icon: 'pay',
        requires: 'billing.read',
      },
      {
        id: 'coupons',
        label: 'Cupones',
        route: ADMIN_ROUTES.coupons(),
        icon: 'star',
        requires: 'coupons.read',
      },
      {
        id: 'kyc',
        label: 'KYC / KYB',
        route: ADMIN_ROUTES.kyc(),
        icon: 'profile',
        requires: 'kyc.read',
      },
      {
        id: 'kb',
        label: 'Knowledge Base',
        route: ADMIN_ROUTES.kb(),
        icon: 'bookopen',
        requires: 'kb.read',
      },
      {
        id: 'tickets',
        label: 'Tickets',
        route: ADMIN_ROUTES.tickets(),
        icon: 'ticket',
        requires: 'tickets.read',
      },
      {
        id: 'events',
        label: 'Eventos',
        route: ADMIN_ROUTES.events(),
        icon: 'event',
        requires: 'events.read',
      },
      {
        id: 'tokens-mkt',
        label: 'Tokens · Marketplace',
        route: ADMIN_ROUTES.tokens(),
        icon: 'store',
        requires: 'tokens.read',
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
