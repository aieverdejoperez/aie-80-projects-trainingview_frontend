// Mover una sesión en el planificador — semana y mes son la MISMA verdad.
//
// El fallo que cubren estos tests: mover una tarjeta en la vista de SEMANA sólo cambiaba su
// día de la rejilla (un mapa id→índice de día) sin tocar la fecha ni avisar al backend. Al
// pasar a la vista de MES la sesión seguía en su casilla de siempre y al recargar volvía a
// su sitio: el arrastre no movía nada de verdad.

import { WeeklyPlannerContainer } from '@/features/planning/sessions/components/weekly-planner-container';
import { fireEvent, renderWithProviders, screen, within } from '@/tests/shared/render';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const patchSession = vi.fn();

vi.mock('@/features/planning/sessions/api/queries', () => ({
  useUpdateSessionMutation: () => ({ mutate: patchSession }),
  useDeleteSessionMutation: () => ({ mutate: vi.fn() }),
}));

/** Mismo lunes que calcula el container: el de la semana en curso. */
function weekMonday(): Date {
  const d = new Date();
  const day = d.getDay();
  const monday = new Date(d.setDate(d.getDate() - day + (day === 0 ? -6 : 1)));
  monday.setHours(0, 0, 0, 0);
  return monday;
}

function isoOfDay(dayIndex: number): string {
  const d = weekMonday();
  d.setDate(d.getDate() + dayIndex);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const MIERCOLES = 2;
const VIERNES = 4;

// Fila RESUELTA del listado: el ámbito y la procedencia van con el dato
// (features/planning/sessions/api/contracts/session-scope.contract.ts). Aquí es una
// sesión personal corriente: mover la suya no tiene nada que ver con el grupo.
const session = {
  id: 'sess-1',
  scope: { kind: 'athlete' as const, athleteId: 'ath-1' },
  origin: { kind: 'personal' as const },
  overrideOf: null,
  divergedFromGroup: false,
  seasonId: 'sea-1',
  date: isoOfDay(MIERCOLES),
  time: '09:00',
  sportId: 'running',
  title: 'Rodaje suave',
  status: 'draft' as const,
  durationMin: 60,
  blockCount: 1,
};

/** Suelta la sesión en la columna/celda indicada (payload real del arrastre). */
function dropSessionOn(zone: Element) {
  fireEvent.drop(zone, {
    dataTransfer: {
      getData: (format: string) =>
        format === 'application/json'
          ? JSON.stringify({
              type: 'move-session',
              session: { id: session.id },
            })
          : '',
    },
  });
}

/** Columna de la semana (0=lunes) o celda del mes: las dos son zonas de soltar. */
function dayZone(index: number): HTMLElement {
  const zone = document.querySelectorAll('[data-planner-dayzone="true"]')[index];
  if (!zone) throw new Error(`No hay zona de día en el índice ${index}`);
  return zone as HTMLElement;
}

/** Celda del mes que rotula ese número de día. */
function monthCellForDay(dayNumber: number): HTMLElement {
  const cell = screen
    .getAllByText(String(dayNumber))
    .map((label) => label.closest('[data-planner-dayzone="true"]'))
    .find(Boolean);
  if (!cell) throw new Error(`No hay celda de mes para el día ${dayNumber}`);
  return cell as HTMLElement;
}

describe('WeeklyPlanner · mover una sesión', () => {
  beforeEach(() => patchSession.mockClear());

  it('soltarla en otro día de la semana manda la FECHA nueva al backend', () => {
    renderWithProviders(<WeeklyPlannerContainer sessions={[session]} />);

    dropSessionOn(dayZone(VIERNES));

    expect(patchSession).toHaveBeenCalledTimes(1);
    expect(patchSession.mock.calls[0]?.[0]).toEqual({
      id: session.id,
      body: { date: isoOfDay(VIERNES) },
    });
  });

  it('lo movido en la semana aparece ya en su fecha nueva al pasar a la vista de mes', () => {
    renderWithProviders(<WeeklyPlannerContainer sessions={[session]} />);

    dropSessionOn(dayZone(VIERNES));
    fireEvent.click(screen.getByRole('tab', { name: /Mes/ }));

    // En el mes cada sesión cae en la celda de su fecha: la del viernes, no la del miércoles.
    const viernes = Number(isoOfDay(VIERNES).slice(8));
    const miercoles = Number(isoOfDay(MIERCOLES).slice(8));
    const celdaConSesion = screen
      .getByText('Rodaje suave')
      .closest('[data-planner-dayzone="true"]');

    expect(celdaConSesion).not.toBeNull();
    expect(within(celdaConSesion as HTMLElement).getByText(String(viernes))).toBeDefined();
    expect(within(celdaConSesion as HTMLElement).queryByText(String(miercoles))).toBeNull();
  });

  it('y al revés: moverla en el mes también manda la fecha de esa celda', () => {
    renderWithProviders(<WeeklyPlannerContainer sessions={[session]} />);

    fireEvent.click(screen.getByRole('tab', { name: /Mes/ }));
    const destino = isoOfDay(VIERNES);
    dropSessionOn(monthCellForDay(Number(destino.slice(8))));

    expect(patchSession.mock.calls[0]?.[0]).toEqual({
      id: session.id,
      body: { date: destino },
    });
  });

  it('soltarla donde ya estaba no llama al backend', () => {
    renderWithProviders(<WeeklyPlannerContainer sessions={[session]} />);

    dropSessionOn(dayZone(MIERCOLES));

    expect(patchSession).not.toHaveBeenCalled();
  });
});
