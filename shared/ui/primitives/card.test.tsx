import { describe, expect, it } from 'vitest';

import { renderWithProviders, screen } from '@/tests/shared/render';

import { Card, CardBody, CardDescription, CardFooter, CardHeader, CardTitle } from './card';

describe('Card', () => {
  it('renders subcomponents in order', () => {
    renderWithProviders(
      <Card data-testid="card">
        <CardHeader>
          <CardTitle>Title</CardTitle>
          <CardDescription>Sub</CardDescription>
        </CardHeader>
        <CardBody>Body</CardBody>
        <CardFooter>Footer</CardFooter>
      </Card>,
    );
    expect(screen.getByTestId('card')).toBeInTheDocument();
    expect(screen.getByText('Title').tagName).toBe('H3');
    expect(screen.getByText('Sub')).toBeInTheDocument();
    expect(screen.getByText('Body')).toBeInTheDocument();
    expect(screen.getByText('Footer')).toBeInTheDocument();
  });

  it('applies elevation + padding variants', () => {
    renderWithProviders(
      <Card data-testid="x" elevation="lg" padding="xl" radius="xl">
        body
      </Card>,
    );
    const el = screen.getByTestId('x');
    expect(el.className).toContain('shadow-');
    expect(el.className).toContain('p-8');
    expect(el.className).toContain('rounded-xl');
  });

  it('exposes a focus ring when interactive', () => {
    renderWithProviders(
      <Card data-testid="y" interactive tabIndex={0}>
        click
      </Card>,
    );
    expect(screen.getByTestId('y').className).toContain('focus-visible:outline-2');
  });
});
