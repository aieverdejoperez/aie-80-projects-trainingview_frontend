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
import { NEUTRAL_SPORT_COLOR } from '@/shared/sports-catalog';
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

    expect(within(sportTrigger()).getByText('…')).toBeInTheDocument();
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

// ─────────────────────────────────────────────────────────────────────────────
// El color y el icono del deporte NO se inventan en el frontend.
//
// El defecto que esto blinda: los mapas estaban escritos en inglés (`swimming`,
// `cycling`) y el catálogo real manda los codes derivados del nombre en español
// (`natacion`, `ciclismo`). No casaba ninguno y el fallback `?? Waves` pintaba TODOS
// los deportes con la ola de natación.
// ─────────────────────────────────────────────────────────────────────────────
describe('SportProfileBar · color del catálogo, nunca un deporte disfrazado', () => {
  const SPORT_UUID = 'b7c8d9e0-0001-4e5f-8a6b-7c8d9e0f1a2b';

  /** Sirve un único deporte y lo deja seleccionado en el editor. */
  async function renderConDeporte(sport: {
    code: string;
    name: string;
    colorHex?: string | null;
  }) {
    server.use(
      http.get(`${API_BASE}/sports-catalog/sports`, () =>
        HttpResponse.json([{ id: SPORT_UUID, isActive: true, ...sport }]),
      ),
    );
    useSessionEditorStore.getState().setSport(sport.code);
    renderWithProviders(<SportProfileBar />);
    await waitFor(() => expect(sportTrigger()).toHaveTextContent(sport.name));
    const avatar = document.querySelector('[aria-hidden="true"].rounded-full') as HTMLElement;
    expect(avatar).toBeTruthy();
    return avatar;
  }

  it('un deporte con colorHex se tiñe con EL COLOR DEL CATÁLOGO', async () => {
    const avatar = await renderConDeporte({
      code: 'natacion',
      name: 'Natación',
      colorHex: '#1D62B8',
    });
    expect(avatar.style.color).toBe('rgb(29, 98, 184)');
  });

  it('el code REAL en español encuentra su pictograma (antes no casaba ninguno)', async () => {
    const avatar = await renderConDeporte({
      code: 'natacion',
      name: 'Natación',
      colorHex: '#1D62B8',
    });
    expect(avatar.querySelector('[data-sport-glyph="swimming"]')).toBeTruthy();
  });

  it('un deporte con colorHex null se pinta NEUTRO, no con un color inventado', async () => {
    const avatar = await renderConDeporte({
      code: 'natacion',
      name: 'Natación',
      colorHex: null,
    });
    expect(avatar.style.color).toBe(NEUTRAL_SPORT_COLOR);
  });

  it('un deporte DESCONOCIDO se pinta neutro y con icono genérico: ni natación ni running', async () => {
    const avatar = await renderConDeporte({
      code: 'acuatlon',
      name: 'Acuatlón',
      colorHex: null,
    });

    // Color neutro, no el de ningún deporte concreto.
    expect(avatar.style.color).toBe(NEUTRAL_SPORT_COLOR);
    // Y sobre todo: NO se cuela el pictograma de otro deporte.
    expect(avatar.querySelector('[data-sport-glyph="swimming"]')).toBeNull();
    expect(avatar.querySelector('[data-sport-glyph="running"]')).toBeNull();
    // Icono genérico de verdad, no un hueco vacío.
    expect(avatar.querySelector('[data-sport-glyph="generic"]')).toBeTruthy();
  });

  it('un deporte desconocido CON color del catálogo se tiñe igual: el color no depende del mapa del FE', async () => {
    const avatar = await renderConDeporte({
      code: 'acuatlon',
      name: 'Acuatlón',
      colorHex: '#06B6D4',
    });
    expect(avatar.style.color).toBe('rgb(6, 182, 212)');
  });

  it('un colorHex que no es un hex no llega al style: cae a neutro', async () => {
    const avatar = await renderConDeporte({
      code: 'natacion',
      name: 'Natación',
      colorHex: 'rojo brillante',
    });
    expect(avatar.style.color).toBe(NEUTRAL_SPORT_COLOR);
  });
});
