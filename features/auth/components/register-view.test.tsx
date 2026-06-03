// Tests del view register-step1 — sin MSW, sin red, sin i18n providers. TV-176.
// El view usa useTypedForm via formApi prop — pasamos un form real mínimo
// instanciado con renderHook, así el test cubre el render de los fields.

import { renderHook } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { useTypedForm } from '@/shared/forms';
import { renderWithProviders, screen } from '@/tests/shared/render';

import { RegisterFormSchema } from './register-schema';
import { type RegisterTexts, RegisterView, type RegisterViewProps } from './register-view';

const baseTexts: RegisterTexts = {
  title: 'Crea tu cuenta',
  intentAthlete: 'Atleta',
  intentPro: 'Pro',
  intentBusiness: 'Negocio',
  ssoGoogle: 'Continuar con Google',
  ssoApple: 'Continuar con Apple',
  ssoMicrosoft: 'Continuar con Microsoft',
  ssoFacebook: 'Continuar con Facebook',
  divider: 'o con tu email',
  emailExists: 'Email ya registrado',
  errorGenericTitle: 'Error',
  errorGenericBody: 'Inténtalo más tarde',
  usernameLabel: 'Username',
  usernamePlaceholder: 'Tu username',
  usernameInvalid: 'Username inválido',
  emailLabel: 'Email',
  emailPlaceholder: 'tu@email.com',
  emailInvalid: 'Email no válido',
  emailAvailable: 'Disponible',
  emailPendingBody: 'Pendiente verificar',
  emailPendingCta: 'Continuar',
  emailRegisteredBody: 'Ya registrado',
  emailRegisteredCta: 'Login',
  emailChecking: 'Comprobando…',
  passwordLabel: 'Contraseña',
  passwordPlaceholder: 'Mínimo 8 caracteres',
  passwordMin: 'Mínimo 8 caracteres',
  passwordConfirmLabel: 'Repite contraseña',
  passwordConfirmPlaceholder: 'Repite tu contraseña',
  passwordConfirmMismatch: 'No coinciden',
  showPassword: 'Mostrar',
  hidePassword: 'Ocultar',
  strengthLabels: { weak: 'Débil', fair: 'Aceptable', good: 'Buena', strong: 'Fuerte' },
  promoTexts: {
    toggleCoupon: 'Tengo cupón',
    toggleLicense: 'Tengo licencia',
    labelCoupon: 'Cupón',
    labelLicense: 'Licencia',
    placeholderCoupon: 'TVPRO',
    placeholderLicense: 'CLUB',
    validate: 'Aplicar',
    validating: 'Validando…',
    remove: 'Quitar',
    invalid: 'No válido',
    expired: 'Caducado',
    used: 'Ya usado',
  },
  acceptTermsA: 'Acepto los',
  acceptTermsLink: 'términos',
  acceptPrivacyA: 'Acepto la',
  acceptPrivacyLink: 'política de privacidad',
  acceptMarketing: 'Recibir comunicaciones comerciales',
  acceptRequiredAlert: 'Debes aceptar los términos y la privacidad',
  submit: 'Crear cuenta',
  submitLoading: 'Creando…',
  haveAccountQ: '¿Ya tienes cuenta?',
  loginLink: 'Inicia sesión',
};

function useTestForm() {
  return useTypedForm({
    schema: RegisterFormSchema,
    eventId: 'auth.register.submit',
    defaultValues: {
      username: '',
      email: '',
      password: '',
      password_confirm: '',
      accepted_terms: false,
      accepted_privacy: false,
      marketing_opt_in: false,
    },
    onSubmit: async () => {},
  });
}

function makeProps(overrides: Partial<RegisterViewProps> = {}): RegisterViewProps {
  const { result } = renderHook(() => useTestForm());
  return {
    formApi: result.current,
    intent: 'athlete',
    emailStatus: null,
    ssoLoading: null,
    submitting: false,
    errorKind: null,
    texts: baseTexts,
    onIntentChange: vi.fn(),
    onEmailBlur: vi.fn(),
    onEmailChangeReset: vi.fn(),
    onEmailPendingContinue: vi.fn(),
    onSsoClick: vi.fn(),
    onPromoApply: vi.fn(),
    onSubmit: vi.fn(),
    ...overrides,
  };
}

describe('RegisterView', () => {
  it('renderiza intent tabs + 3 SSO + form completo + CTA crear cuenta', () => {
    renderWithProviders(<RegisterView {...makeProps()} />);
    expect(screen.getByRole('heading', { name: /Crea tu cuenta/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Atleta/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Pro/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Negocio/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Continuar con Google/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/^Username/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Email/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Crear cuenta/i })).toBeInTheDocument();
  });

  it('intent activo marcado aria-selected', () => {
    renderWithProviders(<RegisterView {...makeProps({ intent: 'pro' })} />);
    expect(screen.getByRole('tab', { name: /Pro/i })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: /Atleta/i })).toHaveAttribute('aria-selected', 'false');
  });

  it('click en tab Negocio llama onIntentChange', async () => {
    const user = userEvent.setup();
    const onIntentChange = vi.fn();
    renderWithProviders(<RegisterView {...makeProps({ onIntentChange })} />);
    await user.click(screen.getByRole('tab', { name: /Negocio/i }));
    expect(onIntentChange).toHaveBeenCalledWith('business');
  });

  it('click en SSO Google llama onSsoClick', async () => {
    const user = userEvent.setup();
    const onSsoClick = vi.fn();
    renderWithProviders(<RegisterView {...makeProps({ onSsoClick })} />);
    await user.click(screen.getByRole('button', { name: /Continuar con Google/i }));
    expect(onSsoClick).toHaveBeenCalledWith('google');
  });

  it('SSO disabled cuando ssoLoading activo', () => {
    renderWithProviders(<RegisterView {...makeProps({ ssoLoading: 'google' })} />);
    expect(screen.getByRole('button', { name: /Continuar con Google/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Continuar con Apple/i })).toBeDisabled();
  });

  it('alert email_exists con link a login', () => {
    renderWithProviders(<RegisterView {...makeProps({ errorKind: 'email_exists' })} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Email ya registrado');
  });

  it('alert generic con mensaje custom', () => {
    renderWithProviders(
      <RegisterView {...makeProps({ errorKind: 'generic', errorMessage: 'Fallo de red' })} />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Fallo de red');
  });

  it('botón submit muestra loading text + aria-busy cuando submitting', () => {
    renderWithProviders(<RegisterView {...makeProps({ submitting: true })} />);
    expect(screen.getByRole('button', { name: /Creando…/i })).toHaveAttribute('aria-busy', 'true');
  });

  it('hint email pendiente verifica con botón continuar', async () => {
    const onEmailPendingContinue = vi.fn();
    renderWithProviders(
      <RegisterView
        {...makeProps({
          emailStatus: { status: 'pending_verification', checking: false },
          onEmailPendingContinue,
        })}
      />,
    );
    expect(screen.getByText(/Pendiente verificar/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Continuar$/i })).toBeInTheDocument();
  });
});
