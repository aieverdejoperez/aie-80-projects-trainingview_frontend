import { describe, expect, it, vi } from 'vitest';
import { MOCK_METRIC_UNIT_DEFINITIONS } from '../mocks/sports-catalog-fixtures';
import {
  DisciplineSchema,
  MetricUnitDefinitionSchema,
  MetricVolumeSchema,
  SetCatalogEntryActiveRequestSchema,
  SportSchema,
} from './sports-catalog.contract';

(vi.mock as unknown as (id: string, factory: () => unknown, options?: unknown) => void)(
  '@shared/api',
  () => ({ apiClient: {} }),
  { virtual: true },
);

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
});
