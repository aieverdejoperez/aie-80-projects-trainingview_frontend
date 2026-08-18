// CMP-R016-IntensityZonesPanel — rediseño Figma 19742:38.
//
// Lo que fija este test es el criterio de aceptación del rediseño, no el maquetado:
//
//  1. La tabla PIVOTA: una fila por SUBZONA y una COLUMNA por métrica. Es el giro que
//     justifica el rediseño (comparar Z3 en pulso y en potencia de un vistazo); si
//     alguien vuelve a agrupar por métrica, esta aserción cae.
//  2. La columna FACTOR DE CARGA existe. La versión anterior la omitía «porque el
//     backend no la soporta» y el test la daba por buena — ese test protegía el
//     recorte. Ahora protege lo contrario: el diseño manda, el contrato se declara.
//  3. Las LETRAS SE PONEN SOLAS: una zona con una subzona se muestra sin letra; al
//     añadir la segunda las dos pasan a A y B; al borrar una, la que queda vuelve a
//     no tener letra. Ninguna letra viaja por el cable.
//  4. Alta y baja de ZONA existen y PERSISTEN.
//  5. El guardado es EXPLÍCITO, en UN SOLO PUT en lote, y PERSISTE. Ese era el bug
//     histórico de esta pantalla (el cambio moría en un useState) y no puede volver.
//
// Patrón: la base de URL se fija en `vi.hoisted` ANTES de cualquier import porque
// tanto `apiClient` como los handlers capturan `getApiBaseUrl()` al cargarse; hacerlo
// en un `beforeAll` llega tarde y la petición se escapa sin interceptar (CLAUDE.md §3).

import { vi } from 'vitest';

const API_BASE = vi.hoisted(() => {
  const base = 'http://localhost/api/v1';
  process.env.NEXT_PUBLIC_API_BASE_URL = base;
  return base;
});

import { IntensityZonesPanel } from '@/components/performance/intensity-zones-panel';
import { userProfileHandlers } from '@/features/user-profile/api/mocks';
import { renderWithProviders, screen, waitFor, within } from '@/tests/shared/render';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

/** El mismo id que declara el fixture de zonas (sport-zones.json). */
const SPORT_PROFILE_ID = '22222222-2222-4222-8222-222222222222';

// GET /users/me/profile lo sirve `accountHandlers` en la app real; aquí se stubea
// al mínimo que el contrato de perfiles deportivos parsea (`sports[]`).
const profileHandler = http.get(`${API_BASE}/users/me/profile`, () =>
  HttpResponse.json({
    sports: [
      {
        sportProfileId: SPORT_PROFILE_ID,
        sportId: 1,
        sportCode: 'cycling',
        isPrimary: true,
        level: null,
        weeklySessionsTarget: null,
        preferredSessionDurationMin: null,
        primaryGoal: null,
        experienceYears: null,
      },
    ],
  }),
);

const server = setupServer(profileHandler, ...userProfileHandlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers(profileHandler, ...userProfileHandlers));
afterAll(() => {
  server.close();
  process.env.NEXT_PUBLIC_API_BASE_URL = undefined;
});

/** El panel es un modal: se renderiza siempre abierto para poder inspeccionarlo. */
function renderPanel() {
  return renderWithProviders(<IntensityZonesPanel />);
}

interface PersistedZone {
  metricCode: string;
  zoneNumber: number;
  subzoneIndex: number;
  lowerValue: number | null;
  upperValue: number | null;
}

async function readPersisted(): Promise<PersistedZone[]> {
  const response = await fetch(`${API_BASE}/users/me/sports/${SPORT_PROFILE_ID}/zones`);
  return (await response.json()) as PersistedZone[];
}

/** Las filas se identifican por su etiqueta derivada («Z1A»), no por su posición. */
function row(label: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(`[data-subzone-label="${label}"]`);
  if (!element) throw new Error(`No hay fila para ${label}`);
  return element;
}

function rowLabels(): string[] {
  return [...document.querySelectorAll<HTMLElement>('[data-subzone-label]')].map(
    (element) => element.dataset.subzoneLabel as string,
  );
}

