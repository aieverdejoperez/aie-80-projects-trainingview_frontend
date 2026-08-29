const ZONE_CONFIGURATION_ERROR_CODES = new Set([
  'athlete_zone_configuration_invalid',
  'athlete_zones_required',
  'athlete_zone_metrics_invalid',
  'athlete_zones_invalid',
  'athlete_zone_sequence_invalid',
  'athlete_zone_metrics_incomplete',
  'athlete_zone_range_invalid',
  'athlete_zone_range_start_invalid',
  'athlete_zone_range_gap',
  'athlete_zone_number_invalid',
  'athlete_subzone_sequence_invalid',
]);

interface AthleteProfileError {
  code?: string;
  message?: string;
  status?: number;
}

export function athleteProfileMutationMessage(error: unknown): string {
  const normalized = error as AthleteProfileError;

  if (normalized.code === 'discipline_configuration_not_found') {
    return 'Esta disciplina no tiene métricas y zonas de intensidad configuradas en SportsCatalog. Configura primero sus zonas base desde Back-office.';
  }

  if (normalized.code && ZONE_CONFIGURATION_ERROR_CODES.has(normalized.code)) {
    return (
      normalized.message ??
      'La configuración no es válida. Revisa que los rangos sean continuos y no se solapen.'
    );
  }

  if (normalized.message && normalized.code && normalized.code !== 'request_failed') {
    return normalized.message;
  }

  return 'No se ha podido completar la operación. Inténtalo de nuevo.';
}
