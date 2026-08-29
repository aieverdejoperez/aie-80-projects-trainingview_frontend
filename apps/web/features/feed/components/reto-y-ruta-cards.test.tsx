// Las dos publicaciones nuevas del muro: reto del club y ruta guardada.
//
// Lo que se prueba NO es que se pinten —eso lo dice la captura— sino las decisiones que
// tienen dentro y que se romperían sin avisar: qué se calcula, qué se acota y, sobre todo,
// QUÉ NO SE INVENTA. El nodo pide siete cosas que ningún contrato tiene, y la tentación de
// rellenarlas con algo plausible es exactamente lo que hay que dejar clavado.

import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { FeedItem } from '@/features/feed/api/contracts/feed.contract';
import { RetoDelClubCard, RutaGuardadaCard } from '@/features/feed/components/reto-y-ruta-cards';

const AUTOR = { id: 'grp-1', name: 'Club Ciclista Palma', avatarUrl: null };

function itemReto(challenge: Partial<NonNullable<FeedItem['challenge']>>): FeedItem {
  return {
    id: 'f1',
    author: AUTOR,
    kind: 'challenge',
    text: null,
    createdAtUtc: new Date().toISOString(),
    likeCount: 0,
    commentCount: 0,
    likedByMe: false,
    challenge: {
      id: 'c1',
      name: '500 km en noviembre',
      goal: 500,
      unit: 'km',
      progress: 356,
      participantCount: 18,
      endAtUtc: '2026-11-30T23:59:00Z',
      joined: true,
      ...challenge,
    },
  } as unknown as FeedItem;
}

function itemRuta(route: Partial<NonNullable<FeedItem['route']>>): FeedItem {
  return {
    id: 'f2',
    author: { id: 'u1', name: 'Sergi Costa', avatarUrl: null },
    kind: 'route',
    text: null,
    createdAtUtc: new Date().toISOString(),
    likeCount: 0,
    commentCount: 0,
    likedByMe: false,
    route: {
      id: 'r1',
      name: 'Serra de Tramuntana',
      sport: 'cycling',
      distanceM: 84000,
      elevationGainM: 1980,
      surface: 'road',
      savedByMe: false,
      thumbnailUrl: null,
      ...route,
    },
  } as unknown as FeedItem;
}

describe('Reto del club', () => {
  it('el avance sale del dato, no de un número escrito a mano', () => {
    const { container } = render(<RetoDelClubCard item={itemReto({})} />);
    expect(container.textContent).toContain('Llevas 356 km');
    expect(container.textContent).toContain('71 %');
    expect(container.textContent).toContain('quedan 144 km');
  });

  it('un objetivo SUPERADO no pinta una barra de más del 100 %', () => {
    const { container } = render(<RetoDelClubCard item={itemReto({ progress: 650 })} />);
    const barra = container.querySelector('[role=progressbar]');
    expect(barra?.getAttribute('aria-valuenow')).toBe('100');
  });

  it('CONTROL · sin participar NO dice «llevas»: no hay avance mío que contar', () => {
    const { container } = render(
      <RetoDelClubCard item={itemReto({ joined: false, progress: null })} />,
    );
    expect(container.textContent).not.toContain('Llevas');
    expect(container.querySelector('[role=progressbar]')).toBeNull();
    expect(container.textContent).toContain('Ver el reto');
  });

  it('NO se inventa el puesto en la clasificación, que no existe en el contrato', () => {
    const { container } = render(<RetoDelClubCard item={itemReto({})} />);
    expect(container.textContent).not.toMatch(/vas \d+º/);
  });
});

describe('Ruta guardada', () => {
  it('los miles llevan punto, como el nodo («1.980 m+»)', () => {
    // `toLocaleString('es-ES')` NO agrupa cuatro cifras y sacaba «1980». Lo cazó la sonda
    // contra el Figma.
    const { container } = render(<RutaGuardadaCard item={itemRuta({})} />);
    expect(container.textContent).toContain('1.980 m+');
    expect(container.textContent).toContain('84 km');
  });

  it('la superficie se traduce, no se enseña el código del contrato', () => {
    const asfalto = render(<RutaGuardadaCard item={itemRuta({ surface: 'road' })} />);
    const monte = render(<RutaGuardadaCard item={itemRuta({ surface: 'trail' })} />);
    expect(asfalto.container.textContent).toContain('Asfalto');
    expect(asfalto.container.textContent).not.toContain('road');
    expect(monte.container.textContent).toContain('Montaña');
  });

  it('CONTROL · sólo dice «ya la tienes guardada» si de verdad la tengo', () => {
    const no = render(<RutaGuardadaCard item={itemRuta({ savedByMe: false })} />);
    const si = render(<RutaGuardadaCard item={itemRuta({ savedByMe: true })} />);
    expect(no.container.textContent).not.toContain('Ya la tienes guardada');
    expect(si.container.textContent).toContain('Ya la tienes guardada');
  });

  it('NO se inventan la región, la dureza ni el hashtag del Figma', () => {
    const { container } = render(<RutaGuardadaCard item={itemRuta({})} />);
    for (const inventado of ['MALLORCA', 'Dureza', '#tramuntana']) {
      expect(container.textContent).not.toContain(inventado);
    }
  });
});
