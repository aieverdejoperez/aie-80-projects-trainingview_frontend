import { describe, expect, it } from 'vitest';

import { renderWithProviders, screen } from '@/tests/shared/render';

import { Checkbox } from './checkbox';

describe('Checkbox', () => {
  it('renders an unchecked input by default with medium size', () => {
    renderWithProviders(<Checkbox aria-label="recordarme" />);
    const cb = screen.getByRole('checkbox', { name: 'recordarme' });
    expect(cb).not.toBeChecked();
    expect(cb).toHaveAttribute('data-state', 'default');
    expect(cb).toHaveClass('h-4');
  });

  it('reflects size variants on the element', () => {
    renderWithProviders(<Checkbox aria-label="big" size="lg" />);
    expect(screen.getByRole('checkbox', { name: 'big' })).toHaveClass('h-5');
  });

  it('sets aria-invalid + data-state on error', () => {
    renderWithProviders(<Checkbox aria-label="bad" invalid />);
    const cb = screen.getByRole('checkbox', { name: 'bad' });
    expect(cb).toHaveAttribute('aria-invalid', 'true');
    expect(cb).toHaveAttribute('data-state', 'error');
  });

  it('forwards defaultChecked through to the native input', () => {
    renderWithProviders(<Checkbox aria-label="on" defaultChecked />);
    expect(screen.getByRole('checkbox', { name: 'on' })).toBeChecked();
  });
});
