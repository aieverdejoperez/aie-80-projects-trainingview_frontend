// Mock fixtures · Coupons + KYC/KYB admin (R025.C14 + R025.C15).

import type { Coupon, KycAdmin } from '@/features/admin/api/contracts/promo-kyc.contract';

// ─── Coupons (BillingSales · shape CouponView real) ─────────────

const NOW = Date.now();

/** Devuelve "YYYY-MM-DD" desplazado N días desde hoy (DateOnly del backend). */
function dateOnly(daysFromNow: number): string {
  return new Date(NOW + daysFromNow * 86400000).toISOString().slice(0, 10);
}

// Mutable: el handler POST/PUT muta este array para que la lista refleje los
// cambios sin recargar (paridad con el comportamiento del backend real).
export const MOCK_COUPONS: Coupon[] = [
  {
    id: '0a000001-0000-4000-8000-000000000001',
    code: 'TRAIN30',
    discountType: 'Percent',
    discountValue: 30,
    startsOn: dateOnly(-14),
    expiresOn: dateOnly(60),
    maxRedemptions: 5000,
    redemptionCount: 1240,
    isActive: true,
    validForPlans: null,
  },
  {
    id: '0a000001-0000-4000-8000-000000000002',
    code: 'WELCOME50',
    discountType: 'Percent',
    discountValue: 50,
    startsOn: dateOnly(-60),
    expiresOn: dateOnly(365),
    maxRedemptions: null,
    redemptionCount: 8420,
    isActive: true,
    validForPlans: ['athlete_premium'],
  },
  {
    id: '0a000001-0000-4000-8000-000000000003',
    code: 'CLUB100',
    discountType: 'Amount',
    discountValue: 100,
    startsOn: dateOnly(-30),
    expiresOn: dateOnly(30),
    maxRedemptions: 200,
    redemptionCount: 67,
    isActive: true,
    validForPlans: ['club_premium', 'club_elite'],
  },
  {
    id: '0a000001-0000-4000-8000-000000000004',
    code: 'COACH7',
    discountType: 'Amount',
    discountValue: 7,
    startsOn: dateOnly(-7),
    expiresOn: dateOnly(14),
    maxRedemptions: 1000,
    redemptionCount: 84,
    isActive: true,
    validForPlans: ['coach_pro'],
  },
  {
    id: '0a000001-0000-4000-8000-000000000005',
    code: 'DISTLOCAL10',
    discountType: 'Percent',
    discountValue: 10,
    startsOn: dateOnly(-90),
    expiresOn: null,
    maxRedemptions: null,
    redemptionCount: 312,
    isActive: true,
    validForPlans: null,
  },
  {
    id: '0a000001-0000-4000-8000-000000000006',
    code: 'EARLYPREMIUM',
    discountType: 'Percent',
    discountValue: 30,
    startsOn: dateOnly(-200),
    expiresOn: dateOnly(-30),
    maxRedemptions: 500,
    redemptionCount: 500,
    isActive: false,
    validForPlans: null,
  },
  {
    id: '0a000001-0000-4000-8000-000000000007',
    code: 'SUMMER22',
    discountType: 'Percent',
    discountValue: 22,
    startsOn: dateOnly(30),
    expiresOn: dateOnly(90),
    maxRedemptions: 2000,
    redemptionCount: 0,
    isActive: false,
    validForPlans: null,
  },
];

// ─── KYC / KYB ──────────────────────────────────────────────────

function ageMs(daysAgo: number, hoursAgo = 0): number {
  return daysAgo * 86400000 + hoursAgo * 3600000;
}

