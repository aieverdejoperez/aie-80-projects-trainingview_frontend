import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type * as ZonesContract from '../contracts/zones.contract';

const server = setupServer();

let contract: typeof ZonesContract;

beforeAll(async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = 'http://localhost/api/v1';
  const { userProfileHandlers } = await import('./handlers');
  server.use(...userProfileHandlers);
  server.listen({ onUnhandledRequest: 'error' });
  contract = await import('../contracts/zones.contract');
});

afterAll(() => server.close());

const SPORT_PROFILE_ID = '22222222-2222-4222-8222-222222222222'; // Perfil mock

describe('zonas de intensidad (JSONB mock)', () => {
  it('GET /zones devuelve el fixture inicial', async () => {
    const zones = await contract.getSportZones(SPORT_PROFILE_ID);
    expect(zones.length).toBeGreaterThan(0);
    expect(zones[0].label).toBeDefined();
  });

  it('PUT /zones reemplaza las zonas del deporte', async () => {
    const initial = await contract.getSportZones(SPORT_PROFILE_ID);
    const newZones = [...initial, {
      ...initial[0],
      zoneId: crypto.randomUUID(),
      sequenceOrder: 99,
      zoneNumber: 99,
      label: 'Z99',
    }];
    
    const result = await contract.replaceSportZones({
      sportProfileId: SPORT_PROFILE_ID,
      body: { zones: newZones }
    });
    
    expect(result.length).toBe(newZones.length);
    expect(result.find(z => z.label === 'Z99')).toBeDefined();
    
    // Check that GET returns the new state
    const after = await contract.getSportZones(SPORT_PROFILE_ID);
    expect(after.length).toBe(newZones.length);
  });
});
