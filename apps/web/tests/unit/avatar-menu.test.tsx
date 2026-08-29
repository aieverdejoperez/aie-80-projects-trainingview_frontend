import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { UserProfile } from '@/features/account/api/contracts';
import { renderWithProviders } from '@/tests/shared/render';

// Regresión: el aviso lo añadió `94f298b1 fix(perfil): hacer visible el perfil
// incompleto y no fallar el guardado en silencio` y lo borró `f011ba6b`, uno de los
// commits "restore workspace state" de la integración de UI. El resultado fue peor
// que perder el aviso: `isProfileIncomplete` se quedó definido y con tests propios,
// pero sin un solo consumidor — verde en CI y la función invisible en producto.

vi.mock('@/features/auth', () => ({
  useLogoutMutation: () => ({ mutate: vi.fn(), isPending: false }),
}));

vi.mock('@/features/planning/seasons', () => ({
  useSeasonStore: (selector: (s: Record<string, unknown>) => unknown) =>
    selector({ reset: vi.fn() }),
}));

vi.mock('@/lib/auth/store', () => ({
  useAuthStore: (selector: (s: Record<string, unknown>) => unknown) =>
    selector({ logout: vi.fn() }),
}));

vi.mock('@/lib/i18n/navigation', () => ({
  useLocalizedRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

import { AvatarMenu } from '@/components/nav/avatar-menu';
import { noop } from '@/tests/shared/noop';

const authUser = {
  id: 'user-1',
  email: 'nuevo@trainingview.es',
  username: null,
  display_name: null,
} as never;

// Los nombres son los del DTO snake_case que valida `getMissingProfileFields`:
// `date_of_birth` y `timezone`, no `birthdate` ni `time_zone`.
function profileWith(overrides: Partial<UserProfile>): UserProfile {
  return {
    first_name: 'Carles',
    last_name: 'Siles',
    date_of_birth: '1990-05-01',
    timezone: 'Europe/Madrid',
    avatar_url: null,
    ...overrides,
  } as UserProfile;
}

// El menú se ancla a un elemento del nav: sin `anchor` no renderiza nada (línea 103).
function anchorEl() {
  const el = document.createElement('button');
  document.body.appendChild(el);
  return el;
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('AvatarMenu — aviso de perfil incompleto', () => {
  it('ofrece completar el perfil cuando faltan campos obligatorios', () => {
    renderWithProviders(
      <AvatarMenu
        authUser={authUser}
        profile={profileWith({ first_name: '', last_name: '' })}
        anchor={anchorEl()}
        onClose={noop}
      />,
    );

    expect(screen.getByRole('button', { name: /Completa tu perfil/ })).toBeInTheDocument();
  });

  it('no molesta cuando el perfil está completo', () => {
    renderWithProviders(
      <AvatarMenu
        authUser={authUser}
        profile={profileWith({})}
        anchor={anchorEl()}
        onClose={noop}
      />,
    );

    expect(screen.queryByRole('button', { name: /Completa tu perfil/ })).not.toBeInTheDocument();
  });
});
