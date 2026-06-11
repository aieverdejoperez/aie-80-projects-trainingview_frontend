// Mock fixtures · Sports Catalog admin (Catálogo de deportes).
// Replican el shape real de BackofficeApi SportsCatalog (camelCase, GUIDs).
// Datos coherentes entre sí: las disciplinas/ejercicios/factores referencian
// los GUIDs de los deportes y categorías declarados aquí.

import type {
  Discipline,
  Exercise,
  Factor,
  FactorCategory,
  Sport,
  SupportedLocale,
} from '@/features/admin/api/contracts/sports-catalog.contract';

// ── Sport GUIDs (estables · referenciados por el resto del catálogo) ──────────
const SPORT_RUNNING = '11111111-1111-1111-1111-111111111101';
const SPORT_CYCLING = '11111111-1111-1111-1111-111111111102';
const SPORT_SWIMMING = '11111111-1111-1111-1111-111111111103';
const SPORT_TRIATHLON = '11111111-1111-1111-1111-111111111104';
const SPORT_STRENGTH = '11111111-1111-1111-1111-111111111105';

// ── Factor category GUIDs ─────────────────────────────────────────────────────
const CAT_PHYSIO = '22222222-2222-2222-2222-222222222201';
const CAT_TECHNIQUE = '22222222-2222-2222-2222-222222222202';
const CAT_ENVIRONMENT = '22222222-2222-2222-2222-222222222203';

// ── Exercise GUIDs ────────────────────────────────────────────────────────────
const EX_EASY_RUN = '33333333-3333-3333-3333-333333333301';
const EX_INTERVALS = '33333333-3333-3333-3333-333333333302';
const EX_LONG_RIDE = '33333333-3333-3333-3333-333333333303';
const EX_FTP_TEST = '33333333-3333-3333-3333-333333333304';
const EX_FREESTYLE = '33333333-3333-3333-3333-333333333305';
const EX_SQUAT = '33333333-3333-3333-3333-333333333306';
const EX_DEADLIFT = '33333333-3333-3333-3333-333333333307';

// ── Factor GUIDs ──────────────────────────────────────────────────────────────
const FACTOR_HR = '44444444-4444-4444-4444-444444444401';
const FACTOR_POWER = '44444444-4444-4444-4444-444444444402';
const FACTOR_PACE = '44444444-4444-4444-4444-444444444403';
const FACTOR_ALTITUDE = '44444444-4444-4444-4444-444444444404';
const FACTOR_TECHNIQUE = '44444444-4444-4444-4444-444444444405';

// ── Factor categories (read · pobla el select de categoría del form Factor) ──
// GUIDs == los categoryId referenciados por MOCK_FACTORS para coherencia.
export const MOCK_FACTOR_CATEGORIES: FactorCategory[] = [
  { id: CAT_PHYSIO, name: 'Fisiología' },
  { id: CAT_TECHNIQUE, name: 'Técnica' },
  { id: CAT_ENVIRONMENT, name: 'Entorno' },
];

export const MOCK_SPORTS: Sport[] = [
  { id: SPORT_RUNNING, name: 'Running' },
  { id: SPORT_CYCLING, name: 'Cycling' },
  { id: SPORT_SWIMMING, name: 'Swimming' },
  { id: SPORT_TRIATHLON, name: 'Triathlon' },
  { id: SPORT_STRENGTH, name: 'Strength' },
];

export const MOCK_DISCIPLINES: Discipline[] = [
  {
    id: '55555555-5555-5555-5555-555555555501',
    sportId: SPORT_RUNNING,
    name: 'Road Running',
    exerciseIds: [EX_EASY_RUN, EX_INTERVALS],
  },
  {
    id: '55555555-5555-5555-5555-555555555502',
    sportId: SPORT_RUNNING,
    name: 'Trail Running',
    exerciseIds: [EX_EASY_RUN],
  },
  {
    id: '55555555-5555-5555-5555-555555555503',
    sportId: SPORT_CYCLING,
    name: 'Road Cycling',
    exerciseIds: [EX_LONG_RIDE, EX_FTP_TEST],
  },
  {
    id: '55555555-5555-5555-5555-555555555504',
    sportId: SPORT_SWIMMING,
    name: 'Pool Swimming',
    exerciseIds: [EX_FREESTYLE],
  },
  {
    id: '55555555-5555-5555-5555-555555555505',
    sportId: SPORT_STRENGTH,
    name: 'Powerlifting',
    exerciseIds: [EX_SQUAT, EX_DEADLIFT],
  },
];

