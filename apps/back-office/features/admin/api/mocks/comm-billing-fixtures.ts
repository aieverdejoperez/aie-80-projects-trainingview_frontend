// Mock fixtures · Notifications + Billing admin (R025.C12 + R025.C13).

import type {
  BillingAdmin,
  NotificationsAdmin,
} from '@/features/admin/api/contracts/comm-billing.contract';
import type { NotificationTemplateType } from '@/features/admin/api/contracts/notification-templates.contract';

// ─── Notifications ──────────────────────────────────────────────

export const MOCK_NOTIFICATION_TEMPLATE_TYPES: NotificationTemplateType[] = [
  {
    notificationType: 'emailValidation',
    label: 'Email validation',
    availablePlaceholders: ['verificationCode', 'verificationUrl'],
  },
  {
    notificationType: 'passwordRecovery',
    label: 'Password recovery',
    availablePlaceholders: ['temporaryPassword', 'recoveryUrl'],
  },
];

export const MOCK_NOTIFICATIONS_ADMIN: NotificationsAdmin = {
  metrics24h: {
    sent: 142_350,
    delivered: 138_220,
    opened: 41_466,
    failed: 4_130,
  },
  eventTypes: [
    {
      eventCode: 'session.upcoming.30min',
      description: 'Recordatorio sesión próxima en 30 minutos',
      channels: ['push', 'in_app'],
      vars: ['user.first_name', 'session.title', 'session.start_time'],
      sentCount24h: 24_500,
      openRate: 0.62,
      abTestActive: false,
      templates: [
        {
          channel: 'push',
          locale: 'es',
          subject: '⏰ Sesión en 30 min',
          body: 'Hola {{user.first_name}}, tu sesión "{{session.title}}" empieza a las {{session.start_time}}. ¡Prepárate!',
          abVariantId: null,
        },
        {
          channel: 'push',
          locale: 'en',
          subject: '⏰ Session in 30 min',
          body: 'Hi {{user.first_name}}, your session "{{session.title}}" starts at {{session.start_time}}. Get ready!',
          abVariantId: null,
        },
        {
          channel: 'in_app',
          locale: 'es',
          subject: null,
          body: 'Tu sesión {{session.title}} empieza pronto.',
          abVariantId: null,
        },
      ],
    },
    {
      eventCode: 'siku.weekly.summary',
      description: 'Resumen semanal SIKU con análisis de progreso',
      channels: ['email', 'in_app'],
      vars: ['user.first_name', 'metrics.tss_total', 'metrics.sessions_count', 'siku.insights'],
      sentCount24h: 8_400,
      openRate: 0.41,
      abTestActive: true,
      templates: [
        {
          channel: 'email',
          locale: 'es',
          subject: '📊 Tu resumen semanal SIKU',
          body: 'Hola {{user.first_name}},\n\nEsta semana completaste {{metrics.sessions_count}} sesiones (TSS total {{metrics.tss_total}}).\n\nSIKU detecta: {{siku.insights}}',
          abVariantId: 'sum-A',
        },
        {
          channel: 'email',
          locale: 'es',
          subject: 'Tu progreso esta semana ({{metrics.sessions_count}} sesiones)',
          body: '{{user.first_name}}, tu semana en cifras:\n• Sesiones: {{metrics.sessions_count}}\n• Carga total (TSS): {{metrics.tss_total}}\n\nQué dice SIKU: {{siku.insights}}',
          abVariantId: 'sum-B',
        },
      ],
    },
    {
      eventCode: 'billing.payment.failed',
      description: 'Pago suscripción falló · 1er intento',
      channels: ['email', 'in_app'],
      vars: ['user.first_name', 'invoice.amount', 'invoice.retry_at'],
      sentCount24h: 84,
      openRate: 0.78,
      abTestActive: false,
      templates: [
        {
          channel: 'email',
          locale: 'es',
          subject: '⚠️ Pago no procesado',
          body: 'Hola {{user.first_name}}, no pudimos procesar tu pago de €{{invoice.amount}}. Reintentaremos el {{invoice.retry_at}}.',
          abVariantId: null,
        },
      ],
    },
    {
      eventCode: 'social.follow.new',
      description: 'Nuevo seguidor en perfil',
      channels: ['push', 'in_app'],
      vars: ['follower.display_name', 'follower.avatar'],
      sentCount24h: 38_200,
      openRate: 0.34,
      abTestActive: false,
      templates: [
        {
          channel: 'push',
          locale: 'es',
          subject: '👤 Nuevo seguidor',
          body: '{{follower.display_name}} empezó a seguirte',
          abVariantId: null,
        },
      ],
    },
    {
      eventCode: 'event.registration.confirmed',
      description: 'Confirmación inscripción a evento',
      channels: ['email', 'sms'],
      vars: ['user.first_name', 'event.name', 'event.date', 'event.location'],
      sentCount24h: 1_240,
      openRate: 0.89,
      abTestActive: false,
      templates: [
        {
          channel: 'email',
          locale: 'es',
          subject: '✅ Inscripción confirmada · {{event.name}}',
          body: '{{user.first_name}}, tu inscripción a {{event.name}} el {{event.date}} en {{event.location}} ha sido confirmada.',
          abVariantId: null,
        },
        {
          channel: 'sms',
          locale: 'es',
          subject: null,
          body: 'TrainingView: inscripción {{event.name}} {{event.date}} confirmada.',
          abVariantId: null,
        },
      ],
    },
  ],
  broadcasts: [
    {
      id: 'bc-001',
      title: 'Nueva temporada · 30% off premium',
      channel: 'email',
      body: 'Promo lanzamiento temporada 2026 · 30% off plan athlete_premium con código TRAIN30.',
      segment: 'plan=free AND last_login_30d=true',
      estimatedRecipients: 24_500,
      status: 'pending_approval',
      createdAt: '2026-05-04T15:00:00Z',
      createdBy: 'platform.admin@trainingview.test',
      approvals: [],
    },
    {
      id: 'bc-002',
      title: 'Mantenimiento programado domingo 02:00',
      channel: 'in_app',
      body: 'TrainingView estará en mantenimiento el domingo 11/05 de 02:00 a 04:00 CET.',
      segment: 'all_users',
      estimatedRecipients: 187_400,
      status: 'pending_approval',
      createdAt: '2026-05-04T16:30:00Z',
      createdBy: 'super.admin@trainingview.test',
      approvals: [
        {
          actor: 'platform.admin@trainingview.test',
          decidedAt: '2026-05-04T17:10:00Z',
          decision: 'approve',
        },
      ],
    },
    {
      id: 'bc-003',
      title: 'Garmin Connect → integración disponible',
      channel: 'push',
      body: 'Ya puedes conectar Garmin Connect en Ajustes → Integraciones',
      segment: 'plan IN (athlete_basic, athlete_premium)',
      estimatedRecipients: 18_200,
      status: 'sent',
      createdAt: '2026-04-30T10:00:00Z',
      createdBy: 'platform.admin@trainingview.test',
      approvals: [],
    },
  ],
};

