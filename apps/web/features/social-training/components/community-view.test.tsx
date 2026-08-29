// Buscar en la comunidad — Figma S6 (`19148:7710`).
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ EXISTE
//
// El buscador filtraba clubes, retos y quedadas… y NO rutas, que son el cuarto bloque con
// endpoint real (`GET social-training/routes`). Era lo único con datos de esta pantalla
// que no se podía encontrar, y no salta nada: el campo funciona, devuelve resultados, y
// simplemente le falta un cuarto de lo que hay.
//
// El S6 añade además una barra de ámbitos con recuento y las búsquedas recientes.

import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { TrainingChallenge } from '../challenges/api/contracts/challenges.contract';
import type { TrainingEvent } from '../events/api/contracts/events.contract';
import type { TrainingGroup } from '../groups/api/contracts/groups.contract';
import type { SharedRoute } from '../routes/api/contracts/routes.contract';
import { CommunityView } from './community-view';
import type { CommunityViewProps } from './community-view-props';

const GRUPO: TrainingGroup = {
  id: 'g1',
  name: 'Trail Runners Catalunya',
  sport: 'trail',
  memberCount: 248,
  isMember: false,
  description: 'Salidas de montaña por Collserola.',
  coverUrl: null,
};

const RETO: TrainingChallenge = {
  id: 'c1',
  name: '200 km en junio',
  metric: 'distance',
  goal: 200,
  unit: 'km',
  participantCount: 1340,
  joined: false,
  startAtUtc: '2026-08-01T00:00:00+00:00',
  endAtUtc: '2026-09-30T00:00:00+00:00',
  progress: null,
};

const QUEDADA: TrainingEvent = {
  id: 'e1',
  name: 'Marató Barcelona 2026',
  sport: 'running',
  startAtUtc: '2026-09-08T06:30:00+00:00',
  location: 'Avinguda Maria Cristina',
  attendeeCount: 1820,
  attending: false,
  type: 'race',
};

const RUTA: SharedRoute = {
  id: 'r1',
  name: 'Vuelta a Collserola',
  sport: 'trail',
  distanceM: 28400,
  elevationGainM: 980,
  surface: 'trail',
  savedByMe: false,
  thumbnailUrl: null,
};

function props(over: Partial<CommunityViewProps> = {}): CommunityViewProps {
  return {
    challenges: [RETO],
    groups: [GRUPO],
    events: [QUEDADA],
    routes: [RUTA],
    gamification: null,
    loading: false,
    error: false,
    onJoinChallenge: vi.fn(),
    onToggleGroup: vi.fn(),
    onRsvpEvent: vi.fn(),
    onToggleRoute: vi.fn(),
    onRetry: vi.fn(),
    ...over,
  };
}

const campo = () => screen.getByRole('searchbox');
const ambito = (nombre: RegExp) => screen.getByRole('tab', { name: nombre });

beforeEach(() => {
  try {
    localStorage.clear();
  } catch {
    // En un entorno sin `localStorage` la pantalla tiene que funcionar igual.
  }
});

describe('Descubrir · las rutas también se buscan', () => {
  it('la ruta aparece sin buscar nada', () => {
    render(<CommunityView {...props()} />);
    expect(screen.getByText('Vuelta a Collserola')).toBeTruthy();
  });

  it('buscar por nombre ENCUENTRA la ruta', () => {
    // Éste es el caso que faltaba: antes, escribir «collserola» encontraba el club y
    // dejaba la ruta fuera, sin que nada lo dijera.
    render(<CommunityView {...props()} />);
    fireEvent.change(campo(), { target: { value: 'collserola' } });

    expect(screen.getByText('Vuelta a Collserola')).toBeTruthy();
    expect(ambito(/^Rutas/).textContent).toContain('1');
  });

  it('busca también por deporte y por superficie', () => {
    render(<CommunityView {...props()} />);
    fireEvent.change(campo(), { target: { value: 'trail' } });
    expect(ambito(/^Rutas/).textContent).toContain('1');
  });

  it('CONTROL · una búsqueda imposible deja las rutas a CERO', () => {
    // Sin este caso, un filtro roto que devolviera siempre todo pasaría los dos de
    // arriba y el contador no estaría midiendo nada.
    render(<CommunityView {...props()} />);
    fireEvent.change(campo(), { target: { value: 'zzzzz' } });

    expect(ambito(/^Rutas/).textContent).toContain('0');
    expect(ambito(/^Todo/).textContent).toContain('0');
    expect(screen.queryByText('Vuelta a Collserola')).toBeNull();
  });
});

