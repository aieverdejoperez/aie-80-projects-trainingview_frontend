import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TrainingExplorerView } from './training-explorer-view';

vi.mock('@/lib/i18n/provider', () => ({
  useDict: (dictionaries: Record<string, unknown>) => dictionaries.es,
}));

const baseProps = {
  resource: 'season' as const,
  scope: 'own' as const,
  items: [],
  loading: false,
  error: false,
  hasNextPage: false,
  onResourceChange: vi.fn(),
  onScopeChange: vi.fn(),
  onLoadMore: vi.fn(),
  onRetry: vi.fn(),
  onOpen: vi.fn(),
};

describe('TrainingExplorerView', () => {
  it.each([
    ['season', 'Temporadas'],
    ['planification', 'Planificaciones'],
    ['activity', 'Actividades'],
  ] as const)('keeps the active resource label visible for %s', (resource, label) => {
    render(<TrainingExplorerView {...baseProps} resource={resource} />);

    const tab = screen.getByRole('tab', { name: label });
    expect(tab).toBeVisible();
    expect(tab).toHaveAttribute('aria-selected', 'true');
    expect(tab).toHaveClass('text-[color:var(--color-on-primary)]');
  });

  it('renders and invokes the retry action for a failed list', () => {
    const onRetry = vi.fn();
    render(<TrainingExplorerView {...baseProps} error onRetry={onRetry} />);

    const retry = screen.getByRole('button', { name: 'Reintentar' });
    fireEvent.click(retry);
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
