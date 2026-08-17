// Admin domain types — alineados con PRD §22.3 (roles, sub-roles, permisos atómicos).
// Detalle ADRs: admin-001/002/003 + R025_BACKOFFICE_SPEC.md §2 matriz roles.

export type AdminRole =
  | 'super_admin'
  | 'platform_admin'
  | 'compliance_officer'
  | 'dpo'
  | 'media_ops'
  | 'partner_ops'
  | 'sales_internal';

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  // Sub-roles operativos viven en portal_team_members (PRD §22.3)
  subRoles?: ReadonlyArray<'media_ops' | 'partner_ops' | 'sales_internal'>;
  // Cuando true → step-up 2FA hecho en sesión actual (cookie tv_2fa_admin)
  twoFactorVerified: boolean;
  // ISO 8601
  expiresAt: string;
  // Avatar opcional · iniciales si null
  avatarUrl?: string | null;
}

// Permisos atómicos verificados client+server.
// Server-side es la fuente de verdad — client es UI affordance (esconder botones).
export type AdminPermission =
  // Users
  | 'users.read'
  | 'users.write'
  | 'users.manage'
  | 'users.suspend'
  | 'users.impersonate'
  | 'users.anonymize'
  | 'users.export_rgpd'
  // Moderation
  | 'moderation.read'
  | 'moderation.decide'
  | 'moderation.escalate'
  // Disputes
  | 'disputes.read'
  | 'disputes.resolve'
  | 'disputes.escalate'
  // Audit
  | 'audit.read'
  | 'audit.export'
  // Security panel (Bloque 18.14)
  | 'security.read'
  | 'security.write'
  | 'security.dsr.write'
  | 'security.breaches.write'
  | 'security.retention.execute'
  | 'security.rate_limits.write'
  // Feature flags
  | 'feature_flags.read'
  | 'feature_flags.write'
  | 'feature_flags.kill_switch'
  // Dictionaries
  | 'dictionaries.read'
  | 'dictionaries.write'
  // SIKU
  | 'siku.read'
  | 'siku.write'
  | 'siku.kill_switch'
  // Themes
  | 'themes.read'
  | 'themes.write'
  | 'themes.create' // solo super_admin
  // i18n
  | 'i18n.read'
  | 'i18n.write'
  | 'i18n.deploy'
  // Notifications
  | 'notifications.read'
  | 'notifications.write'
  | 'notifications.broadcast'
  // Billing
  | 'billing.read'
  | 'billing.refund_approve'
  | 'billing.subscription_override'
  | 'billing.invoice_adjust'
  // Coupons
  | 'coupons.read'
  | 'coupons.write'
  // KYC
  | 'kyc.read'
  | 'kyc.approve'
  | 'kyc.reject'
  // KB
  | 'kb.read'
  | 'kb.write'
  | 'kb.publish'
  // FAQs
  | 'faqs.read'
  | 'faqs.manage'
  // Tickets
  | 'tickets.read'
  | 'tickets.assign'
  | 'tickets.resolve'
  // Events
  | 'events.read'
  | 'events.approve'
  // Tokens / Marketplace
  | 'tokens.read'
  | 'tokens.issue' // super_admin only
  | 'marketplace.read'
  | 'marketplace.approve'
  // Admin management
  | 'admins.read'
  | 'admins.create' // super_admin only
  | 'admins.delete'; // super_admin only

