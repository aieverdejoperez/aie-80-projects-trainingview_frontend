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
import type { CalendarEvent } from '../api/contracts/calendar-view.contract';
import { buildSportPresentationResolver } from '../lib/sport-presentation';
import { toChip } from './calendar-container';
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

  // El PORCENTAJE del tinte no se fija a propósito: es una decisión de diseño (el
  // rediseño de la cajita lo movió del 8 % al 10 %) y congelarlo aquí convierte este
  // guard en un freno al diseño. Lo que sí se fija es que el tinte se compone con
  // `color-mix(in oklch, …)` SOBRE el color del catálogo, que es la regla.
  it('el tinte sigue componiéndose con color-mix(in oklch, …) sobre el color del catálogo', () => {
    const styles = getChipStyle(makeChip({ status: 'draft' }));
    expect(styles.style.backgroundColor).toMatch(
      new RegExp(`^color-mix\\(in oklch, ${CATALOG_COLOR} \\d+%, transparent\\)$`),
    );
  });

  // Tampoco se fija EN QUÉ propiedad cae el neutro (`tileBg`, fondo, borde…): cada
  // estado de la cajita tiene su diseño. Lo que se vigila es que el color pintado sea
  // el neutro y que no se cuele el de un deporte con color.
  it('una actividad cuyo deporte no tiene color se pinta con el NEUTRO', () => {
    const colors = styleColors(makeChip({ sport: null, sportColor: NEUTRAL_SPORT_COLOR }));
    expect(colors).toContain(NEUTRAL_SPORT_COLOR);
    expect(colors).not.toContain(CATALOG_COLOR);
  });

  it('sin color todavía (catálogo en vuelo) la cajita se pinta SIN color, no de neutro', () => {
    const colors = styleColors(makeChip({ sportColor: null }));
    expect(colors).not.toContain(CATALOG_COLOR);
    expect(colors).not.toContain(NEUTRAL_SPORT_COLOR);
  });
});

// Los tests de arriba prueban `getChipStyle` con el color YA puesto en el chip. Eso dejaba
// sin vigilar el tramo anterior —quién PONE ese color— y por ahí se coló la regresión del
// 2026-07-29: `toChip` dejó de copiar `sportColor` del catálogo y mes y semana pintaron
// gris con el guard en verde. Esta costura es la que faltaba.
describe('toChip · el color del catálogo llega hasta la cajita', () => {
  const SPORT_ID = '5b0d0000-0000-4000-8000-000000000001';
  const DISCIPLINE_ID = 'd15c0000-0000-4000-8000-000000000001';

  const resolveFromCatalog = buildSportPresentationResolver({
    sports: [
      { id: SPORT_ID, code: 'running', name: 'Carrera', type: 'Deportiva', isActive: true, colorHex: CATALOG_COLOR },
    ],
    disciplines: [
      { id: DISCIPLINE_ID, sportId: SPORT_ID, code: 'trail', name: 'Trail', isActive: true },
    ],
    ready: true,
  });

  const event = {
    eventId: '8f3a1c2e-4b5d-4e6f-9a0b-1c2d3e4f5a6b',
    userId: '11111111-1111-1111-1111-111111111111',
    seasonId: '2d580000-0000-4000-8000-000000000001',
    sportDisciplineId: DISCIPLINE_ID,
    sessionPlanId: null,
    sessionId: null,
    sessionResultId: null,
    sourceModule: 'TrainingSession',
    eventType: 'ActivityScheduled',
    scheduled: true,
    startAtUtc: '2026-07-06T07:00:00+00:00',
    endAtUtc: '2026-07-06T08:00:00+00:00',
    date: '2026-07-06',
    durationMin: 60,
    title: 'Rodaje',
    status: 'Scheduled',
  } satisfies CalendarEvent;

  it('copia al chip el colorHex que sirve el catálogo', () => {
    expect(toChip(event, resolveFromCatalog).sportColor).toBe(CATALOG_COLOR);
  });

  it('y ese color es el que acaba pintando el estilo', () => {
    expect(styleColors(toChip(event, resolveFromCatalog))).toContain(CATALOG_COLOR);
  });
});
