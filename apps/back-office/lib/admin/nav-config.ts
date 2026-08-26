// Admin sidebar navigation config — 19 secciones R025.C01–C19 + acceso/security agrupados.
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
  children?: AdminNavLeaf[];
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
        label: 'Panel de control',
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
      /*
			{
				id: "moderation",
				label: "Moderación",
				route: ADMIN_ROUTES.moderation(),
				icon: "review",
				requires: "moderation.read",
			},
			{
				id: "disputes",
				label: "Disputas",
				route: ADMIN_ROUTES.disputes(),
				icon: "contract",
				requires: "disputes.read",
			},
			*/
    ],
  },
  {
    sectionId: 'security',
    section: 'SEGURIDAD & AUDITORÍA',
    color: 'platform',
    items: [
      {
        id: 'audit',
        label: 'Logs',
        route: ADMIN_ROUTES.audit(),
        icon: 'report',
        requires: 'audit.read',
      },
      {
        id: 'identity-access',
        label: 'Roles y permisos',
        route: ADMIN_ROUTES.identityAccess(),
        icon: 'shield',
        requires: 'admins.read',
      },
    ],
  },
  {
    sectionId: 'product',
    section: 'PRODUCTO',
    color: 'product',
    items: [
      {
        id: 'sports-catalog',
        label: 'Catálogo de actividades',
        route: ADMIN_ROUTES.sportsCatalog(),
        icon: 'trophy',
      },
      {
        id: 'siku',
        label: 'SIKU AI',
        route: ADMIN_ROUTES.siku(),
        icon: 'zap',
        requires: 'siku.read',
      },
      {
        id: 'faqs',
        label: 'Preguntas frecuentes (FAQ)',
        route: ADMIN_ROUTES.faqs(),
        icon: 'contract',
        requires: 'faqs.read',
      },
      {
        id: 'themes',
        label: 'Temas y apariencia',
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
        id: 'emailCommunication',
        label: 'Comunicación por email',
        route: ADMIN_ROUTES.emailCommunication(),
        icon: 'mail',
        requires: 'notifications.read',
      },
      {
        id: 'push',
        label: 'Push',
        route: ADMIN_ROUTES.push(),
        icon: 'bell',
        requires: 'notifications.read',
      },
      {
        id: 'suscripciones',
        label: 'Suscripciones',
        route: ADMIN_ROUTES.suscripciones(),
        icon: 'pay',
        requires: 'billing.read',
      },
      {
        id: 'coupons',
        label: 'Licencias',
        route: ADMIN_ROUTES.coupons(),
        icon: 'star',
        requires: 'coupons.read',
      },
      {
        id: 'verification',
        label: 'Verificación ID',
        route: ADMIN_ROUTES.verification.kyb(),
        icon: 'profile',
        requires: 'kyc.read',
        children: [
          {
            id: 'verification-kyb',
            label: 'KYB (Empresas)',
            route: ADMIN_ROUTES.verification.kyb(),
            icon: 'profile',
            requires: 'kyc.read',
          },
          {
            id: 'verification-kyc',
            label: 'KYC (Usuarios)',
            route: ADMIN_ROUTES.verification.kyc(),
            icon: 'users',
            requires: 'kyc.read',
          },
          {
            id: 'verification-kybc',
            label: 'KYBC (Mixto)',
            route: ADMIN_ROUTES.verification.kybc(),
            icon: 'contract',
            requires: 'kyc.read',
          },
        ],
      },

      /*
			{
				id: "tickets",
				label: "Tickets",
				route: ADMIN_ROUTES.tickets(),
				icon: "ticket",
				requires: "tickets.read",
			},
			{
				id: "events",
				label: "Eventos",
				route: ADMIN_ROUTES.events(),
				icon: "event",
				requires: "events.read",
			},
			*/
    ],
  },
];

export const ADMIN_SECTION_COLORS: Record<AdminNavSection['color'], string> = {
  platform: 'var(--color-primary)',
  product: 'var(--color-accent)',
  business: 'var(--color-primary-light)',
  system: 'var(--color-text-muted)',
};