// Mapa rol → permisos. Source de verdad de la matriz §2 SPEC.
// Server replica esto en su propia tabla / código.
export const ADMIN_ROLE_PERMISSIONS: Readonly<Record<AdminRole, ReadonlySet<AdminPermission>>> = {
  super_admin: new Set<AdminPermission>([
    // Todo
    'users.read',
    'users.write',
    'users.manage',
    'users.suspend',
    'users.impersonate',
    'users.anonymize',
    'users.export_rgpd',
    'moderation.read',
    'moderation.decide',
    'moderation.escalate',
    'disputes.read',
    'disputes.resolve',
    'disputes.escalate',
    'audit.read',
    'audit.export',
    'security.read',
    'security.write',
    'security.dsr.write',
    'security.breaches.write',
    'security.retention.execute',
    'security.rate_limits.write',
    'feature_flags.read',
    'feature_flags.write',
    'feature_flags.kill_switch',
    'dictionaries.read',
    'dictionaries.write',
    'siku.read',
    'siku.write',
    'siku.kill_switch',
    'themes.read',
    'themes.write',
    'themes.create',
    'i18n.read',
    'i18n.write',
    'i18n.deploy',
    'notifications.read',
    'notifications.write',
    'notifications.broadcast',
    'billing.read',
    'billing.refund_approve',
    'billing.subscription_override',
    'billing.invoice_adjust',
    'coupons.read',
    'coupons.write',
    'kyc.read',
    'kyc.approve',
    'kyc.reject',
    'kb.read',
    'kb.write',
    'kb.publish',
    'faqs.read',
    'faqs.manage',
    'tickets.read',
    'tickets.assign',
    'tickets.resolve',
    'events.read',
    'events.approve',
    'tokens.read',
    'tokens.issue',
    'marketplace.read',
    'marketplace.approve',
    'admins.read',
    'admins.create',
    'admins.delete',
  ]),
  platform_admin: new Set<AdminPermission>([
    'users.read',
    'users.write',
    'users.manage',
    'users.suspend',
    'users.impersonate',
    'users.export_rgpd',
    'moderation.read',
    'moderation.decide',
    'moderation.escalate',
    'disputes.read',
    'disputes.resolve',
    'disputes.escalate',
    'audit.read',
    'audit.export',
    'security.read',
    'feature_flags.read',
    'feature_flags.write',
    'feature_flags.kill_switch',
    'dictionaries.read',
    'dictionaries.write',
    'siku.read',
    'siku.write',
    'themes.read',
    'themes.write',
    'i18n.read',
    'i18n.write',
    'notifications.read',
    'notifications.write',
    'notifications.broadcast',
    'billing.read',
    'billing.refund_approve',
    'billing.subscription_override',
    'billing.invoice_adjust',
    'coupons.read',
    'coupons.write',
    'kyc.read',
    'kyc.approve',
    'kyc.reject',
    'kb.read',
    'kb.write',
    'kb.publish',
    'faqs.read',
    'faqs.manage',
    'tickets.read',
    'tickets.assign',
    'tickets.resolve',
    'events.read',
    'events.approve',
    'tokens.read',
    'marketplace.read',
    'marketplace.approve',
    'admins.read',
  ]),
  compliance_officer: new Set<AdminPermission>([
    'users.read',
    'audit.read',
    'audit.export',
    'security.read',
    'security.write',
    'security.dsr.write',
    'security.breaches.write',
    'security.retention.execute',
  ]),
  dpo: new Set<AdminPermission>([
    'users.read',
    'audit.read',
    'security.read',
    'security.dsr.write',
    'security.breaches.write',
  ]),
  media_ops: new Set<AdminPermission>([
    'users.read',
    'users.impersonate', // restringido a advertisers
    'moderation.read',
    'moderation.decide',
    'audit.read',
  ]),
  partner_ops: new Set<AdminPermission>([
    'users.read',
    'users.impersonate', // restringido a distributors
    'kyc.read',
    'kyc.approve',
    'kyc.reject', // solo distributors KYB
    'audit.read',
    'billing.read',
  ]),
  sales_internal: new Set<AdminPermission>([
    'users.read',
    'users.impersonate', // managed accounts
    'audit.read',
    'billing.read',
  ]),
};

export interface AdminAuditEvent {
  action: string; // 'admin.users.suspend', 'admin.impersonate.start', ...
  entity: { type: string; id: string };
  severity: 'DEBUG' | 'INFO' | 'WARN' | 'ERROR' | 'CRITICAL';
  before?: unknown;
  after?: unknown;
  reason?: string;
}
