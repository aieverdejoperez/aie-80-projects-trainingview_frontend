// Mock disputes · 12 disputas mixed states + amounts (algunas <500€ · otras >500€ trigger maker-checker).

import type {
  AdminDisputeDetail,
  AdminDisputeListItem,
  DisputeStatus,
} from '@/features/admin/api/contracts/disputes.contract';

const NOW = Date.now();

function uuid(prefix: string, n: number): string {
  const hex = n.toString(16).padStart(12, '0');
  return `${prefix}-0000-4000-8000-${hex}`;
}

function isoAgo(hours: number): string {
  return new Date(NOW - hours * 3_600_000).toISOString();
}

export const MOCK_DISPUTES: AdminDisputeListItem[] = [
  {
    id: 'dispute-001',
    agreementId: 'agreement-3041',
    status: 'open',
    amountEur: 240,
    ageDays: 3,
    client: {
      id: uuid('00000003', 51),
      email: 'cliente.disputa1@trainingview.test',
      name: 'Lucía Cliente',
      role: 'client',
    },
    professional: {
      id: uuid('00000003', 102),
      email: 'coach.disputa1@trainingview.test',
      name: 'Pablo Coach',
      role: 'professional',
    },
    reasonShort: 'Sesión cancelada sin aviso',
    openedAt: isoAgo(72),
    assignedAdminId: null,
  },
  {
    id: 'dispute-002',
    agreementId: 'agreement-3055',
    status: 'in_review',
    amountEur: 850,
    ageDays: 10,
    client: {
      id: uuid('00000003', 78),
      email: 'cliente.disputa2@trainingview.test',
      name: 'Carlos Cliente',
      role: 'client',
    },
    professional: {
      id: uuid('00000003', 134),
      email: 'coach.disputa2@trainingview.test',
      name: 'Sara Coach',
      role: 'professional',
    },
    reasonShort: 'Plan no entregado tras 4 sesiones pagadas',
    openedAt: isoAgo(240),
    assignedAdminId: '00000001-0000-4000-8000-000000000002',
  },
  {
    id: 'dispute-003',
    agreementId: 'agreement-3082',
    status: 'in_review',
    amountEur: 1200,
    ageDays: 18,
    client: {
      id: uuid('00000003', 23),
      email: 'cliente.disputa3@trainingview.test',
      name: 'Ana Cliente',
      role: 'client',
    },
    professional: {
      id: uuid('00000003', 175),
      email: 'coach.disputa3@trainingview.test',
      name: 'David Coach',
      role: 'professional',
    },
    reasonShort: 'Cobros duplicados durante 3 meses',
    openedAt: isoAgo(432),
    assignedAdminId: '00000001-0000-4000-8000-000000000002',
  },
  {
    id: 'dispute-004',
    agreementId: 'agreement-3091',
    status: 'open',
    amountEur: 95,
    ageDays: 1,
    client: {
      id: uuid('00000003', 45),
      email: 'cliente.disputa4@trainingview.test',
      name: 'Marta Cliente',
      role: 'client',
    },
    professional: {
      id: uuid('00000003', 167),
      email: 'coach.disputa4@trainingview.test',
      name: 'Hugo Coach',
      role: 'professional',
    },
    reasonShort: 'Plan no se ajustó a objetivo solicitado',
    openedAt: isoAgo(20),
    assignedAdminId: null,
  },
  {
    id: 'dispute-005',
    agreementId: 'agreement-3104',
    status: 'pending_approval',
    amountEur: 760,
    ageDays: 14,
    client: {
      id: uuid('00000003', 89),
      email: 'cliente.disputa5@trainingview.test',
      name: 'Elena Cliente',
      role: 'client',
    },
    professional: {
      id: uuid('00000003', 198),
      email: 'coach.disputa5@trainingview.test',
      name: 'Javier Coach',
      role: 'professional',
    },
    reasonShort: 'Compensación al 75% pendiente segundo aprobador',
    openedAt: isoAgo(336),
    assignedAdminId: '00000001-0000-4000-8000-000000000002',
  },
  {
    id: 'dispute-006',
    agreementId: 'agreement-3120',
    status: 'resolved',
    amountEur: 320,
    ageDays: 22,
    client: {
      id: uuid('00000003', 56),
      email: 'cliente.disputa6@trainingview.test',
      name: 'Roberto Cliente',
      role: 'client',
    },
    professional: {
      id: uuid('00000003', 144),
      email: 'coach.disputa6@trainingview.test',
      name: 'Andrea Coach',
      role: 'professional',
    },
    reasonShort: 'Resuelta · compensación 40% al cliente',
    openedAt: isoAgo(528),
    assignedAdminId: '00000001-0000-4000-8000-000000000002',
  },
  {
    id: 'dispute-007',
    agreementId: 'agreement-3133',
    status: 'escalated',
    amountEur: 2400,
    ageDays: 35,
    client: {
      id: uuid('00000003', 12),
      email: 'cliente.disputa7@trainingview.test',
      name: 'Cristina Cliente',
      role: 'client',
    },
    professional: {
      id: uuid('00000003', 161),
      email: 'coach.disputa7@trainingview.test',
      name: 'Diego Coach',
      role: 'professional',
    },
    reasonShort: 'Caso fraude · escalado a Director Comercial',
    openedAt: isoAgo(840),
    assignedAdminId: '00000001-0000-4000-8000-000000000002',
  },
  {
    id: 'dispute-008',
    agreementId: 'agreement-3148',
    status: 'open',
    amountEur: 180,
    ageDays: 4,
    client: {
      id: uuid('00000003', 33),
      email: 'cliente.disputa8@trainingview.test',
      name: 'Laura Cliente',
      role: 'client',
    },
    professional: {
      id: uuid('00000003', 119),
      email: 'coach.disputa8@trainingview.test',
      name: 'Adrián Coach',
      role: 'professional',
    },
    reasonShort: 'Diferencias en calidad de las sesiones online',
    openedAt: isoAgo(96),
    assignedAdminId: null,
  },
  {
    id: 'dispute-009',
    agreementId: 'agreement-3162',
    status: 'open',
    amountEur: 420,
    ageDays: 6,
    client: {
      id: uuid('00000003', 67),
      email: 'cliente.disputa9@trainingview.test',
      name: 'Beatriz Cliente',
      role: 'client',
    },
    professional: {
      id: uuid('00000003', 152),
      email: 'coach.disputa9@trainingview.test',
      name: 'Miguel Coach',
      role: 'professional',
    },
    reasonShort: 'Reembolso solicitado tras 2 sesiones',
    openedAt: isoAgo(144),
    assignedAdminId: null,
  },
  {
    id: 'dispute-010',
    agreementId: 'agreement-3175',
    status: 'in_review',
    amountEur: 590,
    ageDays: 8,
    client: {
      id: uuid('00000003', 91),
      email: 'cliente.disputa10@trainingview.test',
      name: 'Patricia Cliente',
      role: 'client',
    },
    professional: {
      id: uuid('00000003', 113),
      email: 'coach.disputa10@trainingview.test',
      name: 'Sergio Coach',
      role: 'professional',
    },
    reasonShort: 'Coach no responde mensajes desde hace 2 semanas',
    openedAt: isoAgo(192),
    assignedAdminId: '00000001-0000-4000-8000-000000000002',
  },
  {
    id: 'dispute-011',
    agreementId: 'agreement-3189',
    status: 'open',
    amountEur: 70,
    ageDays: 1,
    client: {
      id: uuid('00000003', 28),
      email: 'cliente.disputa11@trainingview.test',
      name: 'Iván Cliente',
      role: 'client',
    },
    professional: {
      id: uuid('00000003', 184),
      email: 'coach.disputa11@trainingview.test',
      name: 'Natalia Coach',
      role: 'professional',
    },
    reasonShort: 'Confusión con periodo de prueba',
    openedAt: isoAgo(8),
    assignedAdminId: null,
  },
  {
    id: 'dispute-012',
    agreementId: 'agreement-3201',
    status: 'open',
    amountEur: 1850,
    ageDays: 12,
    client: {
      id: uuid('00000003', 70),
      email: 'cliente.disputa12@trainingview.test',
      name: 'Manuel Cliente',
      role: 'client',
    },
    professional: {
      id: uuid('00000003', 156),
      email: 'coach.disputa12@trainingview.test',
      name: 'Sofía Coach',
      role: 'professional',
    },
    reasonShort: 'Cobro de 6 meses sin servicio prestado',
    openedAt: isoAgo(288),
    assignedAdminId: null,
  },
];

