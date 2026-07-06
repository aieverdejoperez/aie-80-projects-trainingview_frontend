// Mock fixture builder · 200 users con distribución realista (roles, planes, países, KYC, 2FA).

import type { AdminUserListItem } from '@/features/admin/api/contracts/users.contract';

const FIRST_NAMES = [
  'Marta',
  'Carlos',
  'Lucía',
  'Pablo',
  'Ana',
  'Javier',
  'Elena',
  'David',
  'Sara',
  'Miguel',
  'Laura',
  'Adrián',
  'Andrea',
  'Hugo',
  'Paula',
  'Daniel',
  'Beatriz',
  'Roberto',
  'Cristina',
  'Iván',
  'Natalia',
  'Sergio',
  'Patricia',
  'Diego',
  'Marina',
  'Álvaro',
  'Carmen',
  'Raúl',
  'Sofía',
  'Manuel',
];

const LAST_NAMES = [
  'García',
  'Pérez',
  'López',
  'Martínez',
  'Sánchez',
  'Rodríguez',
  'Fernández',
  'Gómez',
  'Martín',
  'Jiménez',
  'Ruiz',
  'Hernández',
  'Díaz',
  'Moreno',
  'Álvarez',
  'Romero',
  'Alonso',
  'Gutiérrez',
  'Navarro',
  'Torres',
  'Domínguez',
  'Vázquez',
  'Ramos',
  'Gil',
  'Ramírez',
  'Serrano',
  'Blanco',
  'Suárez',
  'Molina',
  'Morales',
];

const COUNTRIES = ['ES', 'FR', 'IT', 'PT', 'DE', 'GB', 'US', 'MX', 'AR', 'BR'];
const ROLES = [
  ['athlete'],
  ['athlete', 'coach'],
  ['athlete', 'health_professional'],
  ['athlete', 'org_admin'],
  ['athlete', 'business_owner'],
  ['athlete', 'distributor'],
];
const PLANS = [
  'free',
  'athlete_basic',
  'athlete_premium',
  'coach_basic',
  'coach_pro',
  'coach_elite',
  'club_basic',
];
const KYC_STATUSES: AdminUserListItem['kycStatus'][] = ['verified', 'pending', 'rejected', 'na'];

// Hash determinista para reproducibilidad de mocks
function seedRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function uuidFromIndex(idx: number): string {
  const hex = idx.toString(16).padStart(12, '0');
  return `00000003-0000-4000-8000-${hex}`;
}

export function buildMockUsers(count: number): AdminUserListItem[] {
  const rand = seedRandom(42);
  const now = Date.now();
  const items: AdminUserListItem[] = [];

  for (let i = 0; i < count; i++) {
    const fn = FIRST_NAMES[Math.floor(rand() * FIRST_NAMES.length)] ?? 'User';
    const ln = LAST_NAMES[Math.floor(rand() * LAST_NAMES.length)] ?? 'Anonymous';
    const name = `${fn} ${ln}`;
    const emailLocal = `${fn}.${ln}${i}`.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
    const email = `${emailLocal}@trainingview.test`;
    const roles = ROLES[Math.floor(rand() * ROLES.length)] ?? ['athlete'];
    const plan = PLANS[Math.floor(rand() * PLANS.length)] ?? 'free';
    const country = COUNTRIES[Math.floor(rand() * COUNTRIES.length)] ?? 'ES';
    const kycStatus = KYC_STATUSES[Math.floor(rand() * KYC_STATUSES.length)] ?? 'na';
    const is2faEnabled = rand() > 0.55;
    const isActive = rand() > 0.05;
    const hasActiveSession = isActive && rand() > 0.35;
    const createdDaysAgo = Math.floor(rand() * 720);
    const lastLoginDaysAgo = Math.floor(rand() * Math.max(createdDaysAgo, 1));
    const lastLoginAt =
      rand() > 0.1 ? new Date(now - lastLoginDaysAgo * 24 * 60 * 60 * 1000).toISOString() : null;

    items.push({
      id: uuidFromIndex(i + 1),
      email,
      name,
      avatarUrl: null,
      roles,
      plan,
      country,
      isActive,
      hasActiveSession,
      is2faEnabled,
      kycStatus,
      lastLoginAt,
      createdAt: new Date(now - createdDaysAgo * 24 * 60 * 60 * 1000).toISOString(),
    });
  }
  return items;
}

export const MOCK_USERS_DATASET = buildMockUsers(200);

/** Lookup detallado para drawer · enriquece con campos adicionales. */
export function getMockUserDetail(id: string) {
  const item = MOCK_USERS_DATASET.find((u) => u.id === id);
  if (!item) return null;
  return {
    ...item,
    phone: null,
    locale: 'es-ES',
    timezone: 'Europe/Madrid',
    isMinor: false,
    initialIntent: 'athlete' as const,
    subscriptionsCount: Math.floor(Math.random() * 3),
    reviewsReceived: Math.floor(Math.random() * 12),
    reportsReceived: Math.floor(Math.random() * 4),
    internalNotes: '',
  };
}
