// Mock fixtures · Audit log query (200 events) + Security panel data (6 sub-tabs).

import type {
  AuditLogEntry,
  AuditLogSeverity,
} from '@/features/admin/api/contracts/audit-log.contract';
import type {
  BreachItem,
  DataProcessingEntry,
  DpaProvider,
  DsrRequest,
  RateLimitItem,
  RetentionCategory,
  SecurityEvent,
} from '@/features/admin/api/contracts/security.contract';

const NOW = Date.now();

function uuid(prefix: string, n: number): string {
  return `${prefix}-0000-4000-8000-${n.toString(16).padStart(12, '0')}`;
}

// ─── Audit log ─────────────────────────────────────────────────

const ACTIONS = [
  'admin.users.suspend',
  'admin.users.anonymize',
  'admin.users.bulk_suspend',
  'admin.users.export_rgpd',
  'admin.impersonate.start',
  'admin.impersonate.end',
  'admin.moderation.approve',
  'admin.moderation.remove',
  'admin.moderation.sanction_warning',
  'admin.moderation.sanction_ban',
  'admin.disputes.resolve',
  'admin.disputes.resolve_pending_approval',
  'admin.disputes.escalate',
  'admin.feature_flags.toggle',
  'admin.security.breach_create',
  'admin.security.dsr_complete',
  'admin.refunds.approve',
];

const ENTITIES = ['user', 'moderation_item', 'dispute', 'feature_flag', 'breach', 'dsr_request'];

function sevForAction(action: string): AuditLogSeverity {
  if (
    action.includes('anonymize') ||
    action.includes('breach') ||
    action.includes('sanction_ban')
  ) {
    return 'CRITICAL';
  }
  if (action.includes('escalate') || action.includes('approve')) return 'WARN';
  if (action.includes('start') || action.includes('toggle')) return 'INFO';
  return 'INFO';
}

function seedRand(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

const ADMIN_ACTORS = [
  {
    id: '00000001-0000-4000-8000-000000000001',
    email: 'super.admin@trainingview.test',
    role: 'super_admin',
  },
  {
    id: '00000001-0000-4000-8000-000000000002',
    email: 'platform.admin@trainingview.test',
    role: 'platform_admin',
  },
  {
    id: '00000001-0000-4000-8000-000000000003',
    email: 'pedro.admin@trainingview.test',
    role: 'platform_admin',
  },
  {
    id: '00000001-0000-4000-8000-000000000004',
    email: 'compliance@trainingview.test',
    role: 'compliance_officer',
  },
];

export const MOCK_AUDIT_LOG: AuditLogEntry[] = (() => {
  const rand = seedRand(7);
  return Array.from({ length: 200 }, (_, i): AuditLogEntry => {
    const action = ACTIONS[Math.floor(rand() * ACTIONS.length)] ?? 'admin.unknown';
    const entityType = ENTITIES[Math.floor(rand() * ENTITIES.length)] ?? 'user';
    const actor = ADMIN_ACTORS[Math.floor(rand() * ADMIN_ACTORS.length)]!;
    return {
      id: uuid('00000006', i + 1),
      timestamp: new Date(NOW - i * 30 * 60_000).toISOString(),
      actorUserId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action,
      entity: { type: entityType, id: `${entityType}-${i + 100}` },
      severity: sevForAction(action),
      ipAddress: `192.168.${Math.floor(rand() * 255)}.${Math.floor(rand() * 255)}`,
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_3) Chrome/121',
      diff:
        action.includes('suspend') || action.includes('approve')
          ? { before: { isActive: true }, after: { isActive: false } }
          : null,
    };
  });
})();

