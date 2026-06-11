// Tests del view puro sso-callback — sin MSW, sin red, sin providers. TV-174.

import { describe, expect, it, vi } from 'vitest';

import { fireEvent, renderWithProviders, screen } from '@/tests/shared/render';

import {
  type SsoCallbackTexts,
  SsoCallbackView,
  type SsoCallbackViewProps,
} from './sso-callback-view';

const baseTexts: SsoCallbackTexts = {
  verifyingTitle: 'Validando tu acceso…',
  verifyingSubtitle: 'Volviste de {provider}. Estamos comprobando tu identidad.',
  verifyingStatus: 'Comprobando con {provider}…',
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
  it('fase verifying muestra titular fijo + estado/subtítulo interpolados + progreso', () => {
    renderWithProviders(<SsoCallbackView {...makeProps()} />);
    expect(screen.getByRole('heading', { name: /Validando tu acceso/i })).toBeInTheDocument();
    expect(
      screen.getByText('Volviste de Google. Estamos comprobando tu identidad.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Comprobando con Google…')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });

  it('fase logged_in_redirect reusa el split-hero de validación', () => {
    renderWithProviders(
      <SsoCallbackView {...makeProps({ phase: { kind: 'logged_in_redirect' } })} />,
    );
    expect(screen.getByRole('heading', { name: /Validando tu acceso/i })).toBeInTheDocument();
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

  it('fase error cancelled muestra titular rojo + reasonText + reintentar + back', () => {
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

  it('fase error denied usa el titular de permisos', () => {
    renderWithProviders(
      <SsoCallbackView
        {...makeProps({
          phase: { kind: 'error', variant: 'denied', reasonText: 'Permisos rechazados.' },
          providerName: 'Google',
        })}
      />,
    );
    expect(screen.getByRole('heading', { name: /No diste los permisos/i })).toBeInTheDocument();
  });

  it('fase email_conflict ofrece vincular + entrar con email', () => {
    const onLink = vi.fn();
    renderWithProviders(
      <SsoCallbackView
        {...makeProps({
          providerName: 'Google',
          phase: {
            kind: 'email_conflict',
            profile: { provider: 'google', email: 'alex@gmail.com' },
            linking: false,
            onLink,
          },
        })}
      />,
    );
    expect(screen.getByRole('heading', { name: /Ese email ya tiene cuenta/i })).toBeInTheDocument();
    expect(screen.getByText(/alex@gmail.com/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Vincular con mi cuenta/i }));
    expect(onLink).toHaveBeenCalledOnce();
    expect(
      screen.getByRole('link', { name: /Mejor entro con email y contraseña/i }),
    ).toHaveAttribute('href', '/es/auth/login');
  });

  it('fase linked_success muestra éxito + entrar al panel', () => {
    renderWithProviders(
      <SsoCallbackView
        {...makeProps({ phase: { kind: 'linked_success' }, providerName: 'Google' })}
      />,
    );
    expect(screen.getByRole('heading', { name: /Conexión correcta/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Entrar a mi panel/i })).toHaveAttribute(
      'href',
      '/es/home',
    );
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
