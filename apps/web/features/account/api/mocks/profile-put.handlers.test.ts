// Test de MOCKS — account: PUT users/me/profile (regresión commit 5a567cf7).
//
// Cubre los dos bugs de ese commit:
//  · read-modify-write — updateUserProfile NO pisa campos existentes con defaults
//    inventados: un update parcial sin birthdate conserva el birthDate actual del
//    backend (antes escribía '1990-01-01' en la BD).
//  · verbo PUT mockeado — el contrato escribe con apiClient.put; el handler
//    http.put debe interceptarlo (antes solo existía http.patch y la petición se
//    escapaba al backend real en modo mock).
//
// Patrón: server msw/node por archivo + imports dinámicos tras fijar la base URL
// (handlers y apiClient la resuelven al cargar el módulo). Igual que
// planning/seasons/api/mocks/season-visibility.handlers.test.ts.

import { setupServer } from 'msw/node';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import userProfileFixture from './fixtures/user-profile.json';

const server = setupServer();

type ProfileContract = typeof import('../contracts/profile.contract');
let contract: ProfileContract;

beforeAll(async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = 'http://localhost/api/v1';
  const { accountHandlers } = await import('./handlers');
  contract = await import('../contracts/profile.contract');
  server.use(...accountHandlers);
  server.listen({ onUnhandledRequest: 'error' });
});

afterAll(() => {
  server.close();
  process.env.NEXT_PUBLIC_API_BASE_URL = undefined;
});

describe('PUT users/me/profile (mock alineado con el contrato)', () => {
  it('el handler PUT responde con UserProfileView (la petición no se escapa)', async () => {
    const response = await fetch('http://localhost/api/v1/users/me/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ first_name: 'Ping' }),
    });
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(() => contract.UserProfileViewSchema.parse(body)).not.toThrow();
  });

  it('update parcial sin birthdate conserva el birthDate existente (no 1990-01-01)', async () => {
    const updated = await contract.updateUserProfile({ first_name: 'Aina' });
    expect(updated.first_name).toBe('Aina');
    expect(updated.date_of_birth).toBe(userProfileFixture.birthDate);

    // Y el estado persistido del mock tampoco se corrompió.
    const persisted = await contract.getUserProfile();
    expect(persisted.firstName).toBe('Aina');
    expect(persisted.birthDate).toBe(userProfileFixture.birthDate);
    expect(persisted.timeZone).toBe(userProfileFixture.timeZone);
  });

  it('el DTO snake_case del PUT (time_zone) actualiza timeZone en el mock', async () => {
    const updated = await contract.updateUserProfile({
      timezone: 'Atlantic/Canary',
    });
    expect(updated.timezone).toBe('Atlantic/Canary');
    expect(updated.date_of_birth).toBe(userProfileFixture.birthDate);
  });
});