export function filterAuditLog(params: {
  actorEmail?: string;
  action?: string;
  entityType?: string;
  severity?: AuditLogSeverity;
  ipAddress?: string;
  dateFrom?: string;
  dateTo?: string;
}): AuditLogEntry[] {
  return MOCK_AUDIT_LOG.filter((e) => {
    if (params.actorEmail && !e.actorEmail?.toLowerCase().includes(params.actorEmail.toLowerCase()))
      return false;
    if (params.action && e.action !== params.action) return false;
    if (params.entityType && e.entity.type !== params.entityType) return false;
    if (params.severity && e.severity !== params.severity) return false;
    if (params.ipAddress && e.ipAddress !== params.ipAddress) return false;
    if (params.dateFrom && new Date(e.timestamp) < new Date(params.dateFrom)) return false;
    if (params.dateTo && new Date(e.timestamp) > new Date(params.dateTo)) return false;
    return true;
  });
}

// ─── Security dashboard ────────────────────────────────────────

export const MOCK_SECURITY_DASHBOARD = {
  dsrPendingCount: 5,
  dsrSlaCriticalCount: 2,
  breachesOpenCount: 1,
  breachesWithin72hCount: 1,
  dpaProvidersExpiringSoonCount: 2,
  alertsCriticalLast24hCount: 3,
  alertsHighLast24hCount: 8,
  retentionPurgePendingCategories: 4,
};

// ─── Breaches ──────────────────────────────────────────────────

export const MOCK_BREACHES: BreachItem[] = [
  {
    id: 'breach-001',
    title: 'Acceso no autorizado a 47 perfiles via API leak token',
    detectedAt: new Date(NOW - 8 * 3600_000).toISOString(),
    status: 'aepd_notified',
    hours72RemainingSeconds: 64 * 3600,
    affectedUsersCount: 47,
    category: 'unauthorized_access',
  },
  {
    id: 'breach-002',
    title: 'Filtración accidental de emails en log de Sentry',
    detectedAt: new Date(NOW - 30 * 24 * 3600_000).toISOString(),
    status: 'resolved',
    hours72RemainingSeconds: -700 * 3600,
    affectedUsersCount: 12,
    category: 'data_exposure',
  },
];

// ─── DSR ───────────────────────────────────────────────────────

export const MOCK_DSR: DsrRequest[] = [
  {
    id: 'dsr-001',
    type: 'access',
    status: 'in_progress',
    requesterEmail: 'usuario1@trainingview.test',
    requesterUserId: '00000003-0000-4000-8000-000000000050',
    receivedAt: new Date(NOW - 25 * 24 * 3600_000).toISOString(),
    slaSecondsRemaining: 5 * 24 * 3600,
  },
  {
    id: 'dsr-002',
    type: 'deletion',
    status: 'pending',
    requesterEmail: 'usuario2@trainingview.test',
    requesterUserId: '00000003-0000-4000-8000-000000000080',
    receivedAt: new Date(NOW - 28 * 24 * 3600_000).toISOString(),
    slaSecondsRemaining: 2 * 24 * 3600,
  },
  {
    id: 'dsr-003',
    type: 'portability',
    status: 'pending',
    requesterEmail: 'usuario3@trainingview.test',
    requesterUserId: null,
    receivedAt: new Date(NOW - 14 * 24 * 3600_000).toISOString(),
    slaSecondsRemaining: 16 * 24 * 3600,
  },
  {
    id: 'dsr-004',
    type: 'rectification',
    status: 'completed',
    requesterEmail: 'usuario4@trainingview.test',
    requesterUserId: '00000003-0000-4000-8000-000000000099',
    receivedAt: new Date(NOW - 35 * 24 * 3600_000).toISOString(),
    slaSecondsRemaining: -5 * 24 * 3600,
  },
  {
    id: 'dsr-005',
    type: 'objection',
    status: 'in_progress',
    requesterEmail: 'usuario5@trainingview.test',
    requesterUserId: '00000003-0000-4000-8000-000000000110',
    receivedAt: new Date(NOW - 15 * 24 * 3600_000).toISOString(),
    slaSecondsRemaining: 15 * 24 * 3600,
  },
];

// ─── Retention ─────────────────────────────────────────────────

