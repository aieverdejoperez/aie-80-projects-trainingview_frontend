import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const push = vi.fn();
const onClose = vi.fn();

vi.mock('@/lib/i18n/navigation', () => ({
  useLocalizedRouter: () => ({ push: (href: string) => push(`/es${href}`) }),
}));
vi.mock('@/features/auth', () => ({
  useLogoutMutation: () => ({ mutateAsync: vi.fn() }),
}));
vi.mock('@/lib/auth/store', () => ({
  useAuthStore: (selector: (state: { logout: () => void }) => unknown) =>
    selector({ logout: vi.fn() }),
}));
vi.mock('@/features/planning/seasons', () => ({
  useSeasonStore: { getState: () => ({ clearSeasonSession: vi.fn() }) },
}));

import { AvatarMenu } from '@/components/nav/avatar-menu';

function renderMenu() {
  const anchor = document.createElement('button');
  document.body.append(anchor);
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <AvatarMenu
        authUser={{ email: 'qa@example.com', username: 'QA User' } as never}
        profile={null}
        anchor={anchor}
        onClose={onClose}
      />
    </QueryClientProvider>,
  );
}

describe('AvatarMenu', () => {
  afterEach(() => {
    vi.clearAllMocks();
    document.body.replaceChildren();
  });

  it('muestra Mis conexiones y navega a la ruta localizada de relationships', () => {
    renderMenu();
    const button = screen.getByRole('button', { name: 'Mis conexiones' });
    expect(button).toBeVisible();
    fireEvent.click(button);
    expect(push).toHaveBeenCalledWith('/es/relationships');
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
