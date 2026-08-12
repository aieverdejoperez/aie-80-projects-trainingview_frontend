// SocialButton — cobertura de variantes provider, click handler y estado disabled.

import { describe, expect, it, vi } from 'vitest';

import { fireEvent, renderWithProviders, screen } from '@/tests/shared/render';

import { SocialButton } from './social-button';

describe('SocialButton', () => {
  it('renderiza el contenido textual recibido como children', () => {
    renderWithProviders(<SocialButton provider="google">Continuar con Google</SocialButton>);
    expect(screen.getByRole('button', { name: /continuar con google/i })).toBeInTheDocument();
  });

  it('expone data-provider="google" y muestra el icono de Google', () => {
    renderWithProviders(<SocialButton provider="google">Google</SocialButton>);
    const button = screen.getByRole('button', { name: /google/i });
    expect(button).toHaveAttribute('data-provider', 'google');
    // El icono incluye un <title> "Google" como label accesible del SVG.
    expect(button.querySelector('title')?.textContent).toBe('Google');
  });

  it('expone data-provider="apple" y muestra el icono de Apple', () => {
    renderWithProviders(<SocialButton provider="apple">Continuar con Apple</SocialButton>);
    const button = screen.getByRole('button', { name: /continuar con apple/i });
    expect(button).toHaveAttribute('data-provider', 'apple');
    expect(button.querySelector('title')?.textContent).toBe('Apple');
  });

  it('expone data-provider="microsoft" y muestra el icono de Microsoft', () => {
    renderWithProviders(<SocialButton provider="microsoft">Continuar con Microsoft</SocialButton>);
    const button = screen.getByRole('button', {
      name: /continuar con microsoft/i,
    });
    expect(button).toHaveAttribute('data-provider', 'microsoft');
    expect(button.querySelector('title')?.textContent).toBe('Microsoft');
  });

  it('aplica type="button" por defecto para no enviar formularios', () => {
    renderWithProviders(<SocialButton provider="google">Google</SocialButton>);
    expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
  });

  it('invoca onClick al hacer click', () => {
    const onClick = vi.fn();
    renderWithProviders(
      <SocialButton provider="google" onClick={onClick}>
        Google
      </SocialButton>,
    );
    fireEvent.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('respeta disabled y no dispara onClick', () => {
    const onClick = vi.fn();
    renderWithProviders(
      <SocialButton provider="apple" disabled onClick={onClick}>
        Apple
      </SocialButton>,
    );
    const button = screen.getByRole('button', { name: /apple/i });
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('permite extender className sin perder estilos base', () => {
    renderWithProviders(
      <SocialButton provider="google" className="custom-extra">
        Google
      </SocialButton>,
    );
    expect(screen.getByRole('button')).toHaveClass('custom-extra');
  });

  it('soporta aria-label personalizado para accesibilidad', () => {
    renderWithProviders(
      <SocialButton provider="microsoft" aria-label="Iniciar sesión con Microsoft">
        Microsoft
      </SocialButton>,
    );
    expect(
      screen.getByRole('button', { name: 'Iniciar sesión con Microsoft' }),
    ).toBeInTheDocument();
  });
});
