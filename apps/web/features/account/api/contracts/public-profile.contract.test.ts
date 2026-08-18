// Test de CONTRATO — account/public-profile.contract.ts (perfil público social R17).
//
// FE-first (transport-mock). public-profile.json lleva `_mock_id` que el handler quita con
// stripMeta() antes de responder → aquí replicamos stripMeta para validar la shape servida.
//
//  · golden — stripMeta(public-profile.json) parsea PublicProfileSchema; cada badge OK.
//  · strict — clave extra lanza (perfil + badge).
// follow / unfollow usan schema privado (no exportado) → no se importa aquí.
// LEAN, sin red/MSW.

import { describe, expect, it } from 'vitest';

import publicProfileFixture from '../mocks/fixtures/public-profile.json';
import { PublicProfileBadgeSchema, PublicProfileSchema } from './public-profile.contract';

function stripMeta<T extends Record<string, unknown>>(obj: T): Omit<T, '_mock_id' | '_contract'> {
  const { _mock_id, _contract, ...rest } = obj;
  return rest;
}

const publicProfileServed = stripMeta(publicProfileFixture);

describe('contrato account/public-profile', () => {
  it('golden: stripMeta(public-profile.json) parsea PublicProfileSchema', () => {
    expect(() => PublicProfileSchema.parse(publicProfileServed)).not.toThrow();
  });

  it('golden: cada badge parsea PublicProfileBadgeSchema', () => {
    const parsed = PublicProfileSchema.parse(publicProfileServed);
    expect(parsed.badges.length).toBeGreaterThan(0);
    for (const badge of parsed.badges) {
      expect(() => PublicProfileBadgeSchema.parse(badge)).not.toThrow();
    }
  });

  it('strict: una clave extra en el perfil lanza', () => {
    const valid = PublicProfileSchema.parse(publicProfileServed);
    expect(() => PublicProfileSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });

  it('strict: una clave extra en un badge lanza', () => {
    const badge = PublicProfileSchema.parse(publicProfileServed).badges[0];
    expect(() => PublicProfileBadgeSchema.parse({ ...badge, __extra: 1 })).toThrow();
  });

  it('rechaza un country que no es de 2 letras', () => {
    const valid = PublicProfileSchema.parse(publicProfileServed);
    expect(() => PublicProfileSchema.parse({ ...valid, country: 'ESP' })).toThrow();
  });
});
