import type { AthleteIntensityZone } from './athlete-profile.contract';

export function athleteIntensityZoneCode(
  zone: Pick<AthleteIntensityZone, 'zoneNumber' | 'subzoneCode'>,
): string {
  return `Z${zone.zoneNumber}${zone.subzoneCode?.trim().toUpperCase() ?? ''}`;
}
