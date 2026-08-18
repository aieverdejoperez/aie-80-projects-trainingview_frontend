// Tests del view puro two-fa-recovery — sin MSW, sin red. TV-172.

import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { renderWithProviders, screen } from '@/tests/shared/render';

import { TwoFaRecoveryView, type TwoFaRecoveryViewProps } from './two-fa-recovery-view';

function makeProps(overrides: Partial<TwoFaRecoveryViewProps> = {}): TwoFaRecoveryViewProps {
  return {
    backToTotpHref: '/auth/login/2fa?challenge=test-challenge',
    code: '',
    loading: false,
    onCodeChange: vi.fn(),
    onSubmit: vi.fn(),
    ...overrides,
  };
}

describe('TwoFaRecoveryView', () => {
  it('renderiza campo código + botón verificar + enlace volver', () => {
    renderWithProviders(<TwoFaRecoveryView {...makeProps()} />);
    expect(screen.getByLabelText(/Código de respaldo/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Verificar código/i })).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Volver al código del autenticador/i }),
    ).toBeInTheDocument();
  });

  it('preserva el challenge al volver al TOTP', () => {
    renderWithProviders(<TwoFaRecoveryView {...makeProps()} />);
    expect(
      screen.getByRole('link', { name: /Volver al código del autenticador/i }),
    ).toHaveAttribute('href', '/es/auth/login/2fa?challenge=test-challenge');
  });

  it('deshabilita botón cuando code.length < 8', () => {
    renderWithProviders(<TwoFaRecoveryView {...makeProps({ code: 'abc' })} />);
    expect(screen.getByRole('button', { name: /Verificar código/i })).toBeDisabled();
  });

  it('habilita botón con 8 o más caracteres', () => {
    renderWithProviders(<TwoFaRecoveryView {...makeProps({ code: 'ABCDEFGH' })} />);
    expect(screen.getByRole('button', { name: /Verificar código/i })).toBeEnabled();
  });

  it('llama onCodeChange al teclear', async () => {
    const user = userEvent.setup();
    const onCodeChange = vi.fn();
    renderWithProviders(<TwoFaRecoveryView {...makeProps({ onCodeChange })} />);
    await user.type(screen.getByLabelText(/Código de respaldo/i), 'X');
    expect(onCodeChange).toHaveBeenCalledWith('X');
  });

  it('llama onSubmit al pulsar verificar', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderWithProviders(<TwoFaRecoveryView {...makeProps({ code: 'ABCDEFGH', onSubmit })} />);
    await user.click(screen.getByRole('button', { name: /Verificar código/i }));
    expect(onSubmit).toHaveBeenCalled();
  });

  it('muestra error de campo', () => {
    renderWithProviders(<TwoFaRecoveryView {...makeProps({ codeError: 'Mínimo 8 caracteres' })} />);
    expect(screen.getByText('Mínimo 8 caracteres')).toBeInTheDocument();
  });

  it('muestra alert con server error', () => {
    renderWithProviders(
      <TwoFaRecoveryView
        {...makeProps({
          serverError: { title: 'Código no válido', body: 'Ya fue usado.' },
        })}
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Código no válido');
    expect(screen.getByRole('alert')).toHaveTextContent('Ya fue usado.');
  });

  it('marca aria-busy true cuando loading', () => {
    renderWithProviders(<TwoFaRecoveryView {...makeProps({ loading: true })} />);
    expect(screen.getByRole('button', { name: /Verificar código/i })).toHaveAttribute(
      'aria-busy',
      'true',
    );
  });
});
