import { describe, expect, it } from 'vitest';

import { AthleteIntensityZoneSchema, AthleteProfileSchema } from './athlete-profile.contract';

const USER_ID = '11111111-1111-4111-8111-111111111111';
const SPORT_ID = '22222222-2222-4222-8222-222222222222';
const DISCIPLINE_ID = '33333333-3333-4333-8333-333333333333';
const ATHLETE_DISCIPLINE_ID = '44444444-4444-4444-8444-444444444444';
const METRIC_ID = '55555555-5555-4555-8555-555555555555';
const ZONE_ID = '66666666-6666-4666-8666-666666666666';

describe('AthleteProfile contract', () => {
  it('accepts a divergent system snapshot without mutating its mode', () => {
    const profile = AthleteProfileSchema.parse({
      userId: USER_ID,
      disciplines: [
        {
          athleteDisciplineId: ATHLETE_DISCIPLINE_ID,
          disciplineId: DISCIPLINE_ID,
          sportId: SPORT_ID,
          disciplineName: 'Carrera',
          configurationMode: 'system',
          sourceFingerprint: 'catalog-v1',
          copiedAtUtc: '2026-07-29T10:00:00.000Z',
          isSystemDivergent: true,
          metrics: [{ metricId: METRIC_ID, name: 'Ritmo', measureType: 'pace' }],
          zones: [
            {
              zoneId: ZONE_ID,
              sequenceOrder: 0,
              zoneNumber: 1,
              subzoneCode: null,
              label: 'Z1',
              metricRanges: [{ metricId: METRIC_ID, lowerValue: 0, upperValue: 10 }],
            },
          ],
        },
      ],
    });

    expect(profile.disciplines[0]?.configurationMode).toBe('system');
    expect(profile.disciplines[0]?.isSystemDivergent).toBe(true);
  });

  it('rejects unknown keys in zone responses', () => {
    expect(() =>
      AthleteIntensityZoneSchema.parse({
        zoneId: ZONE_ID,
        sequenceOrder: 0,
        zoneNumber: 1,
        subzoneCode: null,
        label: 'Z1',
        metricRanges: [{ metricId: METRIC_ID, lowerValue: 0, upperValue: 10 }],
        legacySportId: 1,
      }),
    ).toThrow();
  });
});
