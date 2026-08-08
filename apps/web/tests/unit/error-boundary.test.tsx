// El boundary raíz (`app/error.tsx`) tiene que dejar rastro de verdad.
//
// Regresión que cubre: durante meses emitía `auth.login.error` con
// `reason: 'invalid_credentials'` para CUALQUIER error de la app (contaminando
// la analítica de login) y su `console.error` estaba apagado en producción.

import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import RootError from '@/app/error';
import type { EventPayload } from '@/shared/analytics';
import { flush, registerAdapter } from '@/shared/analytics';
import { resetClientErrorThrottle } from '@/shared/observability';

describe('app/error.tsx — boundary raíz', () => {
  let seen: EventPayload[];

  beforeEach(() => {
    resetClientErrorThrottle();
    seen = [];
    registerAdapter((batch) => seen.push(...batch));
    Object.defineProperty(navigator, 'sendBeacon', {
      value: vi.fn(() => true),
      configurable: true,
    });
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    window.history.replaceState({}, '', '/es/home');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('emite app.error.boundary con los campos depurables', () => {
    const error = Object.assign(new Error('fallo al cargar temporadas'), {
      digest: 'deadbeef',
    });

    render(<RootError error={error} reset={() => undefined} />);
    flush();

    const boundaryEvents = seen.filter((e) => e.id === 'app.error.boundary');
    expect(boundaryEvents).toHaveLength(1);
    expect(boundaryEvents[0]?.props).toMatchObject({
      scope: 'root',
      app: 'web',
      name: 'Error',
      message: 'fallo al cargar temporadas',
      digest: 'deadbeef',
      route: '/es/home',
    });
    expect(seen.some((e) => e.id === 'auth.login.error')).toBe(false);
  });

  it('muestra la referencia del error al usuario', () => {
    render(
      <RootError
        error={Object.assign(new Error('boom'), { digest: 'deadbeef' })}
        reset={() => undefined}
      />,
    );

    expect(screen.getByText(/ref: deadbeef/)).toBeInTheDocument();
  });
});
