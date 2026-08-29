// Tests del view puro two-fa — sin MSW, sin red. TV-170.

import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { renderWithProviders, screen } from '@/tests/shared/render';

import { TwoFaView, type TwoFaViewProps } from './two-fa-view';

function makeProps(overrides: Partial<TwoFaViewProps> = {}): TwoFaViewProps {
  return {
    code: '',
    attemptsLeft: null,
    loading: false,
    recoveryHref: '/auth/login/2fa/recovery?challenge=test-challenge',
    secondsLeft: 30,
    onCodeChange: vi.fn(),
    onSubmit: vi.fn(),
    onPaste: vi.fn(),
    ...overrides,
  };
}

describe('TwoFaView', () => {
  it('renderiza 6 inputs OTP + botón verificar + enlaces', () => {
    renderWithProviders(<TwoFaView {...makeProps()} />);
    expect(screen.getAllByRole('textbox')).toHaveLength(6);
    expect(screen.getByRole('button', { name: /Verificar y entrar/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Código de respaldo/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Pegar código/i })).toBeInTheDocument();
  });

  it('preserva el challenge en el enlace a recovery', () => {
    renderWithProviders(<TwoFaView {...makeProps()} />);
    expect(screen.getByRole('link', { name: /Código de respaldo/i })).toHaveAttribute(
      'href',
      '/es/auth/login/2fa/recovery?challenge=test-challenge',
    );
  });

  it('deshabilita verificar cuando code.length !== 6', () => {
    renderWithProviders(<TwoFaView {...makeProps({ code: '123' })} />);
    expect(screen.getByRole('button', { name: /Verificar y entrar/i })).toBeDisabled();
  });

  it('habilita verificar con código completo de 6 dígitos', () => {
    renderWithProviders(<TwoFaView {...makeProps({ code: '123456' })} />);
    expect(screen.getByRole('button', { name: /Verificar y entrar/i })).toBeEnabled();
  });

  it('muestra alert con título + body en error', () => {
    renderWithProviders(
      <TwoFaView
        {...makeProps({
          errorTitle: 'Verificación fallida',
          errorBody: 'Código incorrecto. Revisa tu app.',
        })}
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Verificación fallida');
    expect(screen.getByRole('alert')).toHaveTextContent('Código incorrecto.');
  });

  it('muestra intentos restantes cuando hay error + attemptsLeft > 0', () => {
    renderWithProviders(
      <TwoFaView
        {...makeProps({
          errorTitle: 'Verificación fallida',
          errorBody: 'Mal código',
          attemptsLeft: 3,
        })}
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent(/Te quedan 3 intentos/);
  });

  it('NO muestra contador intentos cuando attemptsLeft === 0', () => {
    renderWithProviders(
      <TwoFaView
        {...makeProps({
          errorTitle: 'Verificación fallida',
          errorBody: 'Mal código',
          attemptsLeft: 0,
        })}
      />,
    );
    expect(screen.queryByText(/Te quedan 0 intentos/)).not.toBeInTheDocument();
  });

  it('marca aria-busy true cuando loading', () => {
    renderWithProviders(<TwoFaView {...makeProps({ code: '123456', loading: true })} />);
    expect(screen.getByRole('button', { name: /Verificar y entrar/i })).toHaveAttribute(
      'aria-busy',
      'true',
    );
  });

  it('llama onSubmit al pulsar verificar con código completo', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderWithProviders(<TwoFaView {...makeProps({ code: '123456', onSubmit })} />);
    await user.click(screen.getByRole('button', { name: /Verificar y entrar/i }));
    expect(onSubmit).toHaveBeenCalled();
  });
});
