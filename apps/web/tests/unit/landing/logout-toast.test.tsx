// Tests del LogoutToast (TV-129).

import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { renderWithProviders, screen } from '@/tests/shared/render';

import { LogoutToast } from '@/components/landing/logout-toast';

const mockReplace = vi.fn();

let mockSearch = new URLSearchParams();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace, push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => mockSearch,
  // LocaleProvider (en el render helper) usa usePathname → el mock debe definirlo.
  usePathname: () => '/es',
}));

describe('LogoutToast', () => {
  it('no renderiza nada si no hay ?logout=1', () => {
    mockSearch = new URLSearchParams();
    renderWithProviders(<LogoutToast />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('renderiza confirmación cuando ?logout=1', () => {
    mockSearch = new URLSearchParams({ logout: '1' });
    renderWithProviders(<LogoutToast />);
    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('Sesión cerrada correctamente');
    expect(status).toHaveTextContent('Ya no estás autenticado');
  });

  it('limpia el query param en el URL al montar', () => {
    mockSearch = new URLSearchParams({ logout: '1' });
    mockReplace.mockClear();
    renderWithProviders(<LogoutToast />);
    // El router localizado antepone el locale al limpiar el query param.
    expect(mockReplace).toHaveBeenCalledWith('/es', { scroll: false });
  });

  it('botón cerrar oculta el toast', async () => {
    mockSearch = new URLSearchParams({ logout: '1' });
    const user = userEvent.setup();
    renderWithProviders(<LogoutToast />);
    expect(screen.getByRole('status')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Cerrar aviso/i }));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
