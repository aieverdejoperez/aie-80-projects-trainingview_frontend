// Tests del view puro sso-callback — sin MSW, sin red, sin providers. TV-174.

import { describe, expect, it } from 'vitest';

import { renderWithProviders, screen } from '@/tests/shared/render';

import {
  type SsoCallbackTexts,
  SsoCallbackView,
  type SsoCallbackViewProps,
} from './sso-callback-view';

const baseTexts: SsoCallbackTexts = {
  verifyingTitle: 'Verificando con {provider}',
  verifyingSubtitle: 'Un momento, por favor.',
  noAccountTitle: 'No tienes cuenta',
  noAccountBody: 'Quieres crearla con {provider}?',
  noAccountEmailLabel: 'Email de {provider}',
  noAccountCreateCta: 'Crear cuenta con {provider}',
  noAccountBack: 'Volver al inicio',
  errorTitle: 'No hemos podido verificar',
  backToLogin: 'Volver al login',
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
  it('fase verifying muestra spinner + título interpolado', () => {
    renderWithProviders(<SsoCallbackView {...makeProps()} />);
    expect(screen.getByRole('heading', { name: /Verificando con Google/i })).toBeInTheDocument();
    expect(screen.getByText('Un momento, por favor.')).toBeInTheDocument();
  });

  it('fase logged_in_redirect reusa spinner', () => {
    renderWithProviders(
      <SsoCallbackView {...makeProps({ phase: { kind: 'logged_in_redirect' } })} />,
    );
    expect(screen.getByRole('heading', { name: /Verificando con Google/i })).toBeInTheDocument();
  });

  it('fase no_account muestra perfil + CTA crear + back', () => {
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

  it('fase error muestra reasonText + back to login', () => {
    renderWithProviders(
      <SsoCallbackView
        {...makeProps({
          phase: { kind: 'error', reasonText: 'El proveedor no respondió a tiempo.' },
          providerName: 'Apple',
        })}
      />,
    );
    expect(screen.getByRole('heading', { name: /No hemos podido verificar/i })).toBeInTheDocument();
    expect(screen.getByText('El proveedor no respondió a tiempo.')).toBeInTheDocument();
    const back = screen.getByRole('link', { name: /Volver al login/i });
    expect(back).toHaveAttribute('href', '/es/auth/login');
  });

  it('interpola {provider} en multiples campos no_account', () => {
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
