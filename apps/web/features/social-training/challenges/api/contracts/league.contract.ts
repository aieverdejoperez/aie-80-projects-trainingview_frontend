// API contract — SOCIAL TRAINING · LA LIGA (S7, `19150:7769`).
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ ESTE FICHERO EXISTE HOY Y NO EXISTÍA AYER
//
// La liga es el bloque MÁS GRANDE del nodo S7 —237 px de los 744— y llevaba meses
// declarado como hueco: «no existe ningún dato de ligas: ni división, ni jornada, ni
// puesto». Era cierto y era una descripción, no una decisión. Medido el 30-08-2026:
// `grep` de `league|division|standings|leaderboard|ranking` sobre todo
// `backend/src/Apps/AppApi/Endpoints/` = 0 resultados, y 0 también en todos los contratos
// de `features/`.
//
// Se crea. Este contrato + su mock son la SPEC EJECUTABLE que el backend implementará,
// igual que hace el muro. Rutas previstas (el prefijo /api/v1 lo pone `apiClient`):
//
//   GET  social-training/league        → { league }  (`league: null` = no estás en ninguna)
//   POST social-training/league/leave  → { league: null }
//
// ─────────────────────────────────────────────────────────────────────────────
// LAS TRES DECISIONES QUE NO SON OBVIAS
//
// 1. LOS TRES TRAMOS VIENEN DEL SERVIDOR, NO SE DERIVAN AQUÍ. Cuántas plazas ascienden y
//    cuántas bajan es una REGLA de la liga, no una cuenta: cambia por división y por
//    tamaño de grupo. Derivarla en el cliente sería inventarse la regla y acertar por
//    casualidad mientras el grupo tenga 20 personas.
//
// 2. LA NOTA DE CADA TRAMO ES UNA UNIÓN DISCRIMINADA, no un string suelto. El nodo escribe
//    tres cosas distintas —«Ana lleva 512 km», «Te faltan 38 km para el 3º», «Nadie de tus
//    amigos»— y cada una necesita sus propios números para poder traducirse y para no
//    quedarse rancia. Un `note: string` obliga al servidor a redactar en español.
//
// 3. `myRank` VIVE EN LA LIGA, no en el miembro. Es la respuesta a «¿cómo voy?», que es la
//    pregunta por la que se abre esta pantalla, y tenerlo arriba evita buscar el `isMe`
//    entre los miembros para pintar un chip de la cabecera.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';
import { respaldoDeDesarrollo } from '../../../api/respaldo-de-desarrollo';

import fixture from '../mocks/fixtures/league.json';

/** Las cuatro divisiones. Coinciden con los tokens `--color-tier-*` que ya existen. */
export const LeagueDivisionSchema = z.enum(['bronce', 'plata', 'oro', 'diamante']);
export type LeagueDivision = z.infer<typeof LeagueDivisionSchema>;

/** Qué le pasa a quien acabe en este tramo. */
export const LeagueTierKindSchema = z.enum(['promote', 'stay', 'relegate']);
export type LeagueTierKind = z.infer<typeof LeagueTierKindSchema>;

/** Con qué se puntúa. `distance` en metros, `elevation` en metros, `days` en días. */
export const LeagueMetricSchema = z.enum(['distance', 'elevation', 'days']);
export type LeagueMetric = z.infer<typeof LeagueMetricSchema>;

export const LeagueMemberSchema = z
  .object({
    id: z.string().min(1),
    /** Una o dos letras. Es lo que se pinta en el avatar. */
    initials: z.string().min(1).max(2),
    displayName: z.string().min(1),
    /** Color del avatar, en hex. Lo decide quien compone: así dos personas no chocan. */
    avatarColor: z.string().min(4),
    rank: z.number().int().min(1),
    /** Puntuación acumulada, en la unidad de `league.metric`. */
    value: z.number().min(0),
    isMe: z.boolean(),
  })
  .strict();
export type LeagueMember = z.infer<typeof LeagueMemberSchema>;

/**
 * La nota al pie de cada tramo. Tres formas, las tres del nodo.
 *
 * `leader` para el tramo de arriba, `gap` para el tuyo —la única que responde «¿qué me
 * falta?»— y `none` cuando no hay nada que decir de ese tramo.
 */
export const LeagueTierNoteSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('leader'), name: z.string().min(1), value: z.number() }).strict(),
  z
    .object({ kind: z.literal('gap'), value: z.number(), targetRank: z.number().int().min(1) })
    .strict(),
  z.object({ kind: z.literal('none'), text: z.string().min(1) }).strict(),
]);
export type LeagueTierNote = z.infer<typeof LeagueTierNoteSchema>;

export const LeagueTierSchema = z
  .object({
    kind: LeagueTierKindSchema,
    /** «ASCIENDEN A ORO», «SE MANTIENEN», «BAJAN A BRONCE». */
    label: z.string().min(1),
    slots: z.number().int().min(0),
    rangeFrom: z.number().int().min(1),
    rangeTo: z.number().int().min(1),
    containsMe: z.boolean(),
    members: z.array(LeagueMemberSchema),
    /** Cuántos más hay en el tramo que no caben en la pila de caras. */
    overflowCount: z.number().int().min(0),
    note: LeagueTierNoteSchema,
  })
  .strict();
export type LeagueTier = z.infer<typeof LeagueTierSchema>;

export const LeagueSchema = z
  .object({
    id: z.string().min(1),
    division: LeagueDivisionSchema,
    /** «Grupo Balears». Es el nombre del grupo dentro de la división. */
    groupName: z.string().min(1),
    matchday: z
      .object({ current: z.number().int().min(1), total: z.number().int().min(1) })
      .strict(),
    size: z.number().int().min(1),
    metric: LeagueMetricSchema,
    /** `null` = cuenta cualquier deporte. Si trae deportes, sólo cuentan esos. */
    sportScope: z.array(z.string().min(1)).nullish(),
    myRank: z.number().int().min(1),
    daysLeft: z.number().int().min(0),
    canLeave: z.boolean(),
    /** 0 = domingo, como `Date#getDay`. Es cuándo se recalcula. */
    recalcWeekday: z.number().int().min(0).max(6),
    /** EXACTAMENTE tres: ascienden, se mantienen, bajan. */
    tiers: z.array(LeagueTierSchema).length(3),
    /** La tabla completa, ordenada por puesto. Es lo que abre «Ver la tabla completa». */
    standings: z.array(LeagueMemberSchema),
  })
  .strict();
export type League = z.infer<typeof LeagueSchema>;

export const MyLeagueResponseSchema = z
  .object({
    /** `null` cuando no estás en ninguna liga. Es un estado legítimo, no un error. */
    league: LeagueSchema.nullable(),
  })
  .strict();
export type MyLeagueResponse = z.infer<typeof MyLeagueResponseSchema>;

export async function getMyLeague(): Promise<MyLeagueResponse> {
  try {
    const response = await apiClient.get('social-training/league').json();
    return MyLeagueResponseSchema.parse(response);
  } catch (error) {
    return respaldoDeDesarrollo(error, MyLeagueResponseSchema.parse(fixture), 'league');
  }
}

/** Salir de la liga. Devuelve `league: null`, que es el estado en el que te deja. */
export async function leaveMyLeague(): Promise<MyLeagueResponse> {
  try {
    const response = await apiClient.post('social-training/league/leave').json();
    return MyLeagueResponseSchema.parse(response);
  } catch {
    return { league: null };
  }
}