export const MOCK_EXERCISES: Exercise[] = [
  {
    id: EX_EASY_RUN,
    sportId: SPORT_RUNNING,
    name: 'Easy Run',
    requiredFactorIds: [FACTOR_HR, FACTOR_PACE],
  },
  {
    id: EX_INTERVALS,
    sportId: SPORT_RUNNING,
    name: 'Track Intervals',
    requiredFactorIds: [FACTOR_HR, FACTOR_PACE],
  },
  {
    id: EX_LONG_RIDE,
    sportId: SPORT_CYCLING,
    name: 'Long Ride',
    requiredFactorIds: [FACTOR_POWER, FACTOR_HR],
  },
  {
    id: EX_FTP_TEST,
    sportId: SPORT_CYCLING,
    name: 'FTP Test',
    requiredFactorIds: [FACTOR_POWER],
  },
  {
    id: EX_FREESTYLE,
    sportId: SPORT_SWIMMING,
    name: 'Freestyle Drills',
    requiredFactorIds: [FACTOR_TECHNIQUE, FACTOR_HR],
  },
  {
    id: EX_SQUAT,
    sportId: SPORT_STRENGTH,
    name: 'Back Squat',
    requiredFactorIds: [FACTOR_TECHNIQUE],
  },
  {
    id: EX_DEADLIFT,
    sportId: SPORT_STRENGTH,
    name: 'Deadlift',
    requiredFactorIds: [FACTOR_TECHNIQUE],
  },
];

export const MOCK_FACTORS: Factor[] = [
  {
    id: FACTOR_HR,
    categoryId: CAT_PHYSIO,
    name: 'Heart Rate',
    applicableSportIds: [],
    appliesToAllSports: true,
  },
  {
    id: FACTOR_POWER,
    categoryId: CAT_PHYSIO,
    name: 'Power (W)',
    applicableSportIds: [SPORT_CYCLING, SPORT_TRIATHLON],
    appliesToAllSports: false,
  },
  {
    id: FACTOR_PACE,
    categoryId: CAT_PHYSIO,
    name: 'Pace',
    applicableSportIds: [SPORT_RUNNING, SPORT_SWIMMING, SPORT_TRIATHLON],
    appliesToAllSports: false,
  },
  {
    id: FACTOR_ALTITUDE,
    categoryId: CAT_ENVIRONMENT,
    name: 'Altitude',
    applicableSportIds: [SPORT_RUNNING, SPORT_CYCLING],
    appliesToAllSports: false,
  },
  {
    id: FACTOR_TECHNIQUE,
    categoryId: CAT_TECHNIQUE,
    name: 'Technique',
    applicableSportIds: [],
    appliesToAllSports: true,
  },
];

export const MOCK_SUPPORTED_LOCALES: SupportedLocale[] = [
  {
    code: 'en',
    label: 'English',
    fallbackLocale: null,
    isActive: true,
    isSource: true,
    sortOrder: 0,
  },
  {
    code: 'es',
    label: 'Español',
    fallbackLocale: 'en',
    isActive: true,
    isSource: false,
    sortOrder: 1,
  },
  {
    code: 'ca',
    label: 'Català',
    fallbackLocale: 'es',
    isActive: true,
    isSource: false,
    sortOrder: 2,
  },
  {
    code: 'fr',
    label: 'Français',
    fallbackLocale: 'en',
    isActive: true,
    isSource: false,
    sortOrder: 3,
  },
];
