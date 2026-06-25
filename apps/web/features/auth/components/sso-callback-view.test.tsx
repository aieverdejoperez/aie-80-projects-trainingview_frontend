// Tests of the pure SsoCallbackView - no MSW, no network, no providers.

import { describe, expect, it, vi } from 'vitest';

import { fireEvent, renderWithProviders, screen } from '@/tests/shared/render';

import { SsoCallbackView } from './sso-callback-view';
import type { SsoCallbackTexts, SsoCallbackViewProps } from './sso-callback-view-props';

const baseTexts: SsoCallbackTexts = {
  verifyingTitle: 'Validando tu acceso...',
  verifyingSubtitle: 'Volviste de {provider}. Estamos comprobando tu identidad.',
  verifyingStatus: 'Comprobando con {provider}...',
  noAccountTitle: 'No tienes cuenta',
  noAccountBody: 'Quieres crearla con {provider}?',
  noAccountEmailLabel: 'Email de {provider}',
  noAccountCreateCta: 'Crear cuenta con {provider}',
  noAccountBack: 'Volver al inicio',
  errorTitle: 'No hemos podido verificar',
  backToLogin: 'Volver al login',
  footerSecurity: 'OAuth 2.0 · cifrado TLS',
  footerLinks: 'Privacidad · Términos · Soporte',
};

function makeProps(overrides: Partial<SsoCallbackViewProps> = {}): SsoCallbackViewProps {
  return {
    phase: { kind: 'verifying' },
    providerName: 'Google',
    texts: baseTexts,
    ...overrides,
  };
}

describe('SsoCallbackView', () => {
  it('verifying shows title, interpolated status and progress', () => {
    renderWithProviders(<SsoCallbackView {...makeProps()} />);
    expect(screen.getByRole('heading', { name: /Validando tu acceso/i })).toBeInTheDocument();
    expect(
      screen.getByText('Volviste de Google. Estamos comprobando tu identidad.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Comprobando con Google...')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });

  it('logged_in_redirect reuses the verifying split-hero', () => {
    renderWithProviders(
      <SsoCallbackView {...makeProps({ phase: { kind: 'logged_in_redirect' } })} />,
    );
    expect(screen.getByRole('heading', { name: /Validando tu acceso/i })).toBeInTheDocument();
  });

  it('no_account shows profile, create CTA and back link', () => {
    renderWithProviders(
      <SsoCallbackView
        {...makeProps({
          phase: {
            kind: 'no_account',
            profile: { provider: 'google', email: 'foo@bar.com' },
            registerHref: '/auth/sign-up/sso?provider=google',
          },
        })}
      />,
    );
    expect(screen.getByRole('heading', { name: /No tienes cuenta/i })).toBeInTheDocument();
    expect(screen.getByText('foo@bar.com')).toBeInTheDocument();
    const cta = screen.getByRole('link', { name: /Crear cuenta con Google/i });
    expect(cta).toHaveAttribute('href', '/es/auth/sign-up/sso?provider=google');
    expect(screen.getByRole('link', { name: /Volver al inicio/i })).toBeInTheDocument();
  });

  it('error cancelled shows retry and back link', () => {
    const onRetry = vi.fn();
    renderWithProviders(
      <SsoCallbackView
        {...makeProps({
          phase: {
            kind: 'error',
            variant: 'cancelled',
            reasonText: 'Cerraste la ventana de Apple antes de terminar.',
            onRetry,
          },
          providerName: 'Apple',
        })}
      />,
    );
    expect(screen.getByRole('heading', { name: /Cancelaste el acceso/i })).toBeInTheDocument();
    expect(screen.getByText('Cerraste la ventana de Apple antes de terminar.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Reintentar con Apple/i }));
    expect(onRetry).toHaveBeenCalledOnce();
    expect(screen.getByRole('link', { name: /Volver al login/i })).toHaveAttribute(
      'href',
      '/es/auth/login',
    );
  });

  it('error denied uses permission copy', () => {
    renderWithProviders(
      <SsoCallbackView
        {...makeProps({
          phase: {
            kind: 'error',
            variant: 'denied',
            reasonText: 'Permisos rechazados.',
          },
          providerName: 'Google',
        })}
      />,
    );
    expect(screen.getByRole('heading', { name: /No diste los permisos/i })).toBeInTheDocument();
  });

  it('interpolates provider in no_account copy', () => {
    renderWithProviders(
      <SsoCallbackView
        {...makeProps({
          providerName: 'Microsoft',
          phase: {
            kind: 'no_account',
            profile: { provider: 'microsoft', email: 'a@b.com' },
            registerHref: '/auth/sign-up/sso',
          },
        })}
      />,
    );
    expect(screen.getByText(/Quieres crearla con Microsoft\?/)).toBeInTheDocument();
    expect(screen.getByText(/Email de Microsoft/)).toBeInTheDocument();
  });
});
