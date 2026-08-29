export type TopologicalZoneUnit = 'w' | 'bpm' | 'pace' | 'speed';

/**
 * Convierte un texto libre del editor (ej. "1:30", "1'30/100m", "250W") a un valor numérico
 * para poder compararlo con el `value_min` y `value_max` de las TopologicalZones.
 */
export function parseMetricValue(input: string, unit: TopologicalZoneUnit): number | null {
  if (!input) return null;

  const clean = input.trim().toLowerCase();

  if (unit === 'w' || unit === 'bpm') {
    // Extraer el primer número que aparezca (ej. "250W" -> 250)
    const match = clean.match(/(\d+)/);
    if (match) return Number.parseInt(match[1] || '0', 10);
    return null;
  }

  if (unit === 'pace') {
    // Buscar patrones mm:ss o mm'ss (ej "1:30/100m", "1'30")
    const match = clean.match(/(\d+)[:'](\d{2})/);
    if (match) {
      const mins = Number.parseInt(match[1] || '0', 10);
      const secs = Number.parseInt(match[2] || '0', 10);
      return mins * 60 + secs; // Todo a segundos
    }
  }

  if (unit === 'speed') {
    const match = clean.match(/(\d+(?:\.\d+)?)/);
    if (match) return Number.parseFloat(match[1] || '0');
  }

  return null;
}

export interface TopologicalZone {
  id: string;
  label: string;
  description?: string;
  color_token: string;
  value_min: number | null;
  value_max: number | null;
  unit: TopologicalZoneUnit;
}

/**
 * Devuelve la TopologicalZone que corresponde al valor tecleado, si existe.
 */
export function findZoneForMetric(
  value: number,
  unit: TopologicalZoneUnit,
  bands: TopologicalZone[],
): TopologicalZone | null {
  const matchingBands = bands.filter((b) => b.unit === unit);
  for (const band of matchingBands) {
    const min = band.value_min ?? 0;
    const max = band.value_max ?? Number.POSITIVE_INFINITY;
    if (value >= min && value <= max) {
      return band;
    }
  }
  return null;
}

/**
 * Genera el string de rango (ej. "1:25 - 1:35") para una zona específica.
 */
export function formatRangeForZone(zoneLabel: string, bands: TopologicalZone[]): string | null {
  // Buscar la primera banda que coincida con este zoneLabel (ej. "Z2")
  const band = bands.find((b) => {
    // zoneLabel puede ser "Z2", la banda puede llamarse "Z2" o "Zone 2"
    return (
      b.label.toUpperCase().includes(zoneLabel.toUpperCase()) ||
      zoneLabel.toUpperCase().includes(b.label.toUpperCase())
    );
  });

  if (!band || band.value_min === null || band.value_max === null) return null;

  if (band.unit === 'w') {
    return `${Math.round(band.value_min)}W - ${Math.round(band.value_max)}W`;
  }

  if (band.unit === 'bpm') {
    return `${Math.round(band.value_min)} - ${Math.round(band.value_max)} bpm`;
  }

  if (band.unit === 'pace') {
    const formatPace = (secs: number) => {
      const m = Math.floor(secs / 60);
      const s = Math.floor(secs % 60)
        .toString()
        .padStart(2, '0');
      return `${m}:${s}`;
    };
    return `${formatPace(band.value_min)} - ${formatPace(band.value_max)}`;
  }

  return `${band.value_min} - ${band.value_max}`;
}
