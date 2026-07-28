// El estilo de una cajita del calendario se compone con el color que llega en el chip
// (`sportColor`, servido por el catálogo). Este archivo fija ese contrato y, además,
// vigila que NINGÚN estilo del calendario vuelva a salir de los tokens `--color-sport-*`
// de theme.css: eran ocho colores canónicos duplicados que contradecían a la base de
// datos (running verde aquí, naranja en el catálogo).

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { NEUTRAL_SPORT_COLOR } from '@/shared/sports-catalog';
import { describe, expect, it } from 'vitest';
import { type CalendarDayChip, getChipStyle } from './calendar-view-props';

const CATALOG_COLOR = '#FF7A00';

function makeChip(overrides: Partial<CalendarDayChip> = {}): CalendarDayChip {
  return {
    eventId: 'e1',
    sport: 'running',
    sportColor: CATALOG_COLOR,
    primaryLabel: '1h 30m',
    secondaryLabel: '',
    startAtUtc: '2026-07-06T07:00:00Z',
    durationMin: 90,
    status: 'planned',
    ...overrides,
  };
}

/** Todo el color que un estilo pinta, en una sola cadena inspeccionable. */
function styleColors(chip: CalendarDayChip): string {
  const styles = getChipStyle(chip);
  return JSON.stringify([
    styles.style,
    styles.tileBg,
    styles.iconStyle,
    styles.titleStyle,
    styles.labelStyle,
  ]);
}

describe('getChipStyle · el color sale del catálogo', () => {
  it('una actividad cuyo deporte tiene color se pinta con ESE color', () => {
    for (const status of ['planned', 'completed', 'draft'] as const) {
      expect(styleColors(makeChip({ status }))).toContain(CATALOG_COLOR);
    }
  });

  it('el tinte sigue componiéndose con color-mix(in oklch, …) sobre el color del catálogo', () => {
    const styles = getChipStyle(makeChip({ status: 'draft' }));
    expect(styles.style.backgroundColor).toBe(
      `color-mix(in oklch, ${CATALOG_COLOR} 8%, transparent)`,
    );
  });

  it('una actividad cuyo deporte no tiene color se pinta con el NEUTRO', () => {
    const styles = getChipStyle(makeChip({ sport: null, sportColor: NEUTRAL_SPORT_COLOR }));
    expect(styles.tileBg).toBe(NEUTRAL_SPORT_COLOR);
    expect(styleColors(makeChip({ sport: null, sportColor: NEUTRAL_SPORT_COLOR }))).not.toContain(
      CATALOG_COLOR,
    );
  });

  it('sin color todavía (catálogo en vuelo) la cajita se pinta SIN color, no de neutro', () => {
    const colors = styleColors(makeChip({ sportColor: null }));
    expect(colors).not.toContain(CATALOG_COLOR);
    expect(colors).not.toContain(NEUTRAL_SPORT_COLOR);
  });
});

// ── Guardia de regresión ───────────────────────────────────────────────────────

const CALENDAR_FEATURE_DIR = join(__dirname, '..');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(full);
    return /\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

describe('la feature calendar ya no consume los tokens --color-sport-*', () => {
  it('ningún archivo de features/planning/calendar los menciona en un estilo', () => {
    const offenders = sourceFiles(CALENDAR_FEATURE_DIR).filter((file) => {
      // Este propio test los nombra para poder prohibirlos.
      if (file === __filename) return false;
      return /var\(--color-sport-/.test(readFileSync(file, 'utf8'));
    });
    expect(offenders).toEqual([]);
  });
});
