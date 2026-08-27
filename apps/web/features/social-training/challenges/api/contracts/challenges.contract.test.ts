// Test de CONTRATO — social-training/challenges (retos + unirse).
//
// Verifica golden parse del listado + parse de cada TrainingChallenge + `.strict()`,
// y el response de mutación (join devuelve el reto con joined=true). LEAN.

// ─────────────────────────────────────────────────────────────────────────────
// POR QUE ESTE FICHERO CAMBIO EL 27-08-2026 (y por que se toco el test, que es lo raro)
//
// La respuesta paginada se migro en el backend a `{items, totalCount, hasMore}`
// —medido: `Modules/Social/Application/Ports/ISocialReader.cs:80-85` (`PaginatedList<T>`)
// y `Queries/GetTrainingChallengesQuery.cs:26-29`— y el esquema Zod se actualizo con el.
// El FIXTURE del mock y ESTE TEST se quedaron en la forma vieja (`{challenges}` /
// `{events}`). Los fixtures hermanos de `groups` y `routes` SI se migraron: se quedaron
// atras dos de cuatro.
//
// Consecuencia que nadie vio: con los mocks puestos, el `.parse()` del contrato rechaza
// la respuesta entera y la pantalla cae al estado de error. Es el mismo agujero que tenia
// `/es/home`, y por el mismo motivo — en beta esos modulos no van por el mock, asi que
// solo muerde en local, justo donde se disenan las pantallas.
//
// El arbitro es el backend, no el test: se corrigieron el fixture y este fichero, no el
// esquema. Los 12 tests estaban en rojo en `beta` ANTES de tocar nada (comprobado
// revirtiendo las rutas exactas y volviendo a correr: mismos 12).

import { describe, expect, it } from 'vitest';

import fixture from '../mocks/fixtures/challenges.json';
import {
  ChallengeJoinResponseSchema,
  TrainingChallengeSchema,
  TrainingChallengesResponseSchema,
} from './challenges.contract';

describe('contrato social-training/challenges', () => {
  it('golden: el fixture parsea TrainingChallengesResponseSchema sin lanzar', () => {
    expect(() => TrainingChallengesResponseSchema.parse(fixture)).not.toThrow();
  });

  it('golden: cada reto del fixture parsea TrainingChallengeSchema', () => {
    const parsed = TrainingChallengesResponseSchema.parse(fixture);
    for (const challenge of parsed.items) {
      expect(() => TrainingChallengeSchema.parse(challenge)).not.toThrow();
    }
  });

  it('strict: una clave extra en la respuesta lanza', () => {
    const valid = TrainingChallengesResponseSchema.parse(fixture);
    expect(() => TrainingChallengesResponseSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });

  it('strict: una clave extra en un reto lanza', () => {
    const challenge = TrainingChallengesResponseSchema.parse(fixture).items[0];
    expect(() => TrainingChallengeSchema.parse({ ...challenge, __extra: 1 })).toThrow();
  });

  it('mutación: el response de join parsea con el reto actualizado', () => {
    const challenge = TrainingChallengesResponseSchema.parse(fixture).items[0];
    expect(() =>
      ChallengeJoinResponseSchema.parse({
        challenge: { ...challenge, joined: true, progress: 0 },
      }),
    ).not.toThrow();
  });

  it('strict: una clave extra en el response de join lanza', () => {
    const challenge = TrainingChallengesResponseSchema.parse(fixture).items[0];
    expect(() => ChallengeJoinResponseSchema.parse({ challenge, __extra: 1 })).toThrow();
  });
});
