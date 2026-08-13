// Agrupación de los deportes del catálogo en las seis secciones del selector
// (Figma 17824-10135): Resistencia · Agua · Fuerza y fitness · Pelota y equipo ·
// Raqueta y precisión · Otros deportes.
//
// El catálogo NO trae categoría: `Sport` es { id, code, name, isActive, colorHex }
// y nada más. La sección, por tanto, la pone el frontend — pero SIN escribir a mano
// la lista de deportes, que es justo lo que este módulo viene a evitar: los deportes
// siguen viniendo de `GET /sports-catalog/sports`, y aquí sólo se dice en qué cajón
// cae cada uno.
//
// Consecuencia buscada: si mañana el back-office da de alta un deporte nuevo, la
// pantalla lo enseña igual — cae en "Otros deportes" en vez de desaparecer. Un mapa
// que decidiera QUÉ deportes se ven volvería a partir el catálogo en dos.
//
// Las claves se comparan normalizadas con `normalizeSportCode`, que replica el
// `CatalogCode.Slugify` del backend. Por eso cada sección lista tanto el slug inglés
// de los fixtures MSW como el nombre canónico en español: la cabecera de
// sports.contract.ts avisa de que `code` puede llegar como nombre ("Natación") y no
// como slug, y no queremos que la sección dependa de cuál de los dos toque.

// Vive DENTRO de shared/sports-catalog y no en la feature que lo estrena porque este
// módulo es, en palabras del guard `audit-catalog-literals`, "el único con derecho a
// nombrar el vocabulario" del catálogo. Un mapa de secciones escrito en una pantalla
// es exactamente la lista suelta que ese guard existe para impedir; aquí convive con
// `GLYPH_BY_SPORT_CODE`, que es el mismo tipo de mapa de presentación.

import { normalizeSportCode } from './sport-presentation';

export interface SportGroupDefinition {
  id: string;
  label: string;
  /** Códigos aceptados, ya normalizados. */
  codes: readonly string[];
}

/** Sección donde cae todo lo que no reconocemos. Nunca se esconde un deporte. */
export const FALLBACK_GROUP_ID = 'otros';

export const SPORT_GROUPS: readonly SportGroupDefinition[] = [
  {
    id: 'resistencia',
    label: 'Resistencia',
    codes: [
      'running',
      'trail',
      'trailrunning',
      'trail-running',
      'cycling',
      'ciclismo',
      'cardio',
      'ski',
      'esqui',
    ],
  },
  {
    id: 'agua',
    label: 'Agua',
    codes: [
      'swimming',
      'natacion',
      'kayak',
      'piraguismo',
      'canoe',
      'canoa',
      'diving',
      'buceo',
      'sailing',
      'vela',
    ],
  },
  {
    id: 'fuerza',
    label: 'Fuerza y fitness',
    codes: [
      'strength',
      'fuerza',
      'crossfit',
      'yoga',
      'pilates',
      'martial-arts',
      'artes-marciales',
      'artes-marc',
    ],
  },
  {
    id: 'pelota',
    label: 'Pelota y equipo',
    codes: [
      'football',
      'futbol',
      'basketball',
      'baloncesto',
      'volleyball',
      'voleibol',
      'handball',
      'balonmano',
      'rugby',
      'baseball',
      'beisbol',
    ],
  },
  {
    id: 'raqueta',
    label: 'Raqueta y precisión',
    codes: [
      'tennis',
      'tenis',
      'table-tennis',
      'tenis-de-mesa',
      'ping-pong',
      'golf',
      'bowling',
      'bolos',
      'fencing',
      'esgrima',
    ],
  },
  {
    id: FALLBACK_GROUP_ID,
    label: 'Otros deportes',
    codes: ['skating', 'patinaje', 'skate', 'equestrian', 'hipica', 'skydiving', 'paracaidismo'],
  },
];

const GROUP_ID_BY_CODE: ReadonlyMap<string, string> = new Map(
  SPORT_GROUPS.flatMap((group) => group.codes.map((code) => [code, group.id] as const)),
);

/** Sección a la que pertenece un `code` del catálogo. Lo desconocido va al cajón final. */
export function sportGroupIdForCode(code: string | null | undefined): string {
  return GROUP_ID_BY_CODE.get(normalizeSportCode(code)) ?? FALLBACK_GROUP_ID;
}