// ─── Billing ────────────────────────────────────────────────────

const PLAN_PRICES: Record<string, number> = {
  free: 0,
  athlete_basic: 4.99,
  athlete_premium: 9.99,
  coach_basic: 19.99,
  coach_pro: 49.99,
  coach_elite: 99.99,
  health_pro: 39.99,
  club_basic: 99.0,
  club_premium: 249.0,
  club_elite: 599.0,
  center_basic: 199.0,
  center_premium: 499.0,
};

function makeSubscriptions() {
  const now = Date.now();
  const seed = [
    {
      plan: 'athlete_premium',
      status: 'active',
      email: 'lucia.martinez@example.com',
      daysAgo: 120,
    },
    {
      plan: 'coach_pro',
      status: 'active',
      email: 'sergio.rodriguez@example.com',
      daysAgo: 240,
    },
    {
      plan: 'athlete_basic',
      status: 'trial',
      email: 'maria.lopez@example.com',
      daysAgo: 5,
    },
    {
      plan: 'club_premium',
      status: 'active',
      email: 'admin@cn-barcelona.cat',
      daysAgo: 480,
    },
    {
      plan: 'coach_elite',
      status: 'past_due',
      email: 'jorge.fernandez@example.com',
      daysAgo: 380,
    },
    {
      plan: 'athlete_premium',
      status: 'cancelled',
      email: 'pablo.garcia@example.com',
      daysAgo: 90,
    },
    {
      plan: 'health_pro',
      status: 'active',
      email: 'dra.castillo@clinicasport.es',
      daysAgo: 150,
    },
    {
      plan: 'center_premium',
      status: 'active',
      email: 'sales@centrofit.es',
      daysAgo: 600,
    },
    {
      plan: 'coach_basic',
      status: 'paused',
      email: 'ana.silva@example.com',
      daysAgo: 60,
    },
    {
      plan: 'athlete_premium',
      status: 'active',
      email: 'roberto.gimenez@example.com',
      daysAgo: 30,
    },
    {
      plan: 'coach_pro',
      status: 'incomplete',
      email: 'team@runclubsalou.cat',
      daysAgo: 2,
    },
    {
      plan: 'athlete_basic',
      status: 'active',
      email: 'isabel.cano@example.com',
      daysAgo: 200,
    },
  ];
  return seed.map((s, i) => {
    const startedMs = now - s.daysAgo * 86400000;
    return {
      id: `sub-${(i + 1).toString().padStart(3, '0')}`,
      userId: `00000010-0000-4000-8000-${(i + 1).toString().padStart(12, '0')}`,
      userEmail: s.email,
      plan: s.plan as never,
      status: s.status as never,
      mrrEur: s.status === 'cancelled' || s.status === 'paused' ? 0 : (PLAN_PRICES[s.plan] ?? 0),
      startedAt: new Date(startedMs).toISOString(),
      renewsAt:
        s.status === 'cancelled' || s.status === 'paused'
          ? null
          : new Date(now + 30 * 86400000).toISOString(),
      cancelledAt: s.status === 'cancelled' ? new Date(now - 7 * 86400000).toISOString() : null,
    };
  });
}

