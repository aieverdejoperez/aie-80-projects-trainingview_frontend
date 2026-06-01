// AccentLine — cubre render default, variants orientation/size, color override, a11y separator.

import { describe, expect, it } from 'vitest';

import { renderWithProviders, screen } from '@/tests/shared/render';

import { AccentLine } from './accent-line';

describe('AccentLine', () => {
  it('renderiza con props default (horizontal md, role separator, color primary v2)', () => {
    renderWithProviders(<AccentLine data-testid="accent" />);
    const line = screen.getByTestId('accent');
    expect(line).toBeInTheDocument();
    expect(line).toHaveAttribute('role', 'separator');
    expect(line).toHaveAttribute('aria-orientation', 'horizontal');
    expect(line).toHaveAttribute('aria-hidden', 'true');
    const classes = line.getAttribute('class') ?? '';
    expect(classes).toContain('h-1');
    expect(classes).toContain('w-24');
    expect(line.style.backgroundColor).toBe('var(--brand-v2-color-primary)');
  });

  it('aplica variant vertical lg con dimensiones correctas', () => {
    renderWithProviders(<AccentLine orientation="vertical" size="lg" data-testid="accent" />);
    const line = screen.getByTestId('accent');
    expect(line).toHaveAttribute('aria-orientation', 'vertical');
    const classes = line.getAttribute('class') ?? '';
    expect(classes).toContain('h-32');
    expect(classes).toContain('w-1.5');
  });

  it('aplica variant horizontal sm', () => {
    renderWithProviders(<AccentLine size="sm" data-testid="accent" />);
    const line = screen.getByTestId('accent');
    const classes = line.getAttribute('class') ?? '';
    expect(classes).toContain('h-1');
    expect(classes).toContain('w-16');
  });

  it('permite override del color via prop (token v2)', () => {
    renderWithProviders(<AccentLine color="var(--brand-v2-color-danger)" data-testid="accent" />);
    const line = screen.getByTestId('accent');
    expect(line.style.backgroundColor).toBe('var(--brand-v2-color-danger)');
  });

  it('fusiona className personalizado preservando las clases base', () => {
    renderWithProviders(<AccentLine className="ml-4" data-testid="accent" />);
    const line = screen.getByTestId('accent');
    const classes = line.getAttribute('class') ?? '';
    expect(classes).toContain('ml-4');
    expect(classes).toContain('h-1');
    expect(classes).toContain('w-24');
  });

  it('expone role="separator" para tecnologias asistivas', () => {
    renderWithProviders(<AccentLine data-testid="accent" />);
    expect(screen.getByTestId('accent')).toHaveAttribute('role', 'separator');
  });
});