export const MOCK_RETENTION: RetentionCategory[] = [
  {
    category: 'audit_logs',
    hotPeriodDays: 90,
    coldPeriodDays: 7 * 365,
    currentVolumeRecords: 12_400_000,
    currentVolumeMb: 4800,
    pendingPurgeRecords: 0,
    lastPurgeAt: new Date(NOW - 7 * 24 * 3600_000).toISOString(),
    nextScheduledPurgeAt: new Date(NOW + 23 * 24 * 3600_000).toISOString(),
  },
  {
    category: 'sessions',
    hotPeriodDays: 30,
    coldPeriodDays: 365,
    currentVolumeRecords: 580_000,
    currentVolumeMb: 92,
    pendingPurgeRecords: 24_000,
    lastPurgeAt: new Date(NOW - 14 * 24 * 3600_000).toISOString(),
    nextScheduledPurgeAt: new Date(NOW + 16 * 24 * 3600_000).toISOString(),
  },
  {
    category: 'security_events',
    hotPeriodDays: 90,
    coldPeriodDays: 7 * 365,
    currentVolumeRecords: 245_000,
    currentVolumeMb: 78,
    pendingPurgeRecords: 0,
    lastPurgeAt: new Date(NOW - 30 * 24 * 3600_000).toISOString(),
    nextScheduledPurgeAt: new Date(NOW + 60 * 24 * 3600_000).toISOString(),
  },
  {
    category: 'reset_password_tokens',
    hotPeriodDays: 1,
    coldPeriodDays: 7,
    currentVolumeRecords: 1240,
    currentVolumeMb: 1,
    pendingPurgeRecords: 340,
    lastPurgeAt: new Date(NOW - 12 * 3600_000).toISOString(),
    nextScheduledPurgeAt: new Date(NOW + 12 * 3600_000).toISOString(),
  },
  {
    category: 'review_drafts',
    hotPeriodDays: 30,
    coldPeriodDays: 90,
    currentVolumeRecords: 4_200,
    currentVolumeMb: 6,
    pendingPurgeRecords: 80,
    lastPurgeAt: null,
    nextScheduledPurgeAt: new Date(NOW + 7 * 24 * 3600_000).toISOString(),
  },
];

// ─── Rate limits ───────────────────────────────────────────────

export const MOCK_RATE_LIMITS: RateLimitItem[] = [
  {
    endpoint: '/api/v1/auth/login',
    method: 'POST',
    limit: 5,
    windowSeconds: 60,
    violationsLast24h: 12,
  },
  {
    endpoint: '/api/v1/auth/admin/login',
    method: 'POST',
    limit: 5,
    windowSeconds: 900,
    violationsLast24h: 0,
  },
  {
    endpoint: '/api/v1/admin/users',
    method: 'GET',
    limit: 200,
    windowSeconds: 60,
    violationsLast24h: 0,
  },
  {
    endpoint: '/api/v1/auth/recovery',
    method: 'POST',
    limit: 3,
    windowSeconds: 3600,
    violationsLast24h: 4,
  },
  {
    endpoint: '/api/v1/sessions',
    method: 'POST',
    limit: 30,
    windowSeconds: 60,
    violationsLast24h: 1,
  },
  {
    endpoint: '/api/v1/social/posts',
    method: 'POST',
    limit: 60,
    windowSeconds: 3600,
    violationsLast24h: 8,
  },
];

// ─── DPA Providers ─────────────────────────────────────────────

export const MOCK_DPA: DpaProvider[] = [
  {
    id: 'dpa-001',
    name: 'Veriff',
    category: 'KYC',
    expiresAt: new Date(NOW + 45 * 24 * 3600_000).toISOString(),
    daysUntilExpiry: 45,
  },
  {
    id: 'dpa-002',
    name: 'Stripe Connect',
    category: 'Pagos',
    expiresAt: new Date(NOW + 58 * 24 * 3600_000).toISOString(),
    daysUntilExpiry: 58,
  },
  {
    id: 'dpa-003',
    name: 'AWS Comprehend',
    category: 'Moderación AI',
    expiresAt: new Date(NOW + 180 * 24 * 3600_000).toISOString(),
    daysUntilExpiry: 180,
  },
  {
    id: 'dpa-004',
    name: 'SendGrid',
    category: 'Email',
    expiresAt: new Date(NOW + 200 * 24 * 3600_000).toISOString(),
    daysUntilExpiry: 200,
  },
  {
    id: 'dpa-005',
    name: 'Sumsub',
    category: 'KYC',
    expiresAt: new Date(NOW + 320 * 24 * 3600_000).toISOString(),
    daysUntilExpiry: 320,
  },
];

