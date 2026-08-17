// Tests de handlers MSW — catálogo deportivo (sports + disciplines).
// El espejo debe cumplir SUS PROPIOS contratos, y además resolver la URL con
// `getApiBaseUrl()`: si un handler leyera `process.env` directo no interceptaría en
// modo proxy y la petición se escaparía al backend real (trampa documentada en
// CLAUDE.md §3). De ahí el import DINÁMICO tras fijar la base: el módulo captura la
// URL en carga.

import { setupServer } from 'msw/node';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { SportsDisciplinesResponseSchema } from './sports-disciplines.contract';
import { SportsResponseSchema } from './sports.contract';

const server = setupServer();

beforeAll(async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = 'http://localhost/api/v1';
  const handlersModule = await import('./sports-catalog.handlers');
  server.use(...handlersModule.sportsCatalogHandlers);
  server.listen({ onUnhandledRequest: 'error' });
});

afterAll(() => {
  server.close();
  process.env.NEXT_PUBLIC_API_BASE_URL = undefined;
});

describe('MSW catálogo de deportes · GET /sports-catalog/sports', () => {
  it('200 con los 8 deportes canónicos, que parsean contra el contrato', async () => {
    const response = await fetch('http://localhost/api/v1/sports-catalog/sports');
    expect(response.status).toBe(200);
    const parsed = SportsResponseSchema.parse(await response.json());
    expect(parsed.length).toBe(8);
    expect(parsed.every((sport) => sport.isActive)).toBe(true);
  });

  it('sirve kayak y canoa como deportes separados, sin senderismo', async () => {
    const response = await fetch('http://localhost/api/v1/sports-catalog/sports');
    const codes = SportsResponseSchema.parse(await response.json()).map((sport) => sport.code);
    expect(codes).toEqual(expect.arrayContaining(['kayak', 'canoe']));
    expect(codes).not.toContain('hiking');
  });
});

describe('MSW catálogo de disciplinas · GET /sports-catalog/disciplines', () => {
  it('200 con disciplinas que parsean contra el contrato', async () => {
    const response = await fetch('http://localhost/api/v1/sports-catalog/disciplines');
    expect(response.status).toBe(200);
    const parsed = SportsDisciplinesResponseSchema.parse(await response.json());
    expect(parsed.length).toBeGreaterThanOrEqual(8);
    expect(parsed.every((discipline) => discipline.isActive)).toBe(true);
  });

  it('las modalidades servidas cuelgan de deportes servidos por el otro handler', async () => {
    const [sportsResponse, disciplinesResponse] = await Promise.all([
      fetch('http://localhost/api/v1/sports-catalog/sports'),
      fetch('http://localhost/api/v1/sports-catalog/disciplines'),
    ]);
    const sportIds = new Set(
      SportsResponseSchema.parse(await sportsResponse.json()).map((sport) => sport.id),
    );
    const disciplines = SportsDisciplinesResponseSchema.parse(await disciplinesResponse.json());
    for (const discipline of disciplines) {
      expect(sportIds.has(discipline.sportId)).toBe(true);
    }
  });

  it('la relación deporte → modalidades es 1:N de verdad (algún deporte con dos)', async () => {
    const response = await fetch('http://localhost/api/v1/sports-catalog/disciplines');
    const disciplines = SportsDisciplinesResponseSchema.parse(await response.json());
    const perSport = new Map<string, number>();
    for (const discipline of disciplines) {
      perSport.set(discipline.sportId, (perSport.get(discipline.sportId) ?? 0) + 1);
    }
    expect([...perSport.values()].some((count) => count > 1)).toBe(true);
  });
});
