// La barra derecha del muro — Figma S1 (`19135:7401`).
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ EXISTE ESTE FICHERO
//
// La columna tenía CERO pruebas y un corte prematuro: `if (enMarcha.length === 0 &&
// !proxima) return null` se ejecutaba antes de pintar «Sugerencias para ti» y «Tu semana
// en social». Esos dos bloques vienen del MURO; los retos y las quedadas vienen de OTRA
// feature. Sin un solo reto apuntado, dos bloques con dato se caían de la pantalla y no
// había ningún error que mirar: la barra simplemente no estaba.
//
// La primera prueba es exactamente ese caso. Si alguien devuelve el corte a como estaba,
// se pone roja.

import { describe, expect, it, vi } from 'vitest';

import { renderWithProviders } from '../shared/render';

const muro = {
  data: {
    suggestions: [
      {
        id: 'p-1',
        name: 'Marta Ferrer',
        initials: 'MF',
        reason: 'Rodó tu ruta favorita · 4 amigos en común',
        sport: 'cycling',
        following: false,
      },
    ],
    weekInSocial: {
      kudos: 148,
      comments: 32,
      followers: 9,
      topPost: 'Tu salida del sábado',
    },
  },
};

vi.mock('@/features/feed', () => ({
  useFeedQuery: () => muro,
  useFollowSuggestionMutation: () => ({
    mutate: vi.fn(),
    isPending: false,
    variables: undefined,
  }),
}));

// SIN retos y SIN quedadas: es el caso que se perdía.
vi.mock('@/features/social-training/challenges/api/queries/use-challenges', () => ({
  useTrainingChallengesQuery: () => ({ data: { items: [] } }),
}));
vi.mock('@/features/social-training/events/api/queries/use-events', () => ({
  useTrainingEventsQuery: () => ({ data: { items: [] } }),
  useRsvpEventMutation: () => ({ mutate: vi.fn(), isPending: false }),
}));

import { ColumnaDelMuro } from '@/components/social/columna-del-muro';

describe('La columna del muro', () => {
  it('SIN retos ni quedadas sigue pintando las sugerencias y la semana', () => {
    const { container } = renderWithProviders(<ColumnaDelMuro />);
    expect(container.textContent).toContain('Sugerencias para ti');
    expect(container.textContent).toContain('Tu semana en social');
  });

  it('y la sugerencia trae su MOTIVO, no sólo el nombre', () => {
    // Sin el porqué, «Seguir» es una lista de desconocidos. El motivo es la mitad de
    // para qué sirve el bloque.
    const { container } = renderWithProviders(<ColumnaDelMuro />);
    expect(container.textContent).toContain('Marta Ferrer');
    expect(container.textContent).toContain('4 amigos en común');
  });

  it('las tres cifras de la semana salen con su número', () => {
    const { container } = renderWithProviders(<ColumnaDelMuro />);
    expect(container.textContent).toContain('148');
    expect(container.textContent).toContain('32');
    expect(container.textContent).toContain('9');
  });
});
