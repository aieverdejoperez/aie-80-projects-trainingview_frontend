// Tests de `useOnboardingSportCatalog` — la costura entre el catálogo real y el wizard.
//
// Se mockea SOLO `useSportsQuery` (la llamada de red). `sportColor` y compañía corren de
// verdad: son justo las reglas que este módulo existe para no incumplir (sin `colorHex`
// se pinta neutro, nunca el color de otro deporte).

import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { NEUTRAL_SPORT_COLOR } from '@/shared/sports-catalog';

import { useOnboardingSportCatalog, useOnboardingSportNames } from './sport-options';

interface CatalogSport {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
  colorHex: string | null;
}

const refetch = vi.fn();
let state: { data?: CatalogSport[]; isPending: boolean; isError: boolean };

vi.mock('@/shared/sports-catalog', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/shared/sports-catalog')>()),
  useSportsQuery: () => ({ ...state, refetch }),
}));

/** Recorte del catálogo REAL de beta, con sus `code` en español. */
const SPORTS: CatalogSport[] = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    code: 'running',
    name: 'Running',
    isActive: true,
    // Hexadecimal a propósito: es la forma EXACTA en que el backend sirve `colorHex`
    // (`#RRGGBB` en mayúsculas) y la única que `sportColorFromHex` acepta. Aquí es un
    // dato de fixture, no un color de estilo: B7 prohíbe pintar con hex, no fingir al
    // backend con un formato que no usa.
    colorHex: '#1E824C',
  },
  {
    // Deporte SIN modalidades en beta: aquí se ofrece igual (el onboarding no pide
    // modalidad; el modal Nueva sesión sí, y por eso allí se oculta).
    id: '22222222-2222-4222-8222-222222222222',
    code: 'trailrunning',
    name: 'Trailrunning',
    isActive: true,
    colorHex: null,
  },
  {
    id: '33333333-3333-4333-8333-333333333333',
    code: 'gimnasio',
    name: 'Gimnasio',
    isActive: false,
    colorHex: null,
  },
];

beforeEach(() => {
  state = { data: SPORTS, isPending: false, isError: false };
  refetch.mockClear();
});

describe('useOnboardingSportCatalog', () => {
  it('ofrece los deportes activos del catálogo, incluidos los que no tienen modalidades', () => {
    const { result } = renderHook(() => useOnboardingSportCatalog());
    expect(result.current.options.map((o) => o.code)).toEqual(['running', 'trailrunning']);
  });

  it('un deporte sin `colorHex` se pinta neutro, nunca con el color de otro', () => {
    const { result } = renderHook(() => useOnboardingSportCatalog());
    const [running, trail] = result.current.options;
    expect(trail?.color).toBe(NEUTRAL_SPORT_COLOR);
    expect(trail?.color).not.toBe(running?.color);
  });

  it('un color que no es un color se degrada a neutro (no acaba en un style inline)', () => {
    state = {
      data: [{ ...SPORTS[0], colorHex: 'javascript:alert(1)' } as CatalogSport],
      isPending: false,
      isError: false,
    };
    const { result } = renderHook(() => useOnboardingSportCatalog());
    expect(result.current.options[0]?.color).toBe(NEUTRAL_SPORT_COLOR);
  });

  it('propaga cargando / error / vacío como ESTADOS, sin lanzar', () => {
    state = { isPending: true, isError: false };
    let hook = renderHook(() => useOnboardingSportCatalog());
    expect(hook.result.current.isPending).toBe(true);
    expect(hook.result.current.isEmpty).toBe(false);
    expect(hook.result.current.options).toEqual([]);

    state = { isPending: false, isError: true };
    hook = renderHook(() => useOnboardingSportCatalog());
    expect(hook.result.current.isError).toBe(true);
    expect(hook.result.current.isEmpty).toBe(false);

    // Catálogo vivo pero sin deportes activos: `isEmpty`, distinto de cargando y de error.
    state = {
      data: [SPORTS[2] as CatalogSport],
      isPending: false,
      isError: false,
    };
    hook = renderHook(() => useOnboardingSportCatalog());
    expect(hook.result.current.isEmpty).toBe(true);
  });

  it('`retry` vuelve a pedir el catálogo', () => {
    const { result } = renderHook(() => useOnboardingSportCatalog());
    result.current.retry();
    expect(refetch).toHaveBeenCalledOnce();
  });
});

describe('useOnboardingSportNames', () => {
  it('resuelve `code` → nombre del catálogo', () => {
    const { result } = renderHook(() => useOnboardingSportNames());
    expect(result.current.running).toBe('Running');
  });

  it('no inventa nombre para un `code` que el catálogo no trae', () => {
    const { result } = renderHook(() => useOnboardingSportNames());
    expect(result.current.hiking).toBeUndefined();
  });
});
