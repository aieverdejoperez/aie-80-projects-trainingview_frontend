import { describe, expect, it, vi } from 'vitest';
import { MOCK_METRIC_UNIT_DEFINITIONS } from '../mocks/sports-catalog-fixtures';
import { MetricUnitDefinitionSchema, MetricVolumeSchema } from './sports-catalog.contract';

(vi.mock as unknown as (id: string, factory: () => unknown, options?: unknown) => void)(
  '@shared/api',
  () => ({ apiClient: {} }),
  { virtual: true },
);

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
});
