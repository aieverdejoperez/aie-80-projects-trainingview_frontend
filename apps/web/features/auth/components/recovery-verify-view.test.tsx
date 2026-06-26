// Tests del view puro recovery-verify (flujo recuperación vía token en la URL).
// Sin red: el view es presentación pura (props in / eventos out).

import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { renderWithProviders, screen } from '@/tests/shared/render';

import { RecoveryVerifyView } from './recovery-verify-view';
import type { RecoveryVerifyViewProps } from './recovery-verify-view-props';

function makeProps(overrides: Partial<RecoveryVerifyViewProps> = {}): RecoveryVerifyViewProps {
  return {
    phase: 'valid',
    email: 'demo@trainingview.es',
    newPassword: '',
    newPasswordConfirm: '',
    loading: false,
    requestNewLinkHref: '/auth/recovery',
    onNewPasswordChange: vi.fn(),
    onNewPasswordConfirmChange: vi.fn(),
    onSubmit: vi.fn(),
    ...overrides,
  };
}

describe('RecoveryVerifyView', () => {
  it('fase validating: muestra spinner / mensaje de verificación', () => {
    renderWithProviders(<RecoveryVerifyView {...makeProps({ phase: 'validating' })} />);
    expect(screen.getByLabelText('Cargando')).toBeInTheDocument();
    expect(screen.getByText(/Verificando el enlace/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Guardar contraseña/i })).not.toBeInTheDocument();
  });

  it('fase invalid: muestra mensaje de link caducado + CTA pedir otro', () => {
    renderWithProviders(<RecoveryVerifyView {...makeProps({ phase: 'invalid' })} />);
    expect(screen.getByRole('alert')).toHaveTextContent(/Enlace no válido o caducado/i);
    const cta = screen.getByRole('link', {
      name: /Solicitar un nuevo enlace/i,
    });
    expect(cta).toBeInTheDocument();
    expect(cta).toHaveAttribute('href', expect.stringContaining('/auth/recovery'));
  });

  it('fase valid: renderiza los 2 campos + botón guardar', () => {
    renderWithProviders(<RecoveryVerifyView {...makeProps()} />);
    expect(screen.getByLabelText(/^Nueva contraseña/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Confirma la contraseña/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Guardar contraseña/i })).toBeInTheDocument();
  });

  it('fase valid: muestra los criterios de contraseña (mínimo 12 caracteres)', () => {
    renderWithProviders(<RecoveryVerifyView {...makeProps()} />);
    expect(screen.getByText(/Mínimo 12 caracteres/i)).toBeInTheDocument();
  });

  it('fase valid: muestra el medidor de fortaleza cuando hay contraseña', () => {
    renderWithProviders(<RecoveryVerifyView {...makeProps({ newPassword: 'Sup3rSecret!Pwd' })} />);
    // El meter renderiza un label de fortaleza (Débil/Aceptable/Buena/Fuerte).
    expect(screen.getByText(/Débil|Aceptable|Buena|Fuerte/)).toBeInTheDocument();
  });

  it('fase valid: no muestra el medidor cuando la contraseña está vacía', () => {
    renderWithProviders(<RecoveryVerifyView {...makeProps({ newPassword: '' })} />);
    expect(screen.queryByText(/^(Débil|Aceptable|Buena|Fuerte)$/)).not.toBeInTheDocument();
  });

  it('fase valid: refleja errores por campo', () => {
    renderWithProviders(
      <RecoveryVerifyView
        {...makeProps({
          newPasswordError: 'Mínimo 8 caracteres',
          newPasswordConfirmError: 'Las contraseñas no coinciden',
        })}
      />,
    );
    expect(screen.getByText('Mínimo 8 caracteres')).toBeInTheDocument();
    expect(screen.getByText('Las contraseñas no coinciden')).toBeInTheDocument();
  });

  it('fase valid: muestra alert con server error', () => {
    renderWithProviders(
      <RecoveryVerifyView
        {...makeProps({
          serverError: {
            title: 'Error',
            body: 'No hemos podido cambiar la contraseña.',
          },
        })}
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Error');
    expect(screen.getByRole('alert')).toHaveTextContent('No hemos podido cambiar la contraseña.');
  });

  it('fase valid: llama onSubmit al pulsar guardar', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderWithProviders(<RecoveryVerifyView {...makeProps({ onSubmit })} />);
    await user.click(screen.getByRole('button', { name: /Guardar contraseña/i }));
    expect(onSubmit).toHaveBeenCalled();
  });

  it('fase valid: marca loading=true en el botón', () => {
    renderWithProviders(<RecoveryVerifyView {...makeProps({ loading: true })} />);
    expect(screen.getByRole('button', { name: /Guardar contraseña/i })).toHaveAttribute(
      'aria-busy',
      'true',
    );
  });
});