function makeMrrSeries30d() {
  const now = Date.now();
  const points: Array<{ date: string; mrrEur: number }> = [];
  let mrr = 28_500;
  for (let i = 29; i >= 0; i--) {
    const date = new Date(now - i * 86400000);
    // Trend up con noise
    mrr += Math.sin(i / 4) * 180 + 60 + (Math.random() - 0.5) * 80;
    mrr = Math.max(0, mrr);
    points.push({
      date: date.toISOString().slice(0, 10),
      mrrEur: Math.round(mrr * 100) / 100,
    });
  }
  return points;
}

export const MOCK_BILLING_ADMIN: BillingAdmin = {
  subscriptions: makeSubscriptions(),
  refunds: [
    {
      id: 'rf-001',
      userId: '00000011-0000-4000-8000-000000000001',
      userEmail: 'pablo.garcia@example.com',
      invoiceId: 'in_1MqK8X',
      amountEur: 9.99,
      reason: 'Doble cobro accidental tras downgrade plan',
      requestedAt: '2026-05-03T14:30:00Z',
      status: 'pending',
      requiresMakerChecker: false,
    },
    {
      id: 'rf-002',
      userId: '00000011-0000-4000-8000-000000000002',
      userEmail: 'team@runclubsalou.cat',
      invoiceId: 'in_1MqB3R',
      amountEur: 249.0,
      reason: 'Cliente cancela tras 2 días por falta de funcionalidad esperada',
      requestedAt: '2026-05-04T09:00:00Z',
      status: 'pending',
      requiresMakerChecker: true,
    },
    {
      id: 'rf-003',
      userId: '00000011-0000-4000-8000-000000000003',
      userEmail: 'sergio.rodriguez@example.com',
      invoiceId: 'in_1Mq7K2',
      amountEur: 49.99,
      reason: 'Facturación errónea de plan tras cambio mid-cycle',
      requestedAt: '2026-05-04T11:15:00Z',
      status: 'pending',
      requiresMakerChecker: false,
    },
    {
      id: 'rf-004',
      userId: '00000011-0000-4000-8000-000000000004',
      userEmail: 'sales@centrofit.es',
      invoiceId: 'in_1Mq4F9',
      amountEur: 599.0,
      reason: 'Org cierra operaciones en mid-billing-cycle',
      requestedAt: '2026-05-04T13:00:00Z',
      status: 'pending',
      requiresMakerChecker: true,
    },
  ],
  connect: [
    {
      orgId: 'org-001',
      orgName: 'Club Natació Barcelona',
      stripeAccountId: 'acct_1MnYxZ2eZvKYlo2C',
      chargesEnabled: true,
      payoutsEnabled: true,
      detailsSubmitted: true,
      payoutHoldbackEur: 0,
    },
    {
      orgId: 'org-002',
      orgName: 'Run Club Salou',
      stripeAccountId: 'acct_1MnYbY3fAxKxlp1D',
      chargesEnabled: false,
      payoutsEnabled: false,
      detailsSubmitted: true,
      payoutHoldbackEur: 320.5,
    },
    {
      orgId: 'org-003',
      orgName: 'Centro Fit Salud',
      stripeAccountId: 'acct_1MoZ2W4hBwLylq8E',
      chargesEnabled: true,
      payoutsEnabled: true,
      detailsSubmitted: true,
      payoutHoldbackEur: 0,
    },
    {
      orgId: 'org-004',
      orgName: 'Pilates Studio Madrid',
      stripeAccountId: 'acct_1MpA3X5iCzMzlr4F',
      chargesEnabled: false,
      payoutsEnabled: false,
      detailsSubmitted: false,
      payoutHoldbackEur: 0,
    },
  ],
  mrrSeries30d: makeMrrSeries30d(),
  metrics: {
    mrrEur: 32_840,
    arrEur: 32_840 * 12,
    activeSubscriptions: 6,
    trialSubscriptions: 1,
    cancelledLast30d: 14,
    refundsPendingEur: 907.98,
  },
};
