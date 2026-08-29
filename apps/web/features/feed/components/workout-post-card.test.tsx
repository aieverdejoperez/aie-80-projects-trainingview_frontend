// La tarjeta de actividad del muro, contra el nodo S1 (`19136:7434`).
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ ESTOS TRES CAMPOS Y NO OTROS
//
// El nodo pone TRES cifras —distancia, tiempo y desnivel—, una barra de reparto por zonas
// con su rótulo («34 % en Z3 · 8 % en Z5») y el lugar en la línea del autor. La tarjeta
// enseñaba dos cifras y nada más, y un comentario en el fichero explicaba que faltaban
// porque «no están en el contrato».
//
// Lo que cambió el criterio fue medir el backend: `api-spec/app-api.json` tiene 128 rutas y
// **ni una** de `feed`, `social`, `posts` o `reactions`. El muro entero es frontend-first
// sobre MSW, así que aquí el contrato del frontend ES la especificación — igual que dice
// `performance.contract.ts` de sí mismo. Declarar CAMPOS de una actividad no es inventar;
// inventar sería declarar MECÁNICAS (guardar publicaciones, fotos), y eso sigue fuera.
//
// De paso: el mismo comentario afirmaba que «el backend TIENE `GET /posts/{id}/reactions`».
// No lo tiene — cero rutas con `posts`, cero apariciones de `reactions`. Un comentario que
// justifica una ausencia apoyándose en algo inexistente es peor que no explicarla.

import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/shared/sports-catalog/use-sports-catalog', () => ({
  useSportsQuery: () => ({ data: [] }),
  useSportDisciplinesQuery: () => ({ data: [] }),
}));

import type { FeedItem } from '../api/contracts/feed.contract';
import { WorkoutPostCard } from './workout-post-card';

const ACTIVIDAD: FeedItem = {
  id: 'p1',
  author: { id: 'u1', name: 'Ana Ferrer', avatarUrl: null },
  kind: 'activity',
  text: 'Tirada larga de domingo.',
  createdAtUtc: '2026-08-29T08:00:00Z',
  likeCount: 23,
  commentCount: 3,
  likedByMe: true,
  activitySummary: {
    sport: 'running',
    distanceM: 21097,
    durationMin: 112,
    elevationGainM: 184,
    location: 'Collserola, Barcelona',
    zones: [
      { zone: 1, pct: 12 },
      { zone: 2, pct: 46 },
      { zone: 3, pct: 34 },
      { zone: 4, pct: 8 },
    ],
    date: '2026-08-29',
  },
};

const pinta = (item: FeedItem) =>
  render(<WorkoutPostCard item={item} liking={false} onLike={vi.fn()} onComment={vi.fn()} />);

/** Los tramos de la barra: los `span` cuyo color sale de la rampa de zonas. */
const tramos = (c: HTMLElement) =>
  [...c.querySelectorAll('span[style*="width"]')].filter((s) =>
    (s.getAttribute('style') ?? '').includes('--color-zone-'),
  );

describe('la tarjeta de actividad del muro', () => {
  it('enseña las TRES cifras del nodo', () => {
    pinta(ACTIVIDAD);
    expect(screen.getByText('Distancia')).toBeTruthy();
    expect(screen.getByText('Tiempo')).toBeTruthy();
    expect(screen.getByText('Desnivel')).toBeTruthy();
    expect(screen.getByText('184')).toBeTruthy();
  });

  it('el lugar va en la línea del autor, junto al deporte y la hora', () => {
    const { container } = pinta(ACTIVIDAD);
    expect(container.textContent).toContain('Collserola, Barcelona');
  });

  it('la barra tiene un tramo por zona, con el ancho de su porcentaje', () => {
    const { container } = pinta(ACTIVIDAD);
    const anchos = tramos(container).map((s) => (s as HTMLElement).style.width);
    expect(anchos).toEqual(['12%', '46%', '34%', '8%']);
  });

  it('CONTROL · el rótulo nombra las zonas ALTAS, no las que más pesan', () => {
    // Z2 es el 46 % y no se nombra: que casi todo vaya en Z2 se da por hecho en cualquier
    // sesión. Lo que informa es que hubo un 8 % en Z4. Sin este caso, un rótulo que
    // ordenara por porcentaje pasaría las demás pruebas.
    pinta(ACTIVIDAD);
    expect(screen.getByText('34 % en Z3 · 8 % en Z4')).toBeTruthy();
  });

  it('CONTROL · sin los campos nuevos, no se inventa ninguno', () => {
    // Es el caso de la actividad de piscina: no tiene desnivel, y un «0 m+» diría que esta
    // actividad se mide en metros de subida, que es falso.
    const { container } = pinta({
      ...ACTIVIDAD,
      activitySummary: { sport: 'swimming', distanceM: 3200, durationMin: 58 },
    });
    expect(screen.queryByText('Desnivel')).toBeNull();
    expect(tramos(container)).toHaveLength(0);
    expect(container.textContent).not.toContain('Collserola');
    // Y las dos que sí hay siguen.
    expect(screen.getByText('Distancia')).toBeTruthy();
  });

  it('una zona al 0 % no ocupa un tramo', () => {
    const { container } = pinta({
      ...ACTIVIDAD,
      activitySummary: {
        ...ACTIVIDAD.activitySummary,
        sport: 'running',
        zones: [
          { zone: 1, pct: 60 },
          { zone: 2, pct: 40 },
          { zone: 5, pct: 0 },
        ],
      },
    });
    expect(tramos(container)).toHaveLength(2);
  });
});
