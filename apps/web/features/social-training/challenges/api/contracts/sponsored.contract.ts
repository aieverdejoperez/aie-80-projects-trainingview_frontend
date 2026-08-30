// API contract — SOCIAL TRAINING · RETOS CON PREMIO (S7, `19150:7955`).
//
// ─────────────────────────────────────────────────────────────────────────────
// EL CUARTO BLOQUE DEL NODO, QUE TAMPOCO EXISTÍA
//
// «RETOS CON PREMIO DE MARCAS Y ORGANIZADORES». Medido el 30-08-2026: `sponsor|prize` en
// todo `backend/src/Apps/AppApi/Endpoints/` = 0, y 0 implementaciones en `features/` — sólo
// tres comentarios declarando el hueco. Se crea, con la misma regla que la liga: este
// contrato y su mock son la spec que el backend implementará.
//
//   GET  social-training/sponsored-challenges          → { items }
//   POST social-training/sponsored-challenges/{id}/join → { item }
//
// ─────────────────────────────────────────────────────────────────────────────
// «VER BASES» Y «VER PREMIOS» NO SON ENLACES A NINGÚN SITIO
//
// El nodo dibuja los dos como píldoras. Lo fácil es ponerles un `href` a la web del
// patrocinador; lo honesto es que las bases VIAJEN con el reto: quien se apunta a un
// sorteo tiene que poder leer sus condiciones sin salir de la aplicación y sin depender de
// que una marca mantenga una URL viva. Por eso `rules` y `prizes` son listas de texto y los
// dos botones despliegan, no navegan.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';
import { respaldoDeDesarrollo } from '../../../api/respaldo-de-desarrollo';

import fixture from '../mocks/fixtures/sponsored.json';

/** Quién pone el premio: una marca o el organizador de una prueba. */
export const SponsorKindSchema = z.enum(['brand', 'event']);
export type SponsorKind = z.infer<typeof SponsorKindSchema>;

export const SponsorSchema = z
  .object({
    name: z.string().min(1),
    initials: z.string().min(1).max(3),
    kind: SponsorKindSchema,
    /** Los dos extremos del degradado de la cabecera, en hex. */
    gradientFrom: z.string().min(4),
    gradientTo: z.string().min(4),
  })
  .strict();
export type Sponsor = z.infer<typeof SponsorSchema>;

export const SponsoredParticipantSchema = z
  .object({
    id: z.string().min(1),
    initials: z.string().min(1).max(2),
    avatarColor: z.string().min(4),
  })
  .strict();

export const SponsoredChallengeSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    /** Qué se lleva quien lo termina. Una frase, la del nodo. */
    prizeText: z.string().min(1),
    sponsor: SponsorSchema,
    participantCount: z.number().int().min(0),
    participants: z.array(SponsoredParticipantSchema),
    /** Cuántos apuntados más hay de los que caben en la pila de caras. */
    overflowCount: z.number().int().min(0),
    joined: z.boolean(),
    endAtUtc: z.string().datetime({ offset: true }),
    /** Las bases. Van con el reto a propósito: se leen sin salir de aquí. */
    rules: z.array(z.string().min(1)),
    /** Qué hay en juego, punto por punto. Vacío = el premio es sólo `prizeText`. */
    prizes: z.array(z.string().min(1)),
  })
  .strict();
export type SponsoredChallenge = z.infer<typeof SponsoredChallengeSchema>;

export const SponsoredChallengesResponseSchema = z
  .object({ items: z.array(SponsoredChallengeSchema) })
  .strict();
export type SponsoredChallengesResponse = z.infer<typeof SponsoredChallengesResponseSchema>;

export async function getSponsoredChallenges(): Promise<SponsoredChallengesResponse> {
  try {
    const response = await apiClient.get('social-training/sponsored-challenges').json();
    return SponsoredChallengesResponseSchema.parse(response);
  } catch (error) {
    return respaldoDeDesarrollo(
      error,
      SponsoredChallengesResponseSchema.parse(fixture),
      'sponsored-challenges',
    );
  }
}

export const SponsoredJoinResponseSchema = z.object({ item: SponsoredChallengeSchema }).strict();
export type SponsoredJoinResponse = z.infer<typeof SponsoredJoinResponseSchema>;

export async function joinSponsoredChallenge(id: string): Promise<SponsoredJoinResponse> {
  const response = await apiClient.post(`social-training/sponsored-challenges/${id}/join`).json();
  return SponsoredJoinResponseSchema.parse(response);
}
