import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { renderWithProviders, screen } from '@/tests/shared/render';

import {
  TranslationWorkbench,
  type TranslationWorkbenchProps,
} from '@/components/admin/translation-workbench';

function makeProps(overrides: Partial<TranslationWorkbenchProps> = {}): TranslationWorkbenchProps {
  return {
    componentPrefix: 'CMP-TEST-TRANSLATIONS',
    modelLabel: 'sports',
    modelContext: 'Contexto activo: modelo sports',
    resourceLabel: 'Editor de traducciones',
    supportedLocales: ['es', 'en', 'fr'],
    defaultLocale: 'es',
    localeMode: 'all',
    allLocalesConfirmed: true,
    entries: [
      {
        key: 'planning.calendar.title',
        values: {
          es: 'Calendario de planificación',
          en: 'Planning calendar',
          fr: null,
        },
        updatedAt: '2026-04-22T14:00:00Z',
      },
      {
        key: 'planning.session.create',
        values: {
          es: 'Crear sesión',
          en: null,
          fr: null,
        },
        updatedAt: '2026-04-25T09:00:00Z',
      },
    ],
    loading: false,
    onLocaleModeChange: vi.fn(),
    onConfirmAllLocales: vi.fn(),
    onSaveTranslation: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

describe('TranslationWorkbench', () => {
  it('bloquea la vista completa cuando el modo all todavía no está confirmado', () => {
    renderWithProviders(<TranslationWorkbench {...makeProps({ allLocalesConfirmed: false })} />);

    expect(screen.getByRole('alert')).toHaveTextContent('Sin filtro de locales');
    expect(screen.getByText(/vista completa queda bloqueada/i)).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('propaga el cambio de locale desde el selector', async () => {
    const user = userEvent.setup();
    const onLocaleModeChange = vi.fn();

    renderWithProviders(<TranslationWorkbench {...makeProps({ onLocaleModeChange })} />);

    await user.selectOptions(screen.getByLabelText(/Filtro de locale/i), 'es');
    expect(onLocaleModeChange).toHaveBeenCalledWith('es');
  });

  it('abre el editor y guarda el valor recortado', async () => {
    const user = userEvent.setup();
    const onSaveTranslation = vi.fn().mockResolvedValue(undefined);

    renderWithProviders(<TranslationWorkbench {...makeProps({ onSaveTranslation })} />);

    await user.click(screen.getByRole('button', { name: 'Crear sesión' }));
    await user.clear(screen.getByLabelText(/Valor traducido/i));
    await user.type(screen.getByLabelText(/Valor traducido/i), '  Nouvelle séance  ');
    await user.click(screen.getByRole('button', { name: /Guardar/i }));

    expect(onSaveTranslation).toHaveBeenCalledWith({
      key: 'planning.session.create',
      locale: 'es',
      value: 'Nouvelle séance',
    });
  });
});
