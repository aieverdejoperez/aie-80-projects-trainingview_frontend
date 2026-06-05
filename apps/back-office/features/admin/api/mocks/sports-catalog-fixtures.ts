import type {
  SportsCatalogDiscipline,
  SportsCatalogDisciplineTranslation,
  SportsCatalogSport,
} from '@/features/admin/api/contracts/sports-catalog.contract';

const SOURCE_LOCALE = 'es';
const NOW = new Date().toISOString();

const sports: SportsCatalogSport[] = [
  { id: '11111111-1111-4111-8111-111111111111', name: 'Swimming' },
  { id: '22222222-2222-4222-8222-222222222222', name: 'Cycling' },
  { id: '33333333-3333-4333-8333-333333333333', name: 'Running' },
  { id: '44444444-4444-4444-8444-444444444444', name: 'Strength' },
  { id: '55555555-5555-4555-8555-555555555555', name: 'Trail' },
  { id: '66666666-6666-4666-8666-666666666666', name: 'Triathlon' },
  { id: '77777777-7777-4777-8777-777777777777', name: 'Kayak' },
  { id: '88888888-8888-4888-8888-888888888888', name: 'Hiking' },
];

type DisciplineTranslationMap = Record<string, SportsCatalogDisciplineTranslation[]>;

const disciplines: SportsCatalogDiscipline[] = [
  {
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    sportId: sports[0]!.id,
    name: 'Piscina 25m',
    exerciseIds: [],
  },
  {
    id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    sportId: sports[0]!.id,
    name: 'Aguas abiertas',
    exerciseIds: [],
  },
  {
    id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    sportId: sports[1]!.id,
    name: 'Ruta',
    exerciseIds: [],
  },
  {
    id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    sportId: sports[1]!.id,
    name: 'MTB',
    exerciseIds: [],
  },
  {
    id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
    sportId: sports[2]!.id,
    name: 'Road',
    exerciseIds: [],
  },
  {
    id: 'ffffffff-ffff-4fff-8fff-ffffffffffff',
    sportId: sports[4]!.id,
    name: 'Short trail',
    exerciseIds: [],
  },
];

const disciplineTranslations: DisciplineTranslationMap = {
  [disciplines[0]!.id]: [
    {
      entityType: 'discipline',
      entityId: disciplines[0]!.id,
      locale: SOURCE_LOCALE,
      isSource: true,
      name: 'Piscina 25m',
      updatedAt: NOW,
    },
    {
      entityType: 'discipline',
      entityId: disciplines[0]!.id,
      locale: 'en',
      isSource: false,
      name: '25m pool',
      updatedAt: NOW,
    },
  ],
  [disciplines[1]!.id]: [
    {
      entityType: 'discipline',
      entityId: disciplines[1]!.id,
      locale: SOURCE_LOCALE,
      isSource: true,
      name: 'Aguas abiertas',
      updatedAt: NOW,
    },
    {
      entityType: 'discipline',
      entityId: disciplines[1]!.id,
      locale: 'en',
      isSource: false,
      name: 'Open water',
      updatedAt: NOW,
    },
  ],
  [disciplines[2]!.id]: [
    {
      entityType: 'discipline',
      entityId: disciplines[2]!.id,
      locale: SOURCE_LOCALE,
      isSource: true,
      name: 'Ruta',
      updatedAt: NOW,
    },
  ],
  [disciplines[3]!.id]: [
    {
      entityType: 'discipline',
      entityId: disciplines[3]!.id,
      locale: SOURCE_LOCALE,
      isSource: true,
      name: 'MTB',
      updatedAt: NOW,
    },
  ],
  [disciplines[4]!.id]: [
    {
      entityType: 'discipline',
      entityId: disciplines[4]!.id,
      locale: SOURCE_LOCALE,
      isSource: true,
      name: 'Road',
      updatedAt: NOW,
    },
  ],
  [disciplines[5]!.id]: [
    {
      entityType: 'discipline',
      entityId: disciplines[5]!.id,
      locale: SOURCE_LOCALE,
      isSource: true,
      name: 'Short trail',
      updatedAt: NOW,
    },
  ],
};

export function listSportsCatalogSportsFixture(): SportsCatalogSport[] {
  return sports.map((sport) => ({ ...sport }));
}

export function listSportsCatalogDisciplinesFixture(): SportsCatalogDiscipline[] {
  return disciplines.map((discipline) => ({
    ...discipline,
    exerciseIds: [...discipline.exerciseIds],
  }));
}

export function getSportsCatalogDisciplineFixture(id: string): SportsCatalogDiscipline | undefined {
  const discipline = disciplines.find((item) => item.id === id);
  if (!discipline) return undefined;
  return { ...discipline, exerciseIds: [...discipline.exerciseIds] };
}

export function getSportsCatalogDisciplineTranslationsFixture(
  id: string,
):
  | { entityType: 'discipline'; entityId: string; items: SportsCatalogDisciplineTranslation[] }
  | undefined {
  const items = disciplineTranslations[id];
  if (!items) return undefined;
  return {
    entityType: 'discipline',
    entityId: id,
    items: items.map((item) => ({ ...item })),
  };
}

export function createSportsCatalogDisciplineFixture(body: {
  sportId: string;
  name: string;
  exerciseIds?: string[];
}): SportsCatalogDiscipline {
  const discipline: SportsCatalogDiscipline = {
    id: crypto.randomUUID(),
    sportId: body.sportId,
    name: body.name.trim(),
    exerciseIds: [...(body.exerciseIds ?? [])],
  };
  disciplines.unshift(discipline);
  disciplineTranslations[discipline.id] = [
    {
      entityType: 'discipline',
      entityId: discipline.id,
      locale: SOURCE_LOCALE,
      isSource: true,
      name: discipline.name,
      updatedAt: new Date().toISOString(),
    },
  ];
  return { ...discipline, exerciseIds: [...discipline.exerciseIds] };
}

export function updateSportsCatalogDisciplineFixture(
  id: string,
  body: {
    sportId: string;
    name: string;
    exerciseIds?: string[];
  },
): SportsCatalogDiscipline | undefined {
  const discipline = disciplines.find((item) => item.id === id);
  if (!discipline) return undefined;
  discipline.sportId = body.sportId;
  discipline.name = body.name.trim();
  discipline.exerciseIds = [...(body.exerciseIds ?? [])];

  const translations = disciplineTranslations[id];
  if (translations) {
    const source = translations.find((item) => item.isSource);
    if (source) {
      source.name = discipline.name;
      source.updatedAt = new Date().toISOString();
    }
  }

  return { ...discipline, exerciseIds: [...discipline.exerciseIds] };
}
