// Tests del view puro register-verify — sin MSW, sin red, sin i18n providers. TV-178.

import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { renderWithProviders, screen } from '@/tests/shared/render';

import {
  type RegisterVerifyTexts,
  RegisterVerifyView,
  type RegisterVerifyViewProps,
} from './register-verify-view';

const baseTexts: RegisterVerifyTexts = {
  title: 'Verifica tu email',
  subtitleA: 'Te hemos enviado un código a ',
  subtitleB: '.',
  submit: 'Verificar email',
  submitLoading: 'Verificando…',
  resend: 'Reenviar código',
  resendCooldown: (s) => `Reenviar en ${s}s`,
  changeEmail: 'Cambiar email',
  errorInvalid: 'Código incorrecto',
  errorExpired: 'Código caducado',
};

function makeProps(overrides: Partial<RegisterVerifyViewProps> = {}): RegisterVerifyViewProps {
  return {
    email: 'user@example.com',
    code: '',
    cooldownSeconds: 0,
    submitting: false,
    resending: false,
    texts: baseTexts,
    onCodeChange: vi.fn(),
    onSubmit: vi.fn(),
    onResend: vi.fn(),
    onChangeEmail: vi.fn(),
    ...overrides,
  };
}

describe('RegisterVerifyView', () => {
  it('renderiza título + email + 6 inputs OTP + CTA verificar', () => {
    renderWithProviders(<RegisterVerifyView {...makeProps()} />);
    expect(screen.getByRole('heading', { name: /Verifica tu email/i })).toBeInTheDocument();
    expect(screen.getByText(/user@example\.com/)).toBeInTheDocument();
    expect(screen.getAllByRole('textbox')).toHaveLength(6);
    expect(screen.getByRole('button', { name: /Verificar email/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Reenviar código/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Cambiar email/i })).toBeInTheDocument();
  });

  it('deshabilita verificar con code.length !== 6', () => {
    renderWithProviders(<RegisterVerifyView {...makeProps({ code: '123' })} />);
    expect(screen.getByRole('button', { name: /Verificar email/i })).toBeDisabled();
  });

  it('habilita verificar con código 6 dígitos', () => {
    renderWithProviders(<RegisterVerifyView {...makeProps({ code: '123456' })} />);
    expect(screen.getByRole('button', { name: /Verificar email/i })).toBeEnabled();
  });

  it('aria-busy true cuando submitting', () => {
    renderWithProviders(
      <RegisterVerifyView {...makeProps({ code: '123456', submitting: true })} />,
    );
    expect(screen.getByRole('button', { name: /Verificando…/i })).toHaveAttribute(
      'aria-busy',
      'true',
    );
  });

  it('muestra error de código', () => {
    renderWithProviders(
      <RegisterVerifyView {...makeProps({ errorMessage: 'Código incorrecto' })} />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Código incorrecto');
  });

  it('muestra mensaje éxito reenvío', () => {
    renderWithProviders(
      <RegisterVerifyView {...makeProps({ successMessage: 'Nuevo código enviado' })} />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Nuevo código enviado');
  });

  it('muestra hint de código mock cuando hintCode presente', () => {
    renderWithProviders(<RegisterVerifyView {...makeProps({ hintCode: '123456' })} />);
    expect(screen.getByText(/Código de prueba/i)).toBeInTheDocument();
    expect(screen.getByText('123456')).toBeInTheDocument();
  });

  it('botón resend desactivado y countdown visible con cooldown > 0', () => {
    renderWithProviders(<RegisterVerifyView {...makeProps({ cooldownSeconds: 42 })} />);
    const button = screen.getByRole('button', { name: /Reenviar en 42s/i });
    expect(button).toBeDisabled();
  });

  it('llama onResend al pulsar reenviar', async () => {
    const user = userEvent.setup();
    const onResend = vi.fn();
    renderWithProviders(<RegisterVerifyView {...makeProps({ onResend })} />);
    await user.click(screen.getByRole('button', { name: /Reenviar código/i }));
    expect(onResend).toHaveBeenCalled();
  });

  it('llama onSubmit al pulsar verificar', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderWithProviders(<RegisterVerifyView {...makeProps({ code: '123456', onSubmit })} />);
    await user.click(screen.getByRole('button', { name: /Verificar email/i }));
    expect(onSubmit).toHaveBeenCalled();
  });
});
