// El estilo de una cajita del calendario se compone con el color que llega en el chip
// (`sportColor`, servido por el catálogo). Este archivo fija ese contrato.
//
// La guardia de regresión que prohibía los tokens `--color-sport-*` vivía aquí y sólo
// miraba esta feature; ahora barre TODA la app y vive donde está la regla:
// `shared/sports-catalog/sport-palette-tokens.test.ts`. Se movió en vez de duplicarse
// —dos guardas sobre lo mismo acaban con una desactualizada— y de paso cubre las
// pantallas por las que la paleta habría vuelto a entrar (navegación, onboarding,
// tipos de sesión).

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
