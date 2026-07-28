import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MOCK_METRIC_UNIT_DEFINITIONS } from '../mocks/sports-catalog-fixtures';
import {
  CreateSportRequestSchema,
  DisciplineSchema,
  MetricUnitDefinitionSchema,
  MetricVolumeSchema,
  SetCatalogEntryActiveRequestSchema,
  SportSchema,
  UpdateSportRequestSchema,
  createSport,
  updateSport,
} from './sports-catalog.contract';

const { apiClientMock } = vi.hoisted(() => ({
  apiClientMock: { post: vi.fn(), put: vi.fn() },
}));

(vi.mock as unknown as (id: string, factory: () => unknown, options?: unknown) => void)(
  '@shared/api',
  () => ({ apiClient: apiClientMock }),
  { virtual: true },
);

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

const SPORT_ID = '11111111-1111-1111-1111-111111111111';
const DISCIPLINE_ID = '22222222-2222-2222-2222-222222222222';

describe('sports-catalog contract', () => {
  it('parses metric unit definitions in camelCase', () => {
    const parsed = MetricUnitDefinitionSchema.array().parse(MOCK_METRIC_UNIT_DEFINITIONS);

    expect(parsed).toEqual(MOCK_METRIC_UNIT_DEFINITIONS);
    expect(
      parsed.every((item) => 'unitCode' in item && 'displayUnit' in item && 'quantityKind' in item),
    ).toBe(true);
  });

  it('parses metric volume in camelCase', () => {
    expect(
      MetricVolumeSchema.parse({
        volume: 1200,
        volumeUnit: 'm',
      }),
    ).toEqual({ volume: 1200, volumeUnit: 'm' });
  });

  describe('baja reversible', () => {
    it('lee isActive de la fila cuando el backend lo manda', () => {
      expect(
        SportSchema.parse({
          id: SPORT_ID,
          name: 'Running',
          code: 'running',
          colorHex: null,
          isActive: false,
        }).isActive,
      ).toBe(false);
      expect(
        DisciplineSchema.parse({
          id: DISCIPLINE_ID,
          sportId: SPORT_ID,
          name: 'Trail Running',
          code: 'trail-running',
          exerciseIds: [],
          metricIds: [],
          isActive: false,
        }).isActive,
      ).toBe(false);
    });

    // El endpoint se está implementando en paralelo: hasta que el listado devuelva
    // el campo, la pantalla NO puede caerse. Esto es lo que compra el `.default(true)`.
    it('asume alta y no revienta si el backend todavia no manda isActive', () => {
      expect(
        SportSchema.parse({ id: SPORT_ID, name: 'Running', code: 'running', colorHex: null })
          .isActive,
      ).toBe(true);
      expect(
        DisciplineSchema.parse({
          id: DISCIPLINE_ID,
          sportId: SPORT_ID,
          name: 'Trail Running',
          code: 'trail-running',
          exerciseIds: [],
          metricIds: [],
        }).isActive,
      ).toBe(true);
    });

    it('el cuerpo de la mutacion es exactamente { isActive }', () => {
      expect(SetCatalogEntryActiveRequestSchema.parse({ isActive: false })).toEqual({
        isActive: false,
      });
      expect(() => SetCatalogEntryActiveRequestSchema.parse({})).toThrow();
    });
  });

  describe('color del deporte', () => {
    beforeEach(() => {
      apiClientMock.post.mockReset();
      apiClientMock.put.mockReset();
    });

    it('acepta un hex valido, en mayusculas o minusculas', () => {
      expect(CreateSportRequestSchema.parse({ name: 'Running', colorHex: '#FF6B35' })).toEqual({
        name: 'Running',
        colorHex: '#FF6B35',
      });
      // Minúsculas: el backend normaliza a mayúsculas al persistir, así que aquí
      // se aceptan tal cual en vez de rechazarlas o inventar otra normalización.
      expect(CreateSportRequestSchema.parse({ name: 'Running', colorHex: '#ff6b35' })).toEqual({
        name: 'Running',
        colorHex: '#ff6b35',
      });
    });

    it('acepta null: "sin color" es un estado del dominio, no un error', () => {
      expect(
        CreateSportRequestSchema.parse({ name: 'Running', colorHex: null }).colorHex,
      ).toBeNull();
      expect(
        UpdateSportRequestSchema.parse({ id: SPORT_ID, name: 'Running', colorHex: null }).colorHex,
      ).toBeNull();
    });

    it('rechaza lo que no es un color #RRGGBB', () => {
      for (const invalid of ['rojo', '#GGG', '#12345', '#1234567', 'FF6B35', '']) {
        expect(() =>
          CreateSportRequestSchema.parse({ name: 'Running', colorHex: invalid }),
        ).toThrow(/formato #RRGGBB/);
      }
    });

    it('el cuerpo que sale hacia el backend lleva siempre colorHex', async () => {
      const created = {
        id: SPORT_ID,
        name: 'Running',
        code: 'running',
        colorHex: '#FF6B35',
        isActive: true,
      };
      apiClientMock.post.mockResolvedValueOnce(jsonResponse(created, 201));
      await createSport({ name: 'Running', colorHex: '#ff6b35' });
      expect(apiClientMock.post.mock.calls[0]?.[1]?.json).toEqual({
        name: 'Running',
        colorHex: '#ff6b35',
      });

      // Y al editar: mandar null es la forma de dejar el deporte sin color.
      apiClientMock.put.mockResolvedValueOnce(jsonResponse({ ...created, colorHex: null }));
      await updateSport({ id: SPORT_ID, name: 'Running', colorHex: null });
      expect(apiClientMock.put.mock.calls[0]?.[1]?.json).toEqual({
        id: SPORT_ID,
        name: 'Running',
        colorHex: null,
      });
    });

    it('mantiene la clave colorHex aunque quien llame la omita', () => {
      expect(CreateSportRequestSchema.parse({ name: 'Running' })).toEqual({
        name: 'Running',
        colorHex: null,
      });
    });
  });
});
