import { describe, expect, it } from 'vitest';

import { renderWithProviders, screen } from '@/tests/shared/render';

import { FormField } from './form-field';

describe('FormField', () => {
  it('renders label + input with htmlFor + id wired', () => {
    renderWithProviders(<FormField name="email" label="Email" />);
    const input = screen.getByLabelText('Email');
    expect(input).toHaveAttribute('id', 'email');
    expect(input).toHaveAttribute('name', 'email');
  });

  it('marks the field as required and aria-required', () => {
    renderWithProviders(<FormField name="email" label="Email" required />);
    const input = screen.getByLabelText(/Email/);
    expect(input).toHaveAttribute('aria-required', 'true');
  });

  it('shows hint text and wires aria-describedby', () => {
    renderWithProviders(<FormField name="email" label="Email" hint="Tu email principal" />);
    const hint = screen.getByText('Tu email principal');
    expect(hint).toHaveAttribute('id', 'email-hint');
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-describedby', 'email-hint');
  });

  it('shows error in alert role and replaces the hint', () => {
    renderWithProviders(
      <FormField name="email" label="Email" hint="hint" error="Email invalido" />,
    );
    expect(screen.queryByText('hint')).not.toBeInTheDocument();
    const err = screen.getByRole('alert');
    expect(err).toHaveTextContent('Email invalido');
    expect(err).toHaveAttribute('id', 'email-error');
    const input = screen.getByLabelText('Email');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-describedby', 'email-error');
  });
});
