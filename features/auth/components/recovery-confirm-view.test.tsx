// Tests del view puro recovery-confirm. TV-548.

import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { renderWithProviders, screen } from '@/tests/shared/render';

import { RecoveryConfirmView, type RecoveryConfirmViewProps } from './recovery-confirm-view';

function makeProps(overrides: Partial<RecoveryConfirmViewProps> = {}): RecoveryConfirmViewProps {
  return {
    email: '',
    temporaryPassword: '',
    newPassword: '',
    newPasswordConfirm: '',
    loading: false,
    onEmailChange: vi.fn(),
    onTemporaryPasswordChange: vi.fn(),
    onNewPasswordChange: vi.fn(),
    onNewPasswordConfirmChange: vi.fn(),
    onSubmit: vi.fn(),
    ...overrides,
  };
}

describe('RecoveryConfirmView', () => {
  it('renderiza los 4 campos + botón cambiar contraseña', () => {
    renderWithProviders(<RecoveryConfirmView {...makeProps()} />);
    expect(screen.getByLabelText(/^Email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Contraseña temporal/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Nueva contraseña/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Confirma la contraseña/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Cambiar contraseña/i })).toBeInTheDocument();
  });

  it('pre-rellena email desde props', () => {
    renderWithProviders(<RecoveryConfirmView {...makeProps({ email: 'foo@bar.com' })} />);
    expect(screen.getByLabelText(/^Email/i)).toHaveValue('foo@bar.com');
  });

  it('muestra contador caracteres nueva contraseña', () => {
    renderWithProviders(<RecoveryConfirmView {...makeProps({ newPassword: 'pass12' })} />);
    expect(screen.getByText(/Fortaleza actual/i)).toBeInTheDocument();
    expect(screen.getByText('6')).toBeInTheDocument();
  });

  it('muestra alert con server error', () => {
    renderWithProviders(
      <RecoveryConfirmView
        {...makeProps({
          serverError: { title: 'Clave inválida', body: 'La clave temporal no es correcta.' },
        })}
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Clave inválida');
    expect(screen.getByRole('alert')).toHaveTextContent('La clave temporal no es correcta.');
  });

  it('refleja errores por campo', () => {
    renderWithProviders(
      <RecoveryConfirmView
        {...makeProps({
          emailError: 'Email no válido',
          temporaryPasswordError: 'Clave temporal requerida',
          newPasswordError: 'Mínimo 8 caracteres',
          newPasswordConfirmError: 'Las contraseñas no coinciden',
        })}
      />,
    );
    expect(screen.getByText('Email no válido')).toBeInTheDocument();
    expect(screen.getByText('Clave temporal requerida')).toBeInTheDocument();
    expect(screen.getByText('Mínimo 8 caracteres')).toBeInTheDocument();
    expect(screen.getByText('Las contraseñas no coinciden')).toBeInTheDocument();
  });

  it('llama onSubmit al pulsar cambiar contraseña', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderWithProviders(<RecoveryConfirmView {...makeProps({ onSubmit })} />);
    await user.click(screen.getByRole('button', { name: /Cambiar contraseña/i }));
    expect(onSubmit).toHaveBeenCalled();
  });

  it('marca loading=true en el botón', () => {
    renderWithProviders(<RecoveryConfirmView {...makeProps({ loading: true })} />);
    expect(screen.getByRole('button', { name: /Cambiar contraseña/i })).toHaveAttribute(
      'aria-busy',
      'true',
    );
  });
});
