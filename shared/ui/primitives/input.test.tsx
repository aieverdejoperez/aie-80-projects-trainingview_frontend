import { describe, expect, it } from 'vitest';

import { renderWithProviders, screen } from '@/tests/shared/render';

import { Input } from './input';

describe('Input', () => {
  it('renders with default size', () => {
    renderWithProviders(<Input placeholder="email" />);
    const input = screen.getByPlaceholderText('email');
    expect(input).toHaveAttribute('data-state', 'default');
    expect(input).toHaveClass('h-10');
  });

  it('reflects size variants on the element', () => {
    renderWithProviders(<Input placeholder="x" size="lg" />);
    expect(screen.getByPlaceholderText('x')).toHaveClass('h-12');
  });

  it('sets aria-invalid + data-state on error', () => {
    renderWithProviders(<Input placeholder="y" invalid />);
    const input = screen.getByPlaceholderText('y');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('data-state', 'error');
  });

  it('renders icon slots inside a wrapping container', () => {
    renderWithProviders(<Input placeholder="z" iconLeft={<span data-testid="lhs">@</span>} />);
    expect(screen.getByTestId('lhs')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('z')).toHaveClass('pl-10');
  });
});
