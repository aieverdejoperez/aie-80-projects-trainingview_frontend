// Tests del view puro recovery-request. TV-548.

import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { renderWithProviders, screen } from '@/tests/shared/render';

import { RecoveryRequestView, type RecoveryRequestViewProps } from './recovery-request-view';

function makeProps(overrides: Partial<RecoveryRequestViewProps> = {}): RecoveryRequestViewProps {
  return {
    email: '',
    loading: false,
    sent: false,
    onEmailChange: vi.fn(),
    onSubmit: vi.fn(),
    ...overrides,
  };
}

describe('RecoveryRequestView', () => {
  it('renderiza campo email + botón', () => {
    renderWithProviders(<RecoveryRequestView {...makeProps()} />);
    expect(screen.getByLabelText(/^Email/i)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Enviar enlace de recuperación/i }),
    ).toBeInTheDocument();
  });

  it('llama onEmailChange al teclear', async () => {
    const user = userEvent.setup();
    const onEmailChange = vi.fn();
    renderWithProviders(<RecoveryRequestView {...makeProps({ onEmailChange })} />);
    await user.type(screen.getByLabelText(/^Email/i), 'a');
    expect(onEmailChange).toHaveBeenCalledWith('a');
  });

  it('llama onSubmit al enviar', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderWithProviders(<RecoveryRequestView {...makeProps({ email: 'a@b.com', onSubmit })} />);
    await user.click(screen.getByRole('button', { name: /Enviar enlace de recuperación/i }));
    expect(onSubmit).toHaveBeenCalled();
  });

  it('muestra error de campo email', () => {
    renderWithProviders(<RecoveryRequestView {...makeProps({ emailError: 'Email inválido' })} />);
    expect(screen.getByText('Email inválido')).toBeInTheDocument();
  });

  it('muestra alert con server error', () => {
    renderWithProviders(<RecoveryRequestView {...makeProps({ serverError: 'Falló el envío' })} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Falló el envío');
  });

  it('marca loading=true en el botón', () => {
    renderWithProviders(<RecoveryRequestView {...makeProps({ loading: true })} />);
    expect(screen.getByRole('button', { name: /Enviar enlace de recuperación/i })).toHaveAttribute(
      'aria-busy',
      'true',
    );
  });

  it('en estado enviado muestra la confirmación anti-enum y oculta el formulario', () => {
    renderWithProviders(<RecoveryRequestView {...makeProps({ sent: true })} />);
    expect(screen.getByText(/Revisa tu correo/i)).toBeInTheDocument();
    expect(screen.getByText(/Si existe una cuenta con ese correo/i)).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Enviar enlace de recuperación/i }),
    ).not.toBeInTheDocument();
  });
});
