/** @vitest-environment jsdom */

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@shared/utils/cn', () => ({
  cn: (...classes: Array<string | false | null | undefined>) => classes.filter(Boolean).join(' '),
}));

vi.mock('@shared/ui', () => ({
  Icon: () => null,
}));

import { sportsCatalogDict } from '@/lib/i18n-admin/dictionaries/sports-catalog';
import { CatalogActiveAction, CatalogStatusBadge } from './sports-catalog-active-action';

const t = sportsCatalogDict.es;

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function renderAction(overrides: {
  isActive: boolean;
  onToggle: (next: boolean) => Promise<void>;
}) {
  return render(
    <CatalogActiveAction
      name="Trail Running"
      isActive={overrides.isActive}
      t={t}
      onToggle={overrides.onToggle}
    />,
  );
}

describe('CatalogStatusBadge', () => {
  it('distingue el estado con texto, no solo con color', () => {
    const { rerender } = render(<CatalogStatusBadge isActive t={t} />);
    expect(screen.getByText('En alta')).toBeDefined();

    rerender(<CatalogStatusBadge isActive={false} t={t} />);
    expect(screen.getByText('De baja')).toBeDefined();
  });
});

describe('CatalogActiveAction · dar de baja', () => {
  it('NO da de baja al pulsar: primero pide confirmación explícita', async () => {
    const onToggle = vi.fn().mockResolvedValue(undefined);
    renderAction({ isActive: true, onToggle });

    fireEvent.click(screen.getByRole('button', { name: 'Dar de baja' }));

    // El diálogo está abierto y la mutación todavía NO se ha llamado.
    await screen.findByText('Dar de baja «Trail Running»');
    expect(onToggle).not.toHaveBeenCalled();
  });

  it('explica las tres consecuencias en la confirmación', async () => {
    const onToggle = vi.fn().mockResolvedValue(undefined);
    renderAction({ isActive: true, onToggle });

    fireEvent.click(screen.getByRole('button', { name: 'Dar de baja' }));
    await screen.findByText('Dar de baja «Trail Running»');

    expect(screen.getByText(t.activeState.confirm.consequenceApp)).toBeDefined();
    expect(screen.getByText(t.activeState.confirm.consequenceHistory)).toBeDefined();
    expect(screen.getByText(t.activeState.confirm.consequenceReversible)).toBeDefined();
  });

  it('da de baja con isActive=false solo tras confirmar', async () => {
    const onToggle = vi.fn().mockResolvedValue(undefined);
    renderAction({ isActive: true, onToggle });

    fireEvent.click(screen.getByRole('button', { name: 'Dar de baja' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(
      within(dialog).getByRole('button', {
        name: t.activeState.confirm.submit,
      }),
    );

    await waitFor(() => expect(onToggle).toHaveBeenCalledWith(false));
  });

  it('cancelar cierra el diálogo sin mutar nada', async () => {
    const onToggle = vi.fn().mockResolvedValue(undefined);
    renderAction({ isActive: true, onToggle });

    fireEvent.click(screen.getByRole('button', { name: 'Dar de baja' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(onToggle).not.toHaveBeenCalled();
  });

  it('muestra el error del backend y mantiene el diálogo abierto si falla', async () => {
    const onToggle = vi.fn().mockRejectedValue(new Error('No se pudo dar de baja el deporte.'));
    renderAction({ isActive: true, onToggle });

    fireEvent.click(screen.getByRole('button', { name: 'Dar de baja' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(
      within(dialog).getByRole('button', {
        name: t.activeState.confirm.submit,
      }),
    );

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe('No se pudo dar de baja el deporte.');
    // Fallo visible, no silencioso: el diálogo sigue abierto para reintentar.
    expect(screen.queryByRole('dialog')).not.toBeNull();
  });
});

describe('CatalogActiveAction · reactivar', () => {
  it('refleja el estado de baja ofreciendo reactivar, sin confirmación', async () => {
    const onToggle = vi.fn().mockResolvedValue(undefined);
    renderAction({ isActive: false, onToggle });

    fireEvent.click(screen.getByRole('button', { name: 'Reactivar' }));

    await waitFor(() => expect(onToggle).toHaveBeenCalledWith(true));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('muestra el error si la reactivación falla', async () => {
    const onToggle = vi.fn().mockRejectedValue(new Error('No se pudo reactivar el deporte.'));
    renderAction({ isActive: false, onToggle });

    fireEvent.click(screen.getByRole('button', { name: 'Reactivar' }));

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe('No se pudo reactivar el deporte.');
  });

  it('deshabilita el botón mientras la mutación está en vuelo', async () => {
    let resolve: (() => void) | undefined;
    const onToggle = vi.fn().mockReturnValue(
      new Promise<void>((res) => {
        resolve = res;
      }),
    );
    renderAction({ isActive: false, onToggle });

    fireEvent.click(screen.getByRole('button', { name: 'Reactivar' }));

    const busy = await screen.findByRole('button', {
      name: t.activeState.working,
    });
    expect(busy.getAttribute('aria-busy')).toBe('true');
    expect((busy as HTMLButtonElement).disabled).toBe(true);

    resolve?.();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Reactivar' })).toBeDefined());
  });
});
