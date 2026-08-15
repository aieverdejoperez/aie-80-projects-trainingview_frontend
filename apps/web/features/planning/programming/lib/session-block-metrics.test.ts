import { describe, expect, it } from 'vitest';
import {
  calculateBlocksTotalDistanceKm,
  calculateBlocksTotalDurationMin,
  parseDistanceToMeters,
  parseDurationToMinutes,
} from './session-block-metrics';

describe('session-block-metrics', () => {
  it('parses distance correctly for meters vs km strings', () => {
    expect(parseDistanceToMeters('2000 m')).toBe(2000);
    expect(parseDistanceToMeters('2000m')).toBe(2000);
    expect(parseDistanceToMeters('5.2 km')).toBe(5200);
    expect(parseDistanceToMeters('800 m')).toBe(800);
    expect(parseDistanceToMeters(1500)).toBe(1500);
    expect(parseDistanceToMeters(null)).toBe(0);
  });

  it('calculates total blocks distance in km correctly without 2000m turning into 2000km', () => {
    const blocks = [{ distance: '2000 m' }, { distance: '5.2 km' }, { distance: '800 m' }];
    // 2000m + 5200m + 800m = 8000m = 8.0 km
    expect(calculateBlocksTotalDistanceKm(blocks)).toBe(8);
  });

  it('parses duration correctly for various formats', () => {
    expect(parseDurationToMinutes('45m')).toBe(45);
    expect(parseDurationToMinutes('1h 15m')).toBe(75);
    expect(parseDurationToMinutes('01:30:00')).toBe(90);
    expect(parseDurationToMinutes('25:00')).toBe(25);
    expect(parseDurationToMinutes(30)).toBe(30);
  });

  it('calculates total blocks duration in minutes correctly', () => {
    const blocks = [{ duration: '45m' }, { duration: '1h 15m' }, { duration: '30' }];
    expect(calculateBlocksTotalDurationMin(blocks)).toBe(150);
  });
});
