// CMP-R016-IntensityZonesPanel — rediseño Figma 19742:38 (tabla de zonas pivotada).
//
// Lo que fija este test es el criterio de aceptación del rediseño, no el maquetado:
//
//  1. La tabla PIVOTA: una fila por zona y una COLUMNA por métrica. Es el giro que
//     justifica el rediseño (comparar Z3 en pulso y en potencia de un vistazo); si
//     alguien vuelve a agrupar por métrica, esta aserción cae.
//  2. Las columnas salen de las métricas que DEVUELVE el backend, no de las cuatro
//     fijas del mockup. El fixture solo trae pulso y potencia → dos columnas, y NO
//     aparece "Factor de carga" (que el contrato declara inexistente: la carga es
//     siempre derivada, ver Z4 en zones.contract.ts).
//  3. El guardado es EXPLÍCITO y PERSISTE: editar una celda no manda nada; pulsar
//     «Guardar zonas» sí, y al releer del transporte el valor está. Ese era el bug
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

/** La fila de una zona se identifica por su número, no por su posición. */
function zoneRow(zoneNumber: number): HTMLElement {
  const row = document.querySelector<HTMLElement>(`[data-zone-number="${zoneNumber}"]`);
  if (!row) throw new Error(`No hay fila para la zona Z${zoneNumber}`);
  return row;
}

describe('panel de zonas de intensidad (rediseño: tabla pivotada)', () => {
  it('pinta una fila por zona y una columna por métrica REAL del backend', async () => {
    renderWithProviders(<IntensityZonesPanel />);

    await screen.findByText('Configuración de zonas de intensidad');

    // Columnas = métricas que devuelve el backend para ese deporte (hr + power).
    await waitFor(() => expect(screen.getByText('Frecuencia cardiaca')).toBeInTheDocument());
    expect(screen.getByText('Potencia')).toBeInTheDocument();
    // El mockup dibuja también "Factor de carga": NO existe como dato persistido.
    expect(screen.queryByText(/factor de carga/i)).not.toBeInTheDocument();

    // Cinco zonas, cada una en UNA fila con sus dos métricas.
    for (const zoneNumber of [1, 2, 3, 4, 5]) {
      expect(within(zoneRow(zoneNumber)).getByText(`Z${zoneNumber}`)).toBeInTheDocument();
    }
    expect(document.querySelectorAll('[data-zone-number]')).toHaveLength(5);

    // Z2 de pulso: 113–132 en el fixture, y Z2 de potencia: 136–183. Misma fila.
    const z2 = zoneRow(2);
    expect(within(z2).getByText('113 – 132')).toBeInTheDocument();
    expect(within(z2).getByText('136 – 183')).toBeInTheDocument();
  });

  it('no manda nada hasta «Guardar zonas», y entonces PERSISTE', async () => {
    const user = userEvent.setup();
    renderWithProviders(<IntensityZonesPanel />);

    await waitFor(() => expect(screen.getByText('113 – 132')).toBeInTheDocument());

    // Abrir la celda de pulso de Z2 y cambiar el límite superior.
    await user.click(
      screen.getByRole('button', { name: /Editar rango · Frecuencia cardiaca · Z2/ }),
    );
    const upper = screen.getByRole('textbox', { name: /Hasta · Frecuencia cardiaca · Z2/ });
    await user.clear(upper);
    await user.type(upper, '135');
    await user.click(
      screen.getByRole('button', { name: /Aplicar rango · Frecuencia cardiaca · Z2/ }),
    );

    // Aceptada en local: la celda ya muestra el nuevo rango y el pie avisa.
    expect(within(zoneRow(2)).getByText('113 – 135')).toBeInTheDocument();
    // El pie es el que avisa (la fila lleva además su propio rótulo para lectores
    // de pantalla, de ahí que se acote la búsqueda al <footer>).
    const footer = document.querySelector('footer');
    if (!footer) throw new Error('El panel debe tener pie de guardado');
    expect(within(footer).getByText('Sin guardar')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Guardar zonas' }));
    await waitFor(() => expect(within(footer).getByText('Guardado')).toBeInTheDocument());

    // Y lo que se pinta ya viene del servidor: el PUT responde con el set completo
    // persistido (Z1 del contrato) y la mutación siembra la caché con él.
    type PersistedZone = { metricCode: string; zoneNumber: number; upperValue: number | null };
    const persisted = await fetch(`${API_BASE}/users/me/sports/${SPORT_PROFILE_ID}/zones`).then(
      (response) => response.json() as Promise<PersistedZone[]>,
    );
    const hrZone2 = persisted.find((zone) => zone.metricCode === 'hr' && zone.zoneNumber === 2);
    expect(hrZone2?.upperValue).toBe(135);
  });

  it('deja el error del backend como ESTADO de fila, sin tumbar la pantalla', async () => {
    const user = userEvent.setup();
    server.use(
      http.put(`${API_BASE}/users/me/sports/:sportProfileId/zones/:zoneId`, () =>
        HttpResponse.json(
          { errorCode: 'zone_not_found', errorMessage: 'La zona no existe.' },
          { status: 400 },
        ),
      ),
    );

    renderWithProviders(<IntensityZonesPanel />);
    // No se asume el valor de partida: el estado del mock es en memoria y el test
    // anterior ya guardó sobre él. Lo que se afirma es el COMPORTAMIENTO ante el 400.
    const editZ2 = await screen.findByRole('button', {
      name: /Editar rango · Frecuencia cardiaca · Z2/,
    });
    await user.click(editZ2);
    const lower = screen.getByRole('textbox', { name: /Desde · Frecuencia cardiaca · Z2/ });
    await user.clear(lower);
    await user.type(lower, '113');
    const upper = screen.getByRole('textbox', { name: /Hasta · Frecuencia cardiaca · Z2/ });
    await user.clear(upper);
    await user.type(upper, '140');
    await user.click(
      screen.getByRole('button', { name: /Aplicar rango · Frecuencia cardiaca · Z2/ }),
    );
    await user.click(screen.getByRole('button', { name: 'Guardar zonas' }));

    await waitFor(() =>
      expect(
        screen.getByText('Algunas zonas no se han podido guardar. Revisa las marcadas.'),
      ).toBeInTheDocument(),
    );
    // La tabla sigue en pie y el borrador no se pierde: se puede reintentar.
    expect(document.querySelectorAll('[data-zone-number]')).toHaveLength(5);
    expect(within(zoneRow(2)).getByText('113 – 140')).toBeInTheDocument();
  });
});
