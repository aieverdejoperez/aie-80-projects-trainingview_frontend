// Tests del view register Paso 1 (wizard por fases) — sin MSW, sin red.
// El view usa useTypedForm via formApi prop — pasamos un form real mínimo
// instanciado con renderHook, así el test cubre el render de los fields.
// El copy ya NO está hardcodeado: lo sirve useDict(REGISTER_DICTIONARIES).step1;
// renderWithProviders monta LocaleProvider initial="es", así las asserciones
// comprueban el copy del locale por defecto ('es') que entrega el diccionario.

import { renderHook } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { useTypedForm } from '@/shared/forms';
import { renderWithProviders, screen } from '@/tests/shared/render';

import { RegisterFormSchema } from './register-schema';
import { RegisterView, type RegisterViewProps } from './register-view';

function useTestForm() {
  return useTypedForm({
    schema: RegisterFormSchema,
    eventId: 'auth.register.submit',
    defaultValues: {
      full_name: '',
      email: '',
      password: '',
    },
    onSubmit: async () => {},
  });
}

function makeProps(overrides: Partial<RegisterViewProps> = {}): RegisterViewProps {
  const { result } = renderHook(() => useTestForm());
  return {
    formApi: result.current,
    emailStatus: null,
    ssoLoading: null,
    submitting: false,
    errorKind: null,
    onEmailBlur: vi.fn(),
    onEmailChangeReset: vi.fn(),
    onEmailPendingContinue: vi.fn(),
    onSsoClick: vi.fn(),
    onSubmit: vi.fn(),
    ...overrides,
  };
}

describe('RegisterView (Paso 1 wizard)', () => {
  it('renderiza progreso 2 barras + form básico + 4 SSO + CTA Siguiente', () => {
    renderWithProviders(<RegisterView {...makeProps()} />);
    expect(screen.getByRole('heading', { name: /Crea tu cuenta/i })).toBeInTheDocument();
    expect(screen.getByText(/Paso 1 de 2/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Nombre completo/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Contraseña/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Regístrate con Google/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Siguiente$/i })).toBeInTheDocument();
  });

  it('NO muestra intent tabs (se eligen en el Paso 2)', () => {
    renderWithProviders(<RegisterView {...makeProps()} />);
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
  });

  it('toggle de contraseña cambia el type del input', async () => {
    const user = userEvent.setup();
    renderWithProviders(<RegisterView {...makeProps()} />);
    const input = screen.getByLabelText(/^Contraseña/i) as HTMLInputElement;
    expect(input.type).toBe('password');
    await user.click(screen.getByRole('button', { name: /Mostrar contraseña/i }));
    expect(input.type).toBe('text');
  });

  it('click en SSO Google llama onSsoClick', async () => {
    const user = userEvent.setup();
    const onSsoClick = vi.fn();
    renderWithProviders(<RegisterView {...makeProps({ onSsoClick })} />);
    await user.click(screen.getByRole('button', { name: /Regístrate con Google/i }));
    expect(onSsoClick).toHaveBeenCalledWith('google');
  });

  it('SSO disabled cuando ssoLoading activo', () => {
    renderWithProviders(<RegisterView {...makeProps({ ssoLoading: 'google' })} />);
    expect(screen.getByRole('button', { name: /Regístrate con Google/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Regístrate con Apple/i })).toBeDisabled();
  });

  it('alert email_exists con link a login', () => {
    renderWithProviders(<RegisterView {...makeProps({ errorKind: 'email_exists' })} />);
    expect(screen.getByRole('alert')).toHaveTextContent(/Ya existe una cuenta/i);
  });

  it('alert generic con mensaje custom', () => {
    renderWithProviders(
      <RegisterView {...makeProps({ errorKind: 'generic', errorMessage: 'Fallo de red' })} />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Fallo de red');
  });

  it('botón submit con aria-busy cuando submitting', () => {
    renderWithProviders(<RegisterView {...makeProps({ submitting: true })} />);
    expect(screen.getByRole('button', { name: /Siguiente/i })).toHaveAttribute('aria-busy', 'true');
  });

  it('hint email pendiente con botón completar validación', () => {
    const onEmailPendingContinue = vi.fn();
    renderWithProviders(
      <RegisterView
        {...makeProps({
          emailStatus: { status: 'pending_verification', checking: false },
          onEmailPendingContinue,
        })}
      />,
    );
    expect(screen.getByText(/falta validar el email/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Completar validación/i })).toBeInTheDocument();
  });
});
