// Tests del view puro Apple private relay — sin red ni providers de datos.

import { describe, expect, it, vi } from 'vitest';

import { fireEvent, renderWithProviders, screen } from '@/tests/shared/render';

import { SsoAppleRelayView, type SsoAppleRelayViewProps } from './sso-apple-relay-view';

function makeProps(overrides: Partial<SsoAppleRelayViewProps> = {}): SsoAppleRelayViewProps {
  return {
    relayEmail: 'marti.private-relay@privaterelay.appleid.com',
    hideEmail: true,
    submitting: false,
    onToggle: vi.fn(),
    onContinue: vi.fn(),
    ...overrides,
  };
}

describe('SsoAppleRelayView', () => {
  it('muestra titular, email relay y toggle activo', () => {
    renderWithProviders(<SsoAppleRelayView {...makeProps()} />);
    expect(screen.getByRole('heading', { name: /Oculta tu correo real/i })).toBeInTheDocument();
    expect(screen.getByText('marti.private-relay@privaterelay.appleid.com')).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: /Ocultar mi email/i })).toHaveAttribute(
      'aria-checked',
      'true',
    );
  });

  it('el toggle apagado oculta el email relay y cambia el CTA', () => {
    renderWithProviders(<SsoAppleRelayView {...makeProps({ hideEmail: false })} />);
    expect(
      screen.queryByText('marti.private-relay@privaterelay.appleid.com'),
    ).not.toBeInTheDocument();
    expect(screen.getByText(/Se usará tu email real de Apple/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Continuar con mi email/i })).toBeInTheDocument();
  });

  it('dispara onToggle y onContinue', () => {
    const onToggle = vi.fn();
    const onContinue = vi.fn();
    renderWithProviders(<SsoAppleRelayView {...makeProps({ onToggle, onContinue })} />);
    fireEvent.click(screen.getByRole('switch', { name: /Ocultar mi email/i }));
    expect(onToggle).toHaveBeenCalledWith(false);
    fireEvent.click(screen.getByRole('button', { name: /Continuar con email oculto/i }));
    expect(onContinue).toHaveBeenCalledOnce();
  });
});