export const MOCK_KYC_ADMIN: KycAdmin = {
  queueCounts: {
    professional: 3,
    distributor: 2,
    advertiser: 1,
    kyb_organization: 2,
  },
  slaBreachCount: 2,
  cases: [
    // Professional · low risk · <24h
    {
      id: 'kyc-001',
      queueType: 'professional',
      userId: '00000020-0000-4000-8000-000000000001',
      userEmail: 'dra.castillo@clinicasport.es',
      provider: 'veriff',
      providerSessionId: 'vrf_5cQ8KjL',
      submittedAt: new Date(NOW - ageMs(0, 6)).toISOString(),
      ageMs: ageMs(0, 6),
      status: 'pending',
      extractedData: {
        fullName: 'María Castillo Ruiz',
        documentType: 'dni',
        documentNumber: '12345678X',
        dateOfBirth: '1985-03-12',
        country: 'ES',
        orgLegalName: 'Clínica Sport Madrid SL',
        vatNumber: 'B-87654321',
      },
      riskScore: { level: 'low', score: 12, flags: [] },
      documentUrls: [
        'https://veriff.com/sessions/vrf_5cQ8KjL/doc-front',
        'https://veriff.com/sessions/vrf_5cQ8KjL/doc-back',
        'https://veriff.com/sessions/vrf_5cQ8KjL/selfie',
      ],
    },
    // Professional · medium risk · 36h
    {
      id: 'kyc-002',
      queueType: 'professional',
      userId: '00000020-0000-4000-8000-000000000002',
      userEmail: 'fisio.gomez@example.com',
      provider: 'veriff',
      providerSessionId: 'vrf_8mNq2Rs',
      submittedAt: new Date(NOW - ageMs(1, 12)).toISOString(),
      ageMs: ageMs(1, 12),
      status: 'in_review',
      extractedData: {
        fullName: 'Antonio Gómez Pérez',
        documentType: 'dni',
        documentNumber: '23456789Y',
        dateOfBirth: '1978-11-04',
        country: 'ES',
        orgLegalName: null,
        vatNumber: null,
      },
      riskScore: {
        level: 'medium',
        score: 48,
        flags: ['Document quality low (60%)'],
      },
      documentUrls: ['https://veriff.com/sessions/vrf_8mNq2Rs/doc'],
    },
    // Professional · high risk · >72h SLA breach
    {
      id: 'kyc-003',
      queueType: 'professional',
      userId: '00000020-0000-4000-8000-000000000003',
      userEmail: 'nutricionista.lopez@example.com',
      provider: 'sumsub',
      providerSessionId: 'sub_3kP4xT',
      submittedAt: new Date(NOW - ageMs(4, 0)).toISOString(),
      ageMs: ageMs(4, 0),
      status: 'pending',
      extractedData: {
        fullName: 'Sandra López Cervantes',
        documentType: 'dni',
        documentNumber: '34567890Z',
        dateOfBirth: '1990-07-22',
        country: 'ES',
        orgLegalName: null,
        vatNumber: null,
      },
      riskScore: {
        level: 'high',
        score: 78,
        flags: ['PEP match (politically exposed person)', 'Adverse media match (1 hit)'],
      },
      documentUrls: ['https://sumsub.com/applicants/sub_3kP4xT/doc'],
    },
    // Distributor · low risk · 18h
    {
      id: 'kyc-004',
      queueType: 'distributor',
      userId: '00000020-0000-4000-8000-000000000004',
      userEmail: 'lopez@distribuidoraiberica.es',
      provider: 'veriff',
      providerSessionId: 'vrf_2dW7Pq',
      submittedAt: new Date(NOW - ageMs(0, 18)).toISOString(),
      ageMs: ageMs(0, 18),
      status: 'pending',
      extractedData: {
        fullName: 'Manuel López Andrés',
        documentType: 'dni',
        documentNumber: '45678901A',
        dateOfBirth: '1972-09-15',
        country: 'ES',
        orgLegalName: 'Distribuidora Ibérica TrainingView SL',
        vatNumber: 'B-12345678',
      },
      riskScore: { level: 'low', score: 18, flags: [] },
      documentUrls: ['https://veriff.com/sessions/vrf_2dW7Pq/doc'],
    },
    // Distributor · medium · 60h
    {
      id: 'kyc-005',
      queueType: 'distributor',
      userId: '00000020-0000-4000-8000-000000000005',
      userEmail: 'sales@distrocoach.fr',
      provider: 'sumsub',
      providerSessionId: 'sub_9hY1Mn',
      submittedAt: new Date(NOW - ageMs(2, 12)).toISOString(),
      ageMs: ageMs(2, 12),
      status: 'in_review',
      extractedData: {
        fullName: 'Pierre Dubois',
        documentType: 'passport',
        documentNumber: 'FR-987654321',
        dateOfBirth: '1980-05-30',
        country: 'FR',
        orgLegalName: 'DistroCoach SARL',
        vatNumber: 'FR-98765432101',
      },
      riskScore: {
        level: 'medium',
        score: 42,
        flags: ['New entity <6 months old'],
      },
      documentUrls: ['https://sumsub.com/applicants/sub_9hY1Mn/doc'],
    },
    // Advertiser · low · 12h
    {
      id: 'kyc-006',
      queueType: 'advertiser',
      userId: '00000020-0000-4000-8000-000000000006',
      userEmail: 'media@brandsport.com',
      provider: 'veriff',
      providerSessionId: 'vrf_6tH3Bx',
      submittedAt: new Date(NOW - ageMs(0, 12)).toISOString(),
      ageMs: ageMs(0, 12),
      status: 'pending',
      extractedData: {
        fullName: 'Lucia Bianchi',
        documentType: 'tax_id',
        documentNumber: 'IT-11223344556',
        dateOfBirth: null,
        country: 'IT',
        orgLegalName: 'BrandSport Italy SRL',
        vatNumber: 'IT-11223344556',
      },
      riskScore: { level: 'low', score: 22, flags: [] },
      documentUrls: ['https://veriff.com/sessions/vrf_6tH3Bx/doc'],
    },
    // KYB Organization · medium · 30h
    {
      id: 'kyc-007',
      queueType: 'kyb_organization',
      userId: '00000020-0000-4000-8000-000000000007',
      userEmail: 'admin@cn-barcelona.cat',
      provider: 'sumsub',
      providerSessionId: 'sub_4fA8Vc',
      submittedAt: new Date(NOW - ageMs(1, 6)).toISOString(),
      ageMs: ageMs(1, 6),
      status: 'in_review',
      extractedData: {
        fullName: 'Jordi Puig Massana',
        documentType: 'dni',
        documentNumber: '56789012B',
        dateOfBirth: '1965-04-08',
        country: 'ES',
        orgLegalName: 'Club Natació Barcelona',
        vatNumber: 'G-58432109',
      },
      riskScore: {
        level: 'medium',
        score: 38,
        flags: ['Beneficial owners chain partial (2 of 3 ID confirmed)'],
      },
      documentUrls: ['https://sumsub.com/applicants/sub_4fA8Vc/doc'],
    },
    // KYB · high risk · >72h SLA breach
    {
      id: 'kyc-008',
      queueType: 'kyb_organization',
      userId: '00000020-0000-4000-8000-000000000008',
      userEmail: 'team@runclubsalou.cat',
      provider: 'sumsub',
      providerSessionId: 'sub_7uK0Lz',
      submittedAt: new Date(NOW - ageMs(5, 0)).toISOString(),
      ageMs: ageMs(5, 0),
      status: 'info_requested',
      extractedData: {
        fullName: 'Marc Ribas Vidal',
        documentType: 'nie',
        documentNumber: 'X-9876543C',
        dateOfBirth: '1989-12-03',
        country: 'ES',
        orgLegalName: 'Run Club Salou',
        vatNumber: 'G-65432187',
      },
      riskScore: {
        level: 'high',
        score: 72,
        flags: [
          'Beneficial owners chain incomplete (4 not ID confirmed)',
          'Adverse media match · founder',
          'High-risk country in shareholding (>2 hops)',
        ],
      },
      documentUrls: ['https://sumsub.com/applicants/sub_7uK0Lz/doc'],
    },
  ],
};
