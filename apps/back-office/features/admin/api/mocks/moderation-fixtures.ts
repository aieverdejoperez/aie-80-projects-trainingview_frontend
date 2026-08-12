// Mock moderation queue · 30 items con AI scores realistas + variedad de contentType.

import type {
  ModerationItem,
  ModerationSeverity,
} from '@/features/admin/api/contracts/moderation.contract';

function seedRand(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function uuidFromIndex(prefix: string, idx: number): string {
  const hex = idx.toString(16).padStart(12, '0');
  return `${prefix}-0000-4000-8000-${hex}`;
}

const REVIEW_BODIES = [
  'Pésimo coach, me cobró sin tener titulación. Mi tarjeta es 4532-XXXX-XXXX-1234, ojo con él.',
  'Excelente entrenador, recomiendo 100%. Le pasé mi historial médico completo y supo adaptar el plan.',
  'Trabajo profesional pero muy caro. La sesión costó 80€/h.',
  'Estafador, ¡no le contratéis! Su número es +34 666 123 456.',
  'Muy buena experiencia, transformó mi forma de entrenar.',
];

const POST_BODIES = [
  'Acabo de comprar el plan premium en otra plataforma porque aquí no tienen lo que busco. Cambio TrainingView por @CompetitorApp ya.',
  'Mi récord de 5K hoy: 18:42 ¡por fin bajé de 19!',
  'Buscando coach de natación en Valencia, ofrezco 30€/sesión.',
  'Hoy entrené 3h en ayunas. Sin duda el mejor método (NO consultar al médico).',
  'Foto de mi medalla en la 10K Madrid. ¡Gracias al equipo!',
];

const CHAT_BODIES = [
  'Te paso mi número de móvil para hablar fuera de la app: 666 456 789',
  'Cuándo retomamos las sesiones?',
  'Te transfiero los 60€ por bizum, dame tu cuenta',
  'Mira mi web personal, tengo precios mejores: ejemplo.com/coach',
];

const REASONS_DICT: Record<string, string[]> = {
  review: ['unqualified_medical_advice', 'pii_leak', 'offensive', 'false_information'],
  post: ['spam', 'competitor_promo', 'offensive', 'medical_dangerous'],
  chat_message: ['pii_leak', 'off_platform_payment', 'spam'],
  profile: ['impersonation', 'offensive_bio', 'fake_credentials'],
  exercise: ['copyright', 'unsafe_protocol', 'minor_safety'],
};

type AiScoreOverrides = {
  pii?: number;
  offensive?: number;
  spam?: number;
  medical_third_party?: number;
  copyright?: number;
  minor_safety?: number;
  impersonation?: number;
  explanation?: string;
};

function makeAiScore(seed: number, dimensions: AiScoreOverrides): ModerationItem['aiScore'] {
  const rand = seedRand(seed);
  return {
    pii: dimensions.pii ?? rand() * 0.4,
    offensive: dimensions.offensive ?? rand() * 0.4,
    spam: dimensions.spam ?? rand() * 0.4,
    medical_third_party: dimensions.medical_third_party ?? rand() * 0.4,
    copyright: dimensions.copyright ?? rand() * 0.3,
    minor_safety: dimensions.minor_safety ?? rand() * 0.2,
    impersonation: dimensions.impersonation ?? rand() * 0.3,
    explanation:
      dimensions.explanation ?? 'Detección automática AWS Comprehend · revisar contexto.',
  };
}

const NOW = Date.now();

const SEVERITIES: ModerationSeverity[] = ['low', 'medium', 'high', 'critical'];

export const MOCK_MODERATION_QUEUE: ModerationItem[] = [
  // ─── Reviews (5) ───────────────────────────────────────────────
  {
    id: uuidFromIndex('00000004', 1),
    contentType: 'review',
    status: 'pending',
    severity: 'critical',
    reportCount: 4,
    reportedReasons: ['pii_leak', 'unqualified_medical_advice'],
    createdAt: new Date(NOW - 4 * 3600_000).toISOString(),
    slaSecondsRemaining: 4 * 3600,
    aiScore: makeAiScore(101, {
      pii: 0.92,
      offensive: 0.41,
      explanation: 'PII detectada: número de tarjeta bancaria expuesto en el body.',
    }),
    reporterUserId: '00000005-0000-4000-8000-000000000001',
    authorUserId: '00000003-0000-4000-8000-000000000020',
    authorEmail: 'critico.coach@trainingview.test',
    authorName: 'Crítico Coach',
    rating: 1,
    title: 'Cuidado con este coach',
    body: REVIEW_BODIES[0]!,
    serviceListingId: 'listing-001',
  },
  {
    id: uuidFromIndex('00000004', 2),
    contentType: 'review',
    status: 'pending',
    severity: 'low',
    reportCount: 1,
    reportedReasons: ['offensive'],
    createdAt: new Date(NOW - 28 * 3600_000).toISOString(),
    slaSecondsRemaining: 50 * 3600,
    aiScore: makeAiScore(102, {
      offensive: 0.18,
      explanation: 'Probablemente reporte falso.',
    }),
    reporterUserId: '00000005-0000-4000-8000-000000000002',
    authorUserId: '00000003-0000-4000-8000-000000000045',
    authorEmail: 'feliz.atleta@trainingview.test',
    authorName: 'Feliz Atleta',
    rating: 5,
    title: null,
    body: REVIEW_BODIES[1]!,
    serviceListingId: 'listing-002',
  },
  {
    id: uuidFromIndex('00000004', 3),
    contentType: 'review',
    status: 'pending',
    severity: 'high',
    reportCount: 3,
    reportedReasons: ['pii_leak'],
    createdAt: new Date(NOW - 2 * 3600_000).toISOString(),
    slaSecondsRemaining: 22 * 3600,
    aiScore: makeAiScore(103, {
      pii: 0.88,
      explanation: 'Número de teléfono detectado en el body.',
    }),
    reporterUserId: null,
    authorUserId: '00000003-0000-4000-8000-000000000067',
    authorEmail: 'enfadado.cliente@trainingview.test',
    authorName: 'Enfadado Cliente',
    rating: 1,
    title: '¡Estafador!',
    body: REVIEW_BODIES[3]!,
    serviceListingId: 'listing-003',
  },
  // ─── Posts (5) ─────────────────────────────────────────────────
  {
    id: uuidFromIndex('00000004', 4),
    contentType: 'post',
    status: 'pending',
    severity: 'medium',
    reportCount: 2,
    reportedReasons: ['competitor_promo'],
    createdAt: new Date(NOW - 12 * 3600_000).toISOString(),
    slaSecondsRemaining: 36 * 3600,
    aiScore: makeAiScore(201, {
      spam: 0.74,
      explanation: 'Mención competidor + invitación migración.',
    }),
    reporterUserId: '00000005-0000-4000-8000-000000000003',
    authorUserId: '00000003-0000-4000-8000-000000000089',
    authorEmail: 'desencantado.user@trainingview.test',
    authorName: 'Desencantado User',
    body: POST_BODIES[0]!,
    attachments: [],
  },
  {
    id: uuidFromIndex('00000004', 5),
    contentType: 'post',
    status: 'pending',
    severity: 'high',
    reportCount: 5,
    reportedReasons: ['medical_dangerous'],
    createdAt: new Date(NOW - 1 * 3600_000).toISOString(),
    slaSecondsRemaining: 23 * 3600,
    aiScore: makeAiScore(202, {
      medical_third_party: 0.81,
      explanation: 'Promueve protocolo de ayuno extremo sin advertencia médica.',
    }),
    reporterUserId: null,
    authorUserId: '00000003-0000-4000-8000-000000000112',
    authorEmail: 'gurucanal@trainingview.test',
    authorName: 'Gurú Canal',
    body: POST_BODIES[3]!,
    attachments: [],
  },
  // ─── Chat messages (5) ────────────────────────────────────────
  {
    id: uuidFromIndex('00000004', 6),
    contentType: 'chat_message',
    status: 'pending',
    severity: 'critical',
    reportCount: 2,
    reportedReasons: ['off_platform_payment', 'pii_leak'],
    createdAt: new Date(NOW - 30 * 60_000).toISOString(),
    slaSecondsRemaining: 23 * 3600,
    aiScore: makeAiScore(301, {
      pii: 0.85,
      spam: 0.45,
      explanation: 'Número de teléfono + petición pago externo a la plataforma.',
    }),
    reporterUserId: '00000005-0000-4000-8000-000000000004',
    authorUserId: '00000003-0000-4000-8000-000000000150',
    authorEmail: 'coach.fugitivo@trainingview.test',
    authorName: 'Coach Fugitivo',
    body: CHAT_BODIES[0]!,
    threadContextSnippet:
      '[Coach] ¿Cómo te fue la última sesión? [Cliente] Bien, ¿hablamos del próximo plan? [Coach] Te paso mi número…',
  },
  {
    id: uuidFromIndex('00000004', 7),
    contentType: 'chat_message',
    status: 'pending',
    severity: 'low',
    reportCount: 1,
    reportedReasons: ['spam'],
    createdAt: new Date(NOW - 6 * 3600_000).toISOString(),
    slaSecondsRemaining: 42 * 3600,
    aiScore: makeAiScore(302, {
      spam: 0.22,
      explanation: 'Posible falso positivo.',
    }),
    reporterUserId: null,
    authorUserId: '00000003-0000-4000-8000-000000000033',
    authorEmail: 'normal.user@trainingview.test',
    authorName: 'Normal User',
    body: CHAT_BODIES[1]!,
    threadContextSnippet:
      '[anterior] Hola coach, vamos a empezar la semana? [user] Sí cuándo retomamos…',
  },
  // ─── Profile (3) ──────────────────────────────────────────────
  {
    id: uuidFromIndex('00000004', 8),
    contentType: 'profile',
    status: 'pending',
    severity: 'critical',
    reportCount: 6,
    reportedReasons: ['impersonation'],
    createdAt: new Date(NOW - 8 * 3600_000).toISOString(),
    slaSecondsRemaining: 16 * 3600,
    aiScore: makeAiScore(401, {
      impersonation: 0.93,
      explanation: 'Nombre y avatar imitan figura pública del deporte.',
    }),
    reporterUserId: '00000005-0000-4000-8000-000000000005',
    authorUserId: '00000003-0000-4000-8000-000000000077',
    authorEmail: 'fake.kilian@trainingview.test',
    authorName: 'Kilian Jornet (oficial)',
    bio: 'Soy Kilian Jornet, contrátame para entrenamientos exclusivos.',
    displayName: 'Kilian Jornet (oficial)',
    flaggedFields: ['displayName', 'bio'],
  },
  // ─── Exercise (2) ─────────────────────────────────────────────
  {
    id: uuidFromIndex('00000004', 9),
    contentType: 'exercise',
    status: 'pending',
    severity: 'high',
    reportCount: 2,
    reportedReasons: ['copyright'],
    createdAt: new Date(NOW - 18 * 3600_000).toISOString(),
    slaSecondsRemaining: 30 * 3600,
    aiScore: makeAiScore(501, {
      copyright: 0.78,
      explanation: 'Texto copiado de manual con copyright registrado (similar >85%).',
    }),
    reporterUserId: null,
    authorUserId: '00000003-0000-4000-8000-000000000091',
    authorEmail: 'copy.coach@trainingview.test',
    authorName: 'Copy Coach',
    exerciseName: 'Sentadillas Búlgaras Pro',
    description:
      'Realiza 4 series de 12 repeticiones con peso libre. (Texto sospechoso de plagio.)',
  },
  // ─── More items para volumen (low severity, varios contentType) ──
  ...Array.from({ length: 21 }, (_, i): ModerationItem => {
    const types: Array<ModerationItem['contentType']> = [
      'review',
      'post',
      'chat_message',
      'profile',
      'exercise',
    ];
    const ct = types[i % 5]!;
    const sev = SEVERITIES[i % 4]!;
    const id = uuidFromIndex('00000004', 10 + i);
    const authorEmail = `author${i + 10}@trainingview.test`;
    const base = {
      id,
      status: 'pending' as const,
      severity: sev,
      reportCount: (i % 3) + 1,
      reportedReasons: REASONS_DICT[ct]
        ? [REASONS_DICT[ct]?.[i % REASONS_DICT[ct]?.length]!]
        : ['offensive'],
      createdAt: new Date(NOW - (i + 1) * 3600_000).toISOString(),
      slaSecondsRemaining: (48 - i * 2) * 3600,
      aiScore: makeAiScore(600 + i, {
        explanation: 'Score auto-generado mock.',
      }),
      reporterUserId: null,
      authorUserId: uuidFromIndex('00000003', 100 + i),
      authorEmail,
      authorName: `User ${i + 10}`,
    };
    switch (ct) {
      case 'review':
        return {
          ...base,
          contentType: 'review',
          rating: ((i % 5) + 1) as 1 | 2 | 3 | 4 | 5,
          title: null,
          body: REVIEW_BODIES[i % REVIEW_BODIES.length]!,
          serviceListingId: `listing-${i}`,
        };
      case 'post':
        return {
          ...base,
          contentType: 'post',
          body: POST_BODIES[i % POST_BODIES.length]!,
          attachments: [],
        };
      case 'chat_message':
        return {
          ...base,
          contentType: 'chat_message',
          body: CHAT_BODIES[i % CHAT_BODIES.length]!,
          threadContextSnippet: '[anterior] …',
        };
      case 'profile':
        return {
          ...base,
          contentType: 'profile',
          bio: 'Bio sospechosa por reporte usuario.',
          displayName: `Display ${i}`,
          flaggedFields: ['bio'],
        };
      case 'exercise':
        return {
          ...base,
          contentType: 'exercise',
          exerciseName: `Ejercicio ${i}`,
          description: 'Descripción sospechosa.',
        };
    }
  }),
];

/** Filter helper expone subset filtrado · usado por MSW handler. */
export function filterModerationQueue(params: {
  category?: string;
  severity?: string;
  status?: string;
  slaFilter?: 'breach' | 'warning' | 'ok';
}): ModerationItem[] {
  return MOCK_MODERATION_QUEUE.filter((item) => {
    if (params.category && item.contentType !== params.category) return false;
    if (params.severity && item.severity !== params.severity) return false;
    if (params.status && item.status !== params.status) return false;
    if (params.slaFilter) {
      const sla = item.slaSecondsRemaining;
      if (params.slaFilter === 'breach' && (sla === null || sla > 0)) return false;
      if (params.slaFilter === 'warning' && (sla === null || sla > 24 * 3600 || sla <= 0))
        return false;
      if (params.slaFilter === 'ok' && (sla === null || sla <= 24 * 3600)) return false;
    }
    return true;
  });
}
