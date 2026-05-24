// Tests del view puro — sin MSW, sin red, sin providers de TanStack.
// Demuestran que el split view/container del piloto TV-531 hace al view
// 100 % deterministically testeable solo con props mock.

import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { renderWithProviders, screen } from '@/tests/shared/render';

import { LoginView, type LoginViewProps } from './login-view';

function makeProps(overrides: Partial<LoginViewProps> = {}): LoginViewProps {
  return {
    email: '',
    password: '',
    remember: false,
    loading: false,
    onEmailChange: vi.fn(),
    onPasswordChange: vi.fn(),
    onRememberChange: vi.fn(),
    onSubmit: vi.fn(),
    onSsoClick: vi.fn(),
    ...overrides,
  };
}

describe('LoginView', () => {
  it('renderiza los campos email + contraseña + checkbox Recordarme', () => {
    renderWithProviders(<LoginView {...makeProps()} />);
    expect(screen.getByLabelText(/^Email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Contraseña/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Recordarme durante 90 días/i)).toBeInTheDocument();
  });

  it('llama a onEmailChange cuando el usuario teclea en email', async () => {
    const user = userEvent.setup();
    const onEmailChange = vi.fn();
    renderWithProviders(<LoginView {...makeProps({ onEmailChange })} />);
    await user.type(screen.getByLabelText(/^Email/i), 'a');
    expect(onEmailChange).toHaveBeenCalledWith('a');
  });

  it('marca el checkbox y propaga onRememberChange(true)', async () => {
    const user = userEvent.setup();
    const onRememberChange = vi.fn();
    renderWithProviders(<LoginView {...makeProps({ onRememberChange })} />);
    await user.click(screen.getByLabelText(/Recordarme durante 90 días/i));
    expect(onRememberChange).toHaveBeenCalledWith(true);
  });

  it('muestra el mensaje de error de servidor cuando se proporciona', () => {
    renderWithProviders(
      <LoginView {...makeProps({ serverError: 'Email o contraseña incorrectos.' })} />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Email o contraseña incorrectos.');
  });

  it('marca el botón Acceder como loading cuando loading=true', () => {
    renderWithProviders(<LoginView {...makeProps({ loading: true })} />);
    expect(screen.getByRole('button', { name: /Acceder/i })).toHaveAttribute('aria-busy', 'true');
  });

  it('llama a onSsoClick(provider) cuando se pulsa un botón SSO', async () => {
    const user = userEvent.setup();
    const onSsoClick = vi.fn();
    renderWithProviders(<LoginView {...makeProps({ onSsoClick })} />);
    await user.click(screen.getByRole('button', { name: /google/i }));
    expect(onSsoClick).toHaveBeenCalledWith('google');
  });

  it('refleja errores de campo en email + contraseña', () => {
    renderWithProviders(
      <LoginView
        {...makeProps({
          emailError: 'Email no válido',
          passwordError: 'Contraseña requerida',
        })}
      />,
    );
    expect(screen.getByText('Email no válido')).toBeInTheDocument();
    expect(screen.getByText('Contraseña requerida')).toBeInTheDocument();
  });

  it('pre-rellena los inputs cuando se reciben valores no vacíos', () => {
    renderWithProviders(
      <LoginView {...makeProps({ email: 'foo@bar.com', password: 'secret', remember: true })} />,
    );
    expect(screen.getByLabelText(/^Email/i)).toHaveValue('foo@bar.com');
    expect(screen.getByLabelText(/^Contraseña/i)).toHaveValue('secret');
    expect(screen.getByLabelText(/Recordarme durante 90 días/i)).toBeChecked();
  });
});