export function buildDisputeDetail(id: string): AdminDisputeDetail | null {
  const item = MOCK_DISPUTES.find((d) => d.id === id);
  if (!item) return null;
  return {
    ...item,
    reasonFull: `${item.reasonShort}. Cliente alega que el servicio acordado no se ha prestado conforme a lo pactado en el agreement ${item.agreementId}. Adjunta capturas + comunicaciones email. Profesional indica que sí se han realizado todas las sesiones contratadas y rechaza la disputa.`,
    timeline: [
      {
        id: `${id}-tl-001`,
        at: item.openedAt,
        actor: 'client',
        actorName: item.client.name,
        kind: 'message',
        body: `Disputa abierta · "${item.reasonShort}"`,
      },
      {
        id: `${id}-tl-002`,
        at: new Date(new Date(item.openedAt).getTime() + 2 * 3_600_000).toISOString(),
        actor: 'system',
        actorName: null,
        kind: 'status_change',
        body: 'Notificación enviada al profesional para responder en 72h.',
      },
      {
        id: `${id}-tl-003`,
        at: new Date(new Date(item.openedAt).getTime() + 18 * 3_600_000).toISOString(),
        actor: 'professional',
        actorName: item.professional.name,
        kind: 'message',
        body: 'He prestado todas las sesiones acordadas según el plan inicial. Adjunto capturas de los entrenamientos enviados.',
      },
      ...(item.assignedAdminId
        ? [
            {
              id: `${id}-tl-004`,
              at: new Date(new Date(item.openedAt).getTime() + 48 * 3_600_000).toISOString(),
              actor: 'admin' as const,
              actorName: 'Carles Siles',
              kind: 'admin_action' as const,
              body: 'Mediador asignado · revisando evidencia.',
            },
          ]
        : []),
      ...(item.status === 'pending_approval' || item.status === 'resolved'
        ? [
            {
              id: `${id}-tl-005`,
              at: isoAgo(2),
              actor: 'admin' as const,
              actorName: 'Carles Siles',
              kind: 'admin_action' as const,
              body:
                item.status === 'resolved'
                  ? 'Resolución aplicada · compensación 40% al cliente.'
                  : 'Resolución propuesta 75% · esperando segundo admin (maker-checker >500€).',
            },
          ]
        : []),
    ],
    evidence: [
      {
        id: `${id}-ev-001`,
        filename: 'agreement.pdf',
        mime: 'application/pdf',
        sizeKb: 320,
        uploadedBy: 'system',
        uploadedAt: item.openedAt,
      } as never,
      {
        id: `${id}-ev-002`,
        filename: 'comunicaciones.zip',
        mime: 'application/zip',
        sizeKb: 1840,
        uploadedBy: 'client',
        uploadedAt: new Date(new Date(item.openedAt).getTime() + 6 * 3_600_000).toISOString(),
      } as never,
    ],
    resolution:
      item.status === 'pending_approval'
        ? {
            compensationPct: 75,
            compensationAmountEur: item.amountEur * 0.75,
            reason: 'Compensación 75% por incumplimiento parcial · pendiente checker.',
            resolvedByAdminId: '00000001-0000-4000-8000-000000000002',
            checkerAdminId: null,
            decidedAt: null,
          }
        : item.status === 'resolved'
          ? {
              compensationPct: 40,
              compensationAmountEur: item.amountEur * 0.4,
              reason: 'Compensación 40% acordada tras revisar evidencia bilateral.',
              resolvedByAdminId: '00000001-0000-4000-8000-000000000002',
              checkerAdminId: null,
              decidedAt: isoAgo(48),
            }
          : null,
  };
}

export function filterDisputes(params: {
  status?: DisputeStatus;
  aging?: 'fresh' | 'stale' | 'critical';
}): AdminDisputeListItem[] {
  return MOCK_DISPUTES.filter((d) => {
    if (params.status && d.status !== params.status) return false;
    if (params.aging) {
      if (params.aging === 'fresh' && d.ageDays > 7) return false;
      if (params.aging === 'stale' && (d.ageDays < 7 || d.ageDays > 30)) return false;
      if (params.aging === 'critical' && d.ageDays <= 30) return false;
    }
    return true;
  });
}
