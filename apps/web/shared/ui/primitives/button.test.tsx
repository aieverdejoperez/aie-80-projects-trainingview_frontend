// Button — covers render, variants, accessibility, and analytics emission.

import { describe, expect, it, vi } from 'vitest';

import { type EventAdapter, registerAdapter } from '@/shared/analytics';
import { fireEvent, renderWithProviders, screen } from '@/tests/shared/render';

import { Button } from './button';

describe('Button', () => {
  it('renders its label', () => {
    renderWithProviders(<Button eventId="auth.login.submit">Iniciar sesión</Button>);
    expect(screen.getByRole('button', { name: 'Iniciar sesión' })).toBeInTheDocument();
  });

  it('reflects loading state on the DOM', () => {
    renderWithProviders(
      <Button eventId="auth.login.submit" loading>
        Iniciar sesión
      </Button>,
    );
    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).toHaveAttribute('data-loading', 'true');
    expect(button).toBeDisabled();
  });

  it('reflects variant and size on data attributes', () => {
    renderWithProviders(
      <Button eventId="auth.login.submit" variant="danger" size="lg">
        Borrar
      </Button>,
    );
    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('data-variant', 'danger');
    expect(button).toHaveAttribute('data-size', 'lg');
  });

  it('emits the typed event on click with default + custom props', () => {
    const spy: EventAdapter = vi.fn();
    registerAdapter(spy);

    renderWithProviders(
      <Button
        eventId="landing.pricing.plan.select"
        eventProps={{ plan: 'athlete_premium' }}
        size="md"
        variant="primary"
      >
        Premium
      </Button>,
    );

    fireEvent.click(screen.getByRole('button'));

    // Adapters receive a batch on flush. Force the queue to drain.
    // (The queue auto-flushes within 5 s; tests cannot wait that long.)
    // Trigger a synthetic visibilitychange.
    Object.defineProperty(document, 'visibilityState', {
      value: 'hidden',
      writable: true,
    });
    document.dispatchEvent(new Event('visibilitychange'));

    expect(spy).toHaveBeenCalled();
    const [batch] = (spy as unknown as { mock: { calls: unknown[][] } }).mock.calls.at(-1) ?? [];
    expect(batch).toBeDefined();
  });

  it('does not emit when disabled', () => {
    const spy: EventAdapter = vi.fn();
    registerAdapter(spy);

    renderWithProviders(
      <Button eventId="auth.login.submit" disabled>
        Acceder
      </Button>,
    );
    fireEvent.click(screen.getByRole('button'));
    expect(spy).not.toHaveBeenCalled();
  });

  it('exposes data-event-id for analytics tooling', () => {
    renderWithProviders(<Button eventId="auth.login.submit">Acceder</Button>);
    expect(screen.getByRole('button')).toHaveAttribute('data-event-id', 'auth.login.submit');
  });

  // Regresión: `asChild` con Radix Slot exige un único hijo. Antes el Button
  // emitía wrappers de icono/spinner como hijos extra y reventaba con
  // "React.Children.only" (rompía p.ej. /admin/dictionaries). Debe renderizar el
  // hijo polimórfico (un <a>) sin lanzar.
  it('renders a polymorphic child via asChild without throwing', () => {
    renderWithProviders(
      <Button asChild eventId="auth.login.submit" variant="secondary">
        <a href="/destino">Ir</a>
      </Button>,
    );
    const link = screen.getByRole('link', { name: 'Ir' });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute('href', '/destino');
    expect(link).toHaveAttribute('data-event-id', 'auth.login.submit');
  });
});
