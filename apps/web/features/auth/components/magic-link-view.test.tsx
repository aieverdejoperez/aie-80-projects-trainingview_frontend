// Tests del view puro magic-link — sin MSW, sin red, sin TanStack providers.
// TV-547 — Fase 2A migración UI auth.

import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { renderWithProviders, screen } from '@/tests/shared/render';

import { MagicLinkView, type MagicLinkViewProps } from './magic-link-view';

function makeProps(overrides: Partial<MagicLinkViewProps> = {}): MagicLinkViewProps {
  return {
    email: '',
    loading: false,
    sent: false,
    cooldownSeconds: 0,
    sentToEmail: '',
    onEmailChange: vi.fn(),
    onSubmit: vi.fn(),
    onResend: vi.fn(),
    ...overrides,
  };
}

describe('MagicLinkView', () => {
  it('renderiza el campo email en estado form', () => {
    renderWithProviders(<MagicLinkView {...makeProps()} />);
    expect(screen.getByLabelText(/^Email/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Enviar enlace/i })).toBeInTheDocument();
  });

  it('llama onEmailChange al teclear', async () => {
    const user = userEvent.setup();
    const onEmailChange = vi.fn();
    renderWithProviders(<MagicLinkView {...makeProps({ onEmailChange })} />);
    await user.type(screen.getByLabelText(/^Email/i), 'a');
    expect(onEmailChange).toHaveBeenCalledWith('a');
  });

  it('llama onSubmit al enviar el form', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderWithProviders(<MagicLinkView {...makeProps({ email: 'a@b.com', onSubmit })} />);
    await user.click(screen.getByRole('button', { name: /Enviar enlace/i }));
    expect(onSubmit).toHaveBeenCalled();
  });

  it('marca loading=true en el botón submit', () => {
    renderWithProviders(<MagicLinkView {...makeProps({ loading: true })} />);
    expect(screen.getByRole('button', { name: /Enviar enlace/i })).toHaveAttribute(
      'aria-busy',
      'true',
    );
  });

  it('muestra error de campo email', () => {
    renderWithProviders(<MagicLinkView {...makeProps({ emailError: 'Email no válido' })} />);
    expect(screen.getByText('Email no válido')).toBeInTheDocument();
  });

  it('muestra error de servidor en alert', () => {
    renderWithProviders(<MagicLinkView {...makeProps({ serverError: 'Falló el envío' })} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Falló el envío');
  });

  it('en estado sent muestra confirmación + botón reenviar', () => {
    renderWithProviders(
      <MagicLinkView {...makeProps({ sent: true, sentToEmail: 'foo@bar.com' })} />,
    );
    expect(screen.getByText(/Revisa tu correo/i)).toBeInTheDocument();
    expect(screen.getByText(/foo@bar\.com/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Reenviar enlace/i })).toBeEnabled();
  });

  it('deshabilita reenviar mientras hay cooldown + muestra countdown', () => {
    renderWithProviders(
      <MagicLinkView
        {...makeProps({
          sent: true,
          sentToEmail: 'foo@bar.com',
          cooldownSeconds: 42,
        })}
      />,
    );
    const button = screen.getByRole('button', { name: /Reenviar en 42s/i });
    expect(button).toBeDisabled();
  });

  it('llama onResend al pulsar reenviar', async () => {
    const user = userEvent.setup();
    const onResend = vi.fn();
    renderWithProviders(
      <MagicLinkView {...makeProps({ sent: true, sentToEmail: 'foo@bar.com', onResend })} />,
    );
    await user.click(screen.getByRole('button', { name: /Reenviar enlace/i }));
    expect(onResend).toHaveBeenCalled();
  });
});
