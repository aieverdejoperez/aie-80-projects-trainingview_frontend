import { describe, expect, it } from 'vitest';
import { athleteProfileMutationMessage } from './athlete-profile-error';

describe('athleteProfileMutationMessage', () => {
  it('explains when SportsCatalog has no base intensity configuration', () => {
    expect(
      athleteProfileMutationMessage({
        code: 'discipline_configuration_not_found',
        message: 'La disciplina no existe, no está activa o no tiene zonas configuradas.',
        status: 400,
      }),
    ).toBe(
      'Esta disciplina no tiene métricas y zonas de intensidad configuradas en SportsCatalog. Configura primero sus zonas base desde Back-office.',
    );
  });

  it('preserves the specific validation message returned by the backend', () => {
    expect(
      athleteProfileMutationMessage({
        code: 'athlete_zone_range_gap',
        message: 'Las zonas deben ser continuas y no pueden solaparse.',
        status: 400,
      }),
    ).toBe('Las zonas deben ser continuas y no pueden solaparse.');
  });

  it('uses a generic message for network failures', () => {
    expect(
      athleteProfileMutationMessage({
        code: 'request_failed',
        message: 'Failed to fetch',
      }),
    ).toBe('No se ha podido completar la operación. Inténtalo de nuevo.');
  });
});
