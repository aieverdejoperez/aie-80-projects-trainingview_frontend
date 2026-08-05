// Test de MOCKS + CONTRATO — zonas de intensidad del perfil deportivo.
//
// Lo que se verifica es el criterio de aceptación de la entrega: editar una zona
// PERSISTE. Antes, la tabla escribía en un useState y el cambio moría ahí; el test
// que lo habría cazado es este — guardar y volver a LEER del transporte.
//
// Además fija la parte del contrato que el OpenAPI no cuenta:
//  · el PUT responde con la LISTA COMPLETA de zonas (Z1 de zones.contract.ts);
//  · el error del backend viaja como 400 `{ errorCode, errorMessage }` y llega al
//    llamante ya normalizado (mensaje legible), no como un throw opaco.
//
// Patrón: server msw/node por archivo + imports dinámicos tras fijar la base URL
// (handlers y apiClient la resuelven al cargar el módulo). Igual que
// features/account/api/mocks/profile-put.handlers.test.ts.

import { setupServer } from 'msw/node';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const server = setupServer();

const SPORT_PROFILE_ID = '22222222-2222-4222-8222-222222222222';
const HR_ZONE_2 = 'aaaa0002-0000-4000-8000-000000000002';

type ZonesContract = typeof import('../contracts/zones.contract');
let contract: ZonesContract;

beforeAll(async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = 'http://localhost/api/v1';
  const { userProfileHandlers } = await import('./handlers');
  contract = await import('../contracts/zones.contract');
  server.use(...userProfileHandlers);
  server.listen({ onUnhandledRequest: 'error' });
});

afterAll(() => {
  server.close();
  process.env.NEXT_PUBLIC_API_BASE_URL = undefined;
});

describe('zonas de intensidad (mock alineado con el C# real)', () => {
  it('GET devuelve zonas que cumplen el contrato, ordenadas por (metricCode, zoneNumber)', async () => {
    const zones = await contract.getSportZones(SPORT_PROFILE_ID);

    expect(zones.length).toBeGreaterThan(0);
    expect(() => contract.UserIntensityZoneListSchema.parse(zones)).not.toThrow();

    const keys = zones.map((zone) => `${zone.metricCode}#${zone.zoneNumber}`);
    expect([...keys].sort()).toEqual(keys);
  });

  it('editar una zona PERSISTE: un GET posterior devuelve el valor guardado', async () => {
    const saved = await contract.updateSportZone({
      sportProfileId: SPORT_PROFILE_ID,
      zoneId: HR_ZONE_2,
      body: {
        zoneName: 'Fondo largo',
        zoneColorHex: '#123abc',
        lowerValue: 118,
        upperValue: 134,
      },
    });

    // Z1: la respuesta del PUT es el SET COMPLETO, no la zona editada.
    expect(saved.length).toBeGreaterThan(1);

    const reread = await contract.getSportZones(SPORT_PROFILE_ID);
    const zone = reread.find((candidate) => candidate.zoneId === HR_ZONE_2);
    expect(zone).toBeDefined();
    expect(zone?.zoneName).toBe('Fondo largo');
    expect(zone?.lowerValue).toBe(118);
    expect(zone?.upperValue).toBe(134);
    // El backend normaliza el hex a mayúsculas y marca la zona como editada por el usuario.
    expect(zone?.zoneColorHex).toBe('#123ABC');
    expect(zone?.source).toBe('user');
  });

  it('un límite vacío se persiste como null (zona sin tope), no como 0', async () => {
    await contract.updateSportZone({
      sportProfileId: SPORT_PROFILE_ID,
      zoneId: HR_ZONE_2,
      body: {
        zoneName: 'Fondo largo',
        zoneColorHex: '#123abc',
        lowerValue: 118,
        upperValue: null,
      },
    });

    const zones = await contract.getSportZones(SPORT_PROFILE_ID);
    expect(zones.find((zone) => zone.zoneId === HR_ZONE_2)?.upperValue).toBeNull();
  });

  it('el 400 del backend llega normalizado con su mensaje, no como error opaco', async () => {
    await expect(
      contract.updateSportZone({
        sportProfileId: SPORT_PROFILE_ID,
        zoneId: '99999999-9999-4999-8999-999999999999',
        body: {
          zoneName: 'Inexistente',
          zoneColorHex: '#123abc',
          lowerValue: null,
          upperValue: null,
        },
      }),
    ).rejects.toMatchObject({
      code: 'zone_not_found',
      message: 'La zona no existe.',
    });
  });

  it('el contrato bloquea el hex de 4 caracteres que el repositorio rechazaría (Z2)', () => {
    expect(() =>
      contract.UpdateIntensityZoneRequestSchema.parse({
        zoneName: 'Umbral',
        zoneColorHex: '#abc',
        lowerValue: null,
        upperValue: null,
      }),
    ).toThrow();
  });

  it('perfil deportivo desconocido → error de negocio, no excepción de red', async () => {
    await expect(
      contract.getSportZones('33333333-3333-4333-8333-333333333333'),
    ).rejects.toMatchObject({ code: 'sport_profile_not_found' });
  });
});