describe('Descubrir · la barra de ámbitos', () => {
  it('son CINCO, y cada uno dice cuántos hay', () => {
    render(<CommunityView {...props()} />);
    const tabs = screen.getAllByRole('tab').map((t) => t.textContent);
    // CINCO, no siete: el S6 tiene además «Personas» y «Etiquetas», y de ninguna de
    // las dos hay endpoint. Dos pestañas que no encuentran nada son dos mentiras.
    expect(tabs).toHaveLength(5);
    expect(ambito(/^Todo/).textContent).toContain('4');
  });

  it('elegir un ámbito ESCONDE los demás', () => {
    render(<CommunityView {...props()} />);
    // CONTROL: con «Todo», los cuatro están.
    expect(screen.getByText('Trail Runners Catalunya')).toBeTruthy();
    expect(screen.getByText('Vuelta a Collserola')).toBeTruthy();

    fireEvent.click(ambito(/^Rutas/));

    expect(screen.queryByText('Trail Runners Catalunya')).toBeNull();
    expect(screen.getByText('Vuelta a Collserola')).toBeTruthy();
  });

  it('el ámbito elegido se anuncia a quien no ve el color', () => {
    render(<CommunityView {...props()} />);
    fireEvent.click(ambito(/^Retos/));
    expect(ambito(/^Retos/).getAttribute('aria-selected')).toBe('true');
    expect(ambito(/^Todo/).getAttribute('aria-selected')).toBe('false');
  });
});

describe('Descubrir · búsquedas recientes', () => {
  it('se guarda al TERMINAR de escribir, no en cada tecla', () => {
    render(<CommunityView {...props()} />);
    fireEvent.change(campo(), { target: { value: 'collserola' } });

    // Todavía no: guardando en cada `onChange`, «collserola» dejaría diez entradas
    // —«c», «co», «col»…— y la lista sería basura.
    expect(screen.queryByText(/búsquedas recientes/i)).toBeNull();

    fireEvent.keyDown(campo(), { key: 'Enter' });
    fireEvent.change(campo(), { target: { value: '' } });

    expect(screen.getByText(/búsquedas recientes/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'collserola' })).toBeTruthy();
  });

  it('pulsar una reciente vuelve a buscarla', () => {
    render(<CommunityView {...props()} />);
    fireEvent.change(campo(), { target: { value: 'collserola' } });
    fireEvent.blur(campo());
    fireEvent.change(campo(), { target: { value: '' } });

    fireEvent.click(screen.getByRole('button', { name: 'collserola' }));
    expect((campo() as HTMLInputElement).value).toBe('collserola');
  });

  it('CONTROL · una búsqueda de una sola letra NO se guarda', () => {
    // Guardar «c» no ayuda a nadie y desplaza a las que sí sirven.
    render(<CommunityView {...props()} />);
    fireEvent.change(campo(), { target: { value: 'c' } });
    fireEvent.keyDown(campo(), { key: 'Enter' });
    fireEvent.change(campo(), { target: { value: '' } });

    expect(screen.queryByText(/búsquedas recientes/i)).toBeNull();
  });

  it('mientras buscas NO estorban', () => {
    render(<CommunityView {...props()} />);
    fireEvent.change(campo(), { target: { value: 'collserola' } });
    fireEvent.keyDown(campo(), { key: 'Enter' });
    // Con el campo lleno siguen escondidas: el sitio que ocupan es el de los resultados.
    expect(screen.queryByText(/búsquedas recientes/i)).toBeNull();
  });
});
