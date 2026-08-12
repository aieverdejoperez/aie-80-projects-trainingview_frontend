/**
 * Helper functions to parse and accumulate block distance and duration metrics.
 * Ensures string distances like "2000 m" are correctly parsed as meters (2000m = 2km)
 * rather than parsed as raw numbers (2000km).
 */

export function parseDistanceToMeters(distance?: string | number | null): number {
  if (distance === null || distance === undefined) return 0;
  if (typeof distance === 'number') return distance;

  const str = String(distance).trim().toLowerCase();
  if (!str) return 0;

  // Check if it specifies kilometers e.g. "5.2 km", "5,2km"
  if (str.includes('km')) {
    const match = str.match(/([\d.,]+)/);
    if (!match || !match[1]) return 0;
    const num = Number.parseFloat(match[1].replace(',', '.'));
    return Number.isNaN(num) ? 0 : Math.round(num * 1000);
  }

  // Check if it specifies meters e.g. "2000 m", "800m"
  if (str.includes('m')) {
    const match = str.match(/([\d.,]+)/);
    if (!match || !match[1]) return 0;
    const num = Number.parseFloat(match[1].replace(',', '.'));
    return Number.isNaN(num) ? 0 : Math.round(num);
  }

  // Plain numeric string
  const num = Number.parseFloat(str.replace(',', '.'));
  if (Number.isNaN(num)) return 0;
  // If numeric value is <= 50 without unit, assume km; otherwise meters.
  return num <= 50 ? Math.round(num * 1000) : Math.round(num);
}

export function parseDurationToMinutes(duration?: string | number | null): number {
  if (duration === null || duration === undefined) return 0;
  if (typeof duration === 'number') return duration;

  const str = String(duration).trim().toLowerCase();
  if (!str) return 0;

  // Handle "1h 30m" format
  if (str.includes('h') || str.includes('m')) {
    let total = 0;
    const hMatch = str.match(/([\d.]+)\s*h/);
    if (hMatch && hMatch[1]) {
      total += Number.parseFloat(hMatch[1]) * 60;
    }
    const mMatch = str.match(/([\d.]+)\s*m/);
    if (mMatch && mMatch[1]) {
      total += Number.parseFloat(mMatch[1]);
    }
    if (total > 0) return total;
  }

  // Handle "hh:mm:ss" or "mm:ss"
  if (str.includes(':')) {
    const parts = str.split(':').map(Number);
    if (parts.length === 3) {
      const h = parts[0] ?? 0;
      const m = parts[1] ?? 0;
      const s = parts[2] ?? 0;
      return h * 60 + m + s / 60;
    }
    if (parts.length === 2) {
      const m = parts[0] ?? 0;
      const s = parts[1] ?? 0;
      return m + s / 60;
    }
  }

  const num = Number.parseFloat(str);
  return Number.isNaN(num) ? 0 : num;
}

export function calculateBlocksTotalDistanceKm(
  blocks: Array<{ distance?: string | number | null }>,
): number {
  let totalMeters = 0;
  for (const b of blocks) {
    totalMeters += parseDistanceToMeters(b.distance);
  }
  return Math.round((totalMeters / 1000) * 10) / 10;
}

export function calculateBlocksTotalDurationMin(
  blocks: Array<{ duration?: string | number | null }>,
): number {
  let totalMinutes = 0;
  for (const b of blocks) {
    totalMinutes += parseDurationToMinutes(b.duration);
  }
  return Math.round(totalMinutes);
}
