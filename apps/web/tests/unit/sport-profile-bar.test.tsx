// CMP-R012.C001-EDITOR-SportProfileBar — los dos selectores de deporte se alimentan
// del CATÁLOGO REAL (ADR 2026-07-006), no de una lista escrita a mano.
//
// El test monta el componente contra los handlers MSW del propio catálogo: si alguien
// vuelve a introducir una lista local, las aserciones de "sale del catálogo" caen.
// La base de URL se fija en `vi.hoisted` (antes de cualquier import) porque tanto
// `apiClient` como los handlers capturan `getApiBaseUrl()` al cargarse: hacerlo en un
// `beforeAll` llega tarde y la petición se escapa sin interceptar (CLAUDE.md §3).

import { vi } from 'vitest';

const API_BASE = vi.hoisted(() => {
  const base = 'http://localhost/api/v1';
  process.env.NEXT_PUBLIC_API_BASE_URL = base;
  return base;
});

import { SportProfileBar } from '@/components/sesiones/sport-profile-bar';
import { useSessionEditorStore } from '@/lib/data/session-editor-store';
import { sportsCatalogHandlers } from '@/shared/sports-catalog/sports-catalog.handlers';
import { renderWithProviders, screen, waitFor, within } from '@/tests/shared/render';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const server = setupServer(...sportsCatalogHandlers);

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' });
});

afterEach(() => {
  server.resetHandlers();
  useSessionEditorStore.getState().reset();
});

afterAll(() => {
  server.close();
  process.env.NEXT_PUBLIC_API_BASE_URL = undefined;
});

beforeEach(() => {
  useSessionEditorStore.getState().reset();
});

function sportTrigger() {
  return screen.getByRole('button', { name: 'Seleccionar deporte' });
}

function specificTrigger() {
  return screen.getByRole('button', { name: 'Seleccionar especialidad' });
}

describe('SportProfileBar · catálogo real', () => {
  it('mientras carga no finge opciones: muestra "Cargando…" y el selector está deshabilitado', async () => {
    renderWithProviders(<SportProfileBar />);

    expect(sportTrigger()).toHaveTextContent('Cargando…');
    expect(sportTrigger()).toBeDisabled();

    await waitFor(() => expect(sportTrigger()).toBeEnabled());
  });

  it('las opciones de deporte salen del catálogo, no de la lista vieja escrita a mano', async () => {
    const user = userEvent.setup();
    renderWithProviders(<SportProfileBar />);

    await waitFor(() => expect(sportTrigger()).toBeEnabled());
    await user.click(sportTrigger());

    const options = await screen.findByRole('dialog');
    // Deportes canónicos del catálogo que la lista vieja no tenía.
    for (const name of ['Natación', 'Running', 'Trail', 'Kayak', 'Canoa']) {
      expect(within(options).getByText(name)).toBeInTheDocument();
    }
    // Etiquetas inventadas que la lista vieja sí tenía y el producto no reconoce.
    expect(within(options).queryByText('Movilidad')).not.toBeInTheDocument();
    expect(within(options).queryByText('Carrera')).not.toBeInTheDocument();
  });

  it('las modalidades son las del deporte elegido y se guardan por code, nunca por GUID', async () => {
    const user = userEvent.setup();
    renderWithProviders(<SportProfileBar />);

    await waitFor(() => expect(specificTrigger()).toBeEnabled());
    await user.click(specificTrigger());

    const options = await screen.findByRole('dialog');
    expect(within(options).getByText('Natación en piscina')).toBeInTheDocument();
    expect(within(options).getByText('Aguas abiertas')).toBeInTheDocument();
    // Trail cuelga de su propio deporte en el catálogo: no es modalidad de natación.
    expect(within(options).queryByText('Trail running')).not.toBeInTheDocument();

    await user.click(within(options).getByText('Aguas abiertas'));

    // Lo que viaja al backend es el `code` del catálogo (texto opaco del contrato de
    // sesiones), no el GUID de la disciplina.
    expect(useSessionEditorStore.getState().draft.specificSportId).toBe('swimming-open-water');
  });

  it('si el catálogo falla avisa y no deja elegir: sin fallback silencioso a la lista vieja', async () => {
    server.use(
      http.get(`${API_BASE}/sports-catalog/sports`, () => HttpResponse.json(null, { status: 500 })),
    );

    renderWithProviders(<SportProfileBar />);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('No se ha podido cargar el catálogo de deportes');
    expect(sportTrigger()).toHaveTextContent('No disponible');
    expect(sportTrigger()).toBeDisabled();
  });

  it('un catálogo vacío se trata como catálogo caído', async () => {
    server.use(http.get(`${API_BASE}/sports-catalog/sports`, () => HttpResponse.json([])));

    renderWithProviders(<SportProfileBar />);

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(sportTrigger()).toBeDisabled();
  });
});
