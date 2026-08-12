// Label — covers htmlFor binding, required mark, and standard label semantics.

import { describe, expect, it } from 'vitest';

import { renderWithProviders, screen } from '@/tests/shared/render';

import { Label } from './label';

describe('Label', () => {
  it('renderiza el contenido como elemento <label>', () => {
    const { container } = renderWithProviders(<Label>Correo electrónico</Label>);
    const label = container.querySelector('label');
    expect(label).not.toBeNull();
    expect(label).toHaveTextContent('Correo electrónico');
  });

  it('asocia el input vía htmlFor para que el click enfoque el control', () => {
    renderWithProviders(
      <div>
        <Label htmlFor="email-field">Email</Label>
        <input id="email-field" type="email" />
      </div>,
    );

    const input = screen.getByLabelText('Email');
    expect(input).toHaveAttribute('id', 'email-field');
    expect(input.tagName).toBe('INPUT');
  });

  it('no muestra el asterisco cuando required no está activo', () => {
    const { container } = renderWithProviders(<Label>Nombre</Label>);
    const label = container.querySelector('label');
    expect(label).not.toBeNull();
    expect(label?.textContent).toBe('Nombre');
    expect(container.querySelector('span[aria-hidden="true"]')).toBeNull();
  });

  it('muestra el asterisco aria-hidden cuando required=true', () => {
    const { container } = renderWithProviders(<Label required>Contraseña</Label>);
    const mark = container.querySelector('span[aria-hidden="true"]');
    expect(mark).not.toBeNull();
    expect(mark).toHaveTextContent('*');
  });

  it('reenvía atributos HTML estándar al <label>', () => {
    const { container } = renderWithProviders(
      <Label htmlFor="x" data-testid="lbl" title="ayuda">
        Campo
      </Label>,
    );
    const label = container.querySelector('label');
    expect(label).toHaveAttribute('for', 'x');
    expect(label).toHaveAttribute('data-testid', 'lbl');
    expect(label).toHaveAttribute('title', 'ayuda');
  });

  it('compone el className recibido junto a las clases por defecto', () => {
    const { container } = renderWithProviders(<Label className="custom-extra">Etiqueta</Label>);
    const label = container.querySelector('label');
    expect(label).toHaveClass('custom-extra');
    expect(label).toHaveClass('inline-flex');
    expect(label).toHaveClass('font-semibold');
  });

  it('permite renderizar contenido helper adicional dentro del label', () => {
    renderWithProviders(
      <Label htmlFor="age">
        Edad
        <span data-testid="helper"> (opcional)</span>
      </Label>,
    );
    expect(screen.getByTestId('helper')).toBeInTheDocument();
    expect(screen.getByTestId('helper')).toHaveTextContent('(opcional)');
  });
});
