// El programmingio RESUELVE datos ya guardados; no ofrece opciones. Por eso pide el catálogo
// en modo `historical` y no `selectable`.
//
// Esto no es un detalle de fontanería: es la regresión del 2026-07-29. El backend pasó a
// servir a la app solo el catálogo activo (`070ce5a`), las actividades siguieron apuntando
// por id a sus modalidades, y las que se habían dado de baja dejaron de estar en el índice
// del resolver. Resultado: 14 de 30 eventos de una temporada de beta pintados sin
// pictograma y sin color. El scope es lo único que separa las dos lecturas, así que se
// vigila el cableado, no solo el join.

import type { Sport, SportDiscipline } from '@/shared/sports-catalog';
import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildSportPresentationResolver, useSportPresentationResolver } from './sport-presentation';

const scopesPedidos: { sports: string[]; disciplines: string[] } = {
  sports: [],
  disciplines: [],
};

vi.mock('@/shared/sports-catalog', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/shared/sports-catalog')>()),
  useSportsQuery: (options: unknown) => {
    scopesPedidos.sports.push((options as any)?.scope);
    return { data: [], isPending: false };
  },
  useSportDisciplinesQuery: (options: unknown) => {
    scopesPedidos.disciplines.push((options as any)?.scope);
    return { data: [], isPending: false };
  },
}));

beforeEach(() => {
  scopesPedidos.sports = [];
  scopesPedidos.disciplines = [];
});

describe('useSportPresentationResolver · pide el catálogo con las bajas', () => {
  it('pide deportes y modalidades en modo histórico, nunca el catálogo elegible', () => {
    renderHook(() => useSportPresentationResolver());

    expect(scopesPedidos.sports).toContain('historical');
    expect(scopesPedidos.disciplines).toContain('historical');
    expect(scopesPedidos.sports).not.toContain('selectable');
    expect(scopesPedidos.disciplines).not.toContain('selectable');
  });
});

describe('una modalidad dada de baja conserva su identidad', () => {
  const DE_BAJA_COLOR = '#8B5CF6';

  // Lo que devuelve el backend con includeInactive=true: el deporte sigue ahí, con su
  // color y su code, marcado como no elegible.
  const ciclismoDeBaja: Sport = {
    id: 'a1b2c3d4-0009-4e5f-8a6b-7c8d9e0f1a2b',
    code: 'ciclismo',
    name: 'Ciclismo',
    type: 'Deportiva',
    isActive: false,
    colorHex: DE_BAJA_COLOR,
  };

  const rodillo: SportDiscipline = {
    id: 'd1d2d3d4-0009-4e5f-8a6b-7c8d9e0f1a2b',
    sportId: ciclismoDeBaja.id,
    code: 'rodillo',
    name: 'Rodillo',
    isActive: false,
  };

  it('la actividad histórica sigue pintándose con el color y el pictograma de su deporte', () => {
    const resolve = buildSportPresentationResolver({
      sports: [ciclismoDeBaja],
      disciplines: [rodillo],
      ready: true,
    });

    const presentation = resolve(rodillo.id);

    expect(presentation.sportColor).toBe(DE_BAJA_COLOR);
    expect(presentation.sport).toBe('cycling');
    expect(presentation.sportLabel).toBe('Ciclismo');
  });
});