describe('panel de zonas de intensidad (rediseño 19742:38)', () => {
  it('pinta una columna por métrica, FACTOR DE CARGA incluido', async () => {
    renderPanel();

    await screen.findByText('Configuración de zonas de intensidad');
    await waitFor(() => expect(screen.getByText('Frecuencia cardiaca')).toBeInTheDocument());

    // Las cuatro columnas del diseño. «Factor de carga» es la que el intento
    // anterior borró: es una métrica más (`load_factor`, unidad uds), no la carga
    // derivada de una sesión. Ver Z4 en zones.contract.ts.
    expect(screen.getByText('Factor de carga')).toBeInTheDocument();
    expect(screen.getByText('uds')).toBeInTheDocument();
    expect(screen.getByText('Potencia')).toBeInTheDocument();
    expect(screen.getByText('Velocidad')).toBeInTheDocument();

    // Y las filas son SUBZONAS, agrupadas bajo la banda de su zona.
    expect(document.querySelectorAll('[data-zone-group]')).toHaveLength(6);
    expect(rowLabels()).toEqual(['Z0', 'Z1A', 'Z1B', 'Z2', 'Z3', 'Z4A', 'Z4B', 'Z5']);

    // Z1A en factor de carga y en pulso, misma fila: eso es el pivote.
    expect(within(row('Z1A')).getByText('10 – 20')).toBeInTheDocument();
    expect(within(row('Z1A')).getByText('95 – 113')).toBeInTheDocument();
  });

  it('la banda de cada zona dice cuántas subzonas tiene', async () => {
    renderPanel();
    await waitFor(() => expect(screen.getAllByText('2 subzonas').length).toBeGreaterThan(0));
    // Z1 y Z4 tienen dos; las otras cuatro, una.
    expect(screen.getAllByText('2 subzonas')).toHaveLength(2);
    expect(screen.getAllByText('1 subzona')).toHaveLength(4);
  });

  it('«+ Subzona» pone las letras SOLAS, y borrar una las quita', async () => {
    const user = userEvent.setup();
    renderPanel();
    await waitFor(() => expect(rowLabels()).toContain('Z2'));

    // Z2 tiene una subzona → se muestra sin letra.
    expect(rowLabels()).toContain('Z2');
    expect(rowLabels()).not.toContain('Z2A');

    // La banda de Z2 es la tercera del documento; se localiza por su grupo.
    const groupZ2 = document.querySelector<HTMLElement>('[data-zone-group="2"]');
    if (!groupZ2) throw new Error('No hay grupo para Z2');
    await user.click(within(groupZ2).getByRole('button', { name: 'Subzona' }));

    // Al haber dos, las dos ganan letra. Nadie ha renombrado nada.
    await waitFor(() => expect(rowLabels()).toContain('Z2A'));
    expect(rowLabels()).toContain('Z2B');
    expect(rowLabels()).not.toContain('Z2');

    // Y la letra NO viaja: lo persistido es un `subzoneIndex`.
    const persisted = await readPersisted();
    const z2 = persisted.filter((zone) => zone.metricCode === 'hr' && zone.zoneNumber === 2);
    expect(z2.map((zone) => zone.subzoneIndex).sort()).toEqual([1, 2]);

    // Borrar la segunda deja a la primera otra vez sin letra.
    await user.click(within(row('Z2B')).getByRole('button', { name: /Eliminar · Z2B/ }));
    await waitFor(() => expect(rowLabels()).toContain('Z2'));
    expect(rowLabels()).not.toContain('Z2A');
  });

  it('«+ Añadir zona» y la papelera dan de alta y de baja una zona, y PERSISTE', async () => {
    const user = userEvent.setup();
    renderPanel();
    await waitFor(() => expect(document.querySelectorAll('[data-zone-group]')).toHaveLength(6));

    await user.click(screen.getByRole('button', { name: /Añadir zona/ }));
    await waitFor(() => expect(document.querySelectorAll('[data-zone-group]')).toHaveLength(7));

    // La zona nueva existe en el TRANSPORTE, con una fila por métrica: una zona a
    // medias entre métricas es un estado que la tabla no sabe pintar.
    const afterAdd = await readPersisted();
    const created = afterAdd.filter((zone) => zone.zoneNumber === 6);
    expect(new Set(created.map((zone) => zone.metricCode))).toEqual(
      new Set(['load_factor', 'hr', 'power', 'speed']),
    );

    // Su papelera la borra entera (es su única subzona).
    await user.click(within(row('Z6')).getByRole('button', { name: /Eliminar · Z6/ }));
    await waitFor(() => expect(document.querySelectorAll('[data-zone-group]')).toHaveLength(6));
    expect((await readPersisted()).some((zone) => zone.zoneNumber === 6)).toBe(false);
  });

  it('no manda nada hasta «Guardar zonas», y entonces PERSISTE en un solo lote', async () => {
    const user = userEvent.setup();
    renderPanel();
    await waitFor(() => expect(rowLabels()).toContain('Z1A'));

    // Se cuentan los PUT: el rediseño guarda la tabla en UNA petición, no en N.
    let batchCalls = 0;
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'PUT' && request.url.endsWith('/zones')) batchCalls += 1;
    });

    // Editar dos celdas de métricas distintas de la misma fila.
    await user.click(
      screen.getByRole('button', {
        name: /Editar rango · Factor de carga · Z1A/,
      }),
    );
    const loadUpper = screen.getByRole('textbox', {
      name: /Hasta · Factor de carga · Z1A/,
    });
    await user.clear(loadUpper);
    // Valores que NO se pisan con Z1B (20–30 y 113–124): el pie prioriza el aviso de
    // solape sobre el «Sin guardar», y aquí lo que se comprueba es el guardado.
    await user.type(loadUpper, '19');
    await user.click(
      screen.getByRole('button', {
        name: /Aplicar rango · Factor de carga · Z1A/,
      }),
    );

    await user.click(
      screen.getByRole('button', {
        name: /Editar rango · Frecuencia cardiaca · Z1A/,
      }),
    );
    const hrUpper = screen.getByRole('textbox', {
      name: /Hasta · Frecuencia cardiaca · Z1A/,
    });
    await user.clear(hrUpper);
    await user.type(hrUpper, '112');
    await user.click(
      screen.getByRole('button', {
        name: /Aplicar rango · Frecuencia cardiaca · Z1A/,
      }),
    );

    // Aceptado en local: la celda ya muestra el nuevo rango y el pie avisa.
    expect(within(row('Z1A')).getByText('10 – 19')).toBeInTheDocument();
    const footer = document.querySelector('footer');
    if (!footer) throw new Error('El panel debe tener pie de guardado');
    expect(within(footer).getByText('Sin guardar')).toBeInTheDocument();
    expect(batchCalls).toBe(0);

    await user.click(screen.getByRole('button', { name: 'Guardar zonas' }));
    await waitFor(() => expect(within(footer).getByText('Guardado')).toBeInTheDocument());
    expect(batchCalls).toBe(1);

    const persisted = await readPersisted();
    const find = (metricCode: string) =>
      persisted.find(
        (zone) =>
          zone.metricCode === metricCode && zone.zoneNumber === 1 && zone.subzoneIndex === 1,
      );
    expect(find('load_factor')?.upperValue).toBe(19);
    expect(find('hr')?.upperValue).toBe(112);
  });

  it('deja el error del backend como ESTADO del pie, sin tumbar la pantalla', async () => {
    const user = userEvent.setup();
    server.use(
      http.put(`${API_BASE}/users/me/sports/:sportProfileId/zones`, () =>
        HttpResponse.json(
          { errorCode: 'zone_not_found', errorMessage: 'La zona no existe.' },
          { status: 400 },
        ),
      ),
    );

    renderPanel();
    const editCell = await screen.findByRole('button', {
      name: /Editar rango · Frecuencia cardiaca · Z3/,
    });
    await user.click(editCell);
    const upper = screen.getByRole('textbox', {
      name: /Hasta · Frecuencia cardiaca · Z3/,
    });
    await user.clear(upper);
    await user.type(upper, '151');
    await user.click(
      screen.getByRole('button', {
        name: /Aplicar rango · Frecuencia cardiaca · Z3/,
      }),
    );
    await user.click(screen.getByRole('button', { name: 'Guardar zonas' }));

    await waitFor(() => expect(screen.getByText('La zona no existe.')).toBeInTheDocument());
    // La tabla sigue en pie y el borrador no se pierde: se puede reintentar.
    expect(document.querySelectorAll('[data-zone-group]')).toHaveLength(6);
    expect(within(row('Z3')).getByText('132 – 151')).toBeInTheDocument();
  });
});
