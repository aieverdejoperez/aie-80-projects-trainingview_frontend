import { describe, expect, it } from 'vitest';

import type { SeasonListItem } from '../api/contracts/season-list.contract';
import seasonListFixture from '../api/mocks/fixtures/season-list.json';
import {
  athleteOptionsFrom,
  countActiveSeasons,
  filterSeasons,
  formatSeasonDate,
  formatSeasonDateRange,
  seasonSubtitle,
  toSeasonRows,
} from './seasons-rows';

// El fixture del mock ES el caso real de la pantalla: 2 activas, 1 borrador,
// 1 completada, 1 archivada. Si alguien lo cambia, estas pruebas lo dicen.
const ITEMS = seasonListFixture.seasons as unknown as SeasonListItem[];

describe('seasons-rows · el estado llega a la fila', () => {
  it('conserva el status de las CINCO temporadas del fixture', () => {
    const rows = toSeasonRows(ITEMS);

    expect(rows).toHaveLength(5);
    expect(rows.map((r) => r.status)).toEqual([
      'activa',
      'activa',
      'borrador',
      'completada',
      'archivada',
    ]);
  });

  it('CONTROL: una temporada sin status deja la celda vacía en vez de inventarla', () => {
    const { status: _dropped, ...withoutStatus } = ITEMS[0];

    const [row] = toSeasonRows([withoutStatus as SeasonListItem]);

    expect(row.status).toBeUndefined();
    // Y el mismo item CON status sí lo trae — si este control no cambiara, la
    // prueba de arriba pasaría igual con un mapeo que ignorase el campo.
    expect(toSeasonRows([ITEMS[0]])[0].status).toBe('activa');
  });

  it('cuenta las activas para el resumen de cabecera', () => {
    expect(countActiveSeasons(ITEMS)).toBe(2);
    expect(countActiveSeasons(ITEMS.filter((s) => s.status !== 'activa'))).toBe(0);
  });
});

describe('seasons-rows · columnas derivadas', () => {
  it('formatea el día sin desplazarlo por zona horaria', () => {
    // `new Date('2026-01-01')` es medianoche UTC: en un huso al oeste cae el
    // 31 de diciembre y la temporada empezaría un año antes.
    expect(formatSeasonDate('2026-01-01')).toContain('2026');
    expect(formatSeasonDate('2026-01-01')).toContain('1');
    expect(formatSeasonDate('2026-01-01')).not.toContain('2025');
  });

  it('distingue temporada ABIERTA (sin fin) de temporada sin fechas', () => {
    expect(formatSeasonDateRange('2026-01-01', '2026-12-31')).toContain('–');
    expect(formatSeasonDateRange('2026-01-01', null)).toMatch(/^Desde /);
    expect(formatSeasonDateRange(null, null)).toBe('—');
  });

  it('usa la carrera A como subtítulo y omite el subtítulo si no hay objetivos', () => {
    // sample-1 tiene una A (Ironman) y una B (Half Cambrils): manda la A.
    expect(seasonSubtitle(ITEMS[0])).toContain('Ironman 70.3 Barcelona');
    expect(seasonSubtitle(ITEMS[0])).not.toContain('Half Cambrils');
    // sample-3 no tiene objetivos.
    expect(seasonSubtitle(ITEMS[2])).toBeUndefined();
  });

  it('rellena atleta, duración y modelo desde el contrato', () => {
    const rows = toSeasonRows(ITEMS);

    expect(rows[0].athleteName).toBe('Laura Martín');
    expect(rows[0].durationWeeks).toBe(52);
    expect(rows[0].model).toBe('atr');
    // sample-3 está asignada a un GRUPO, no a un atleta.
    expect(rows[2].athleteName).toBe('Grupo juvenil');
  });
});

describe('seasons-rows · búsqueda y filtro', () => {
  it('busca ignorando acentos y también por evento objetivo', () => {
    expect(filterSeasons(ITEMS, 'triatlon', '')).toHaveLength(1);
    expect(filterSeasons(ITEMS, 'Valencia', '')).toHaveLength(1);
    expect(filterSeasons(ITEMS, 'zzz-no-existe', '')).toHaveLength(0);
    expect(filterSeasons(ITEMS, '', '')).toHaveLength(5);
  });

  it('filtra por atleta o grupo', () => {
    expect(filterSeasons(ITEMS, '', 'ath_001')).toHaveLength(1);
    expect(filterSeasons(ITEMS, '', 'grp_juvenil')).toHaveLength(1);
    expect(filterSeasons(ITEMS, '', 'ath_desconocido')).toHaveLength(0);
  });

  it('deduce las opciones del filtro de las propias temporadas', () => {
    const options = athleteOptionsFrom(ITEMS);

    expect(options.map((o) => o.id).sort()).toEqual([
      'ath_001',
      'ath_002',
      'ath_003',
      'ath_004',
      'grp_juvenil',
    ]);
    expect(options.every((o) => o.label.length > 0)).toBe(true);
  });
});