// ─── Data processing (Art.30) ──────────────────────────────────

export const MOCK_DATA_PROCESSING: DataProcessingEntry[] = [
  {
    id: 'dp-001',
    purpose: 'Autenticación y gestión cuentas',
    legalBasis: 'Ejecución contrato (Art.6.1.b)',
    dataCategories: ['email', 'password_hash', 'phone'],
    retention: 'Mientras cuenta activa + 1 año',
  },
  {
    id: 'dp-002',
    purpose: 'Procesamiento pagos',
    legalBasis: 'Ejecución contrato (Art.6.1.b)',
    dataCategories: ['nombre', 'IBAN', 'NIF'],
    retention: '7 años (LGT)',
  },
  {
    id: 'dp-003',
    purpose: 'Marketing por email',
    legalBasis: 'Consentimiento (Art.6.1.a)',
    dataCategories: ['email', 'preferencias'],
    retention: 'Hasta retirar consentimiento',
  },
  {
    id: 'dp-004',
    purpose: 'Análisis comportamiento',
    legalBasis: 'Interés legítimo (Art.6.1.f)',
    dataCategories: ['cookie_id', 'IP', 'navigation'],
    retention: '13 meses',
  },
  {
    id: 'dp-005',
    purpose: 'Audit log compliance',
    legalBasis: 'Obligación legal (Art.6.1.c)',
    dataCategories: ['user_id', 'action', 'ip', 'timestamp'],
    retention: '7 años',
  },
];

// ─── Security events ───────────────────────────────────────────

export const MOCK_SECURITY_EVENTS: SecurityEvent[] = [
  {
    id: 'sec-001',
    timestamp: new Date(NOW - 30 * 60_000).toISOString(),
    category: 'auth_anomaly',
    severity: 'WARN',
    description: 'Login desde IP inusual · usuario X · Madrid → Singapur en 10min',
    actorEmail: 'usuario1@trainingview.test',
    ipAddress: '203.0.113.42',
  },
  {
    id: 'sec-002',
    timestamp: new Date(NOW - 2 * 3600_000).toISOString(),
    category: 'permission_change',
    severity: 'CRITICAL',
    description: 'Asignación de rol platform_admin a nueva cuenta',
    actorEmail: 'super.admin@trainingview.test',
    ipAddress: '192.168.1.10',
  },
  {
    id: 'sec-003',
    timestamp: new Date(NOW - 4 * 3600_000).toISOString(),
    category: 'pii_access',
    severity: 'INFO',
    description: 'Bulk export RGPD ejecutado · 47 usuarios',
    actorEmail: 'compliance@trainingview.test',
    ipAddress: '192.168.1.4',
  },
  {
    id: 'sec-004',
    timestamp: new Date(NOW - 6 * 3600_000).toISOString(),
    category: 'rate_limit_breach',
    severity: 'WARN',
    description: 'IP 198.51.100.5 superó rate limit /auth/login (5/min) 12 veces',
    actorEmail: null,
    ipAddress: '198.51.100.5',
  },
  {
    id: 'sec-005',
    timestamp: new Date(NOW - 9 * 3600_000).toISOString(),
    category: 'csp_violation',
    severity: 'WARN',
    description: 'CSP report-uri 14 violaciones en /admin/dashboard · script-src inline blocked',
    actorEmail: null,
    ipAddress: null,
  },
  {
    id: 'sec-006',
    timestamp: new Date(NOW - 18 * 3600_000).toISOString(),
    category: 'config_change',
    severity: 'WARN',
    description: 'Feature flag "new_billing_flow" activado al 100%',
    actorEmail: 'pedro.admin@trainingview.test',
    ipAddress: '192.168.1.3',
  },
];
