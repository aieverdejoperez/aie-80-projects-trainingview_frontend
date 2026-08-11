// La prueba vive DONDE SE VE (CLAUDE.md §3): el desplegable de Teams es una pantalla,
// no un contrato. Un test que sólo comprobara que `TeamTask` parsea seguiría verde con
// el panel sin renderizar, que es el modo de fallo que de verdad se paga.

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { TeamMember, TeamSeasonRef } from '../api/contracts/my-team.contract';
import { MyTeamView } from './my-team-view';
import type { MyTeamViewProps } from './my-team-view-props';

vi.mock('@/lib/i18n/provider', () => ({
  useDict: (dictionaries: Record<string, unknown>) => dictionaries.es,
}));

const SEASON: TeamSeasonRef = {
  id: 'season-triatlon-2026',
  slug: 'planning-anual-triatlon-2026-ample1',
  name: 'Planning anual triatlón 2026',
};

const seasonScope = {
  kind: 'season' as const,
  seasonId: SEASON.id,
  seasonName: SEASON.name,
};

/** Atleta CON trabajo: dos tareas, una contada y otra no. */
const marta: TeamMember = {
  id: 'tm-athlete-marta',
  name: 'Marta Ibáñez',
  role: 'athlete',
  status: 'active',
  sports: ['running'],
  sportLabels: ['Running'],
  compliance: { completed: 9, planned: 24, windowDays: 28 },
  nextSession: null,
  tasks: [
    {
      id: 'marta-sessions',
      kind: 'complete_sessions',
      count: 6,
      dueAtUtc: null,
      scope: seasonScope,
    },
    { id: 'marta-plan', kind: 'needs_plan', count: null, dueAtUtc: null, scope: seasonScope },
  ],
};

/** Atleta SIN trabajo: el caso "al día", que también tiene que poder abrirse. */
const nuria: TeamMember = {
  id: 'tm-athlete-nuria',
  name: 'Núria Camps',
  role: 'athlete',
  status: 'active',
  sports: ['triatlon'],
  sportLabels: ['Triatlón'],
  compliance: { completed: 24, planned: 26, windowDays: 28 },
  nextSession: null,
  tasks: [],
};

/** Asistente con una tarea de ÁMBITO EQUIPO: la que no es de esta temporada. */
const guillem: TeamMember = {
  id: 'tm-assistant-guillem',
  name: 'Guillem Roig',
  role: 'assistant_coach',
  status: 'active',
  sports: ['ciclismo'],
  sportLabels: ['Ciclismo'],
  permission: 'view',
  coveredAthleteCount: 2,
  tasks: [
    {
      id: 'guillem-access',
      kind: 'needs_plan_access',
      count: null,
      dueAtUtc: null,
      scope: { kind: 'team', seasonId: null, seasonName: null },
    },
  ],
};

function props(over: Partial<MyTeamViewProps> = {}): MyTeamViewProps {
  return {
    members: [marta, nuria, guillem],
    teamName: 'Equipo Endurance Pro',
    season: SEASON,
    loading: false,
    error: false,
    now: new Date('2026-08-11T09:00:00Z'),
    messagesHref: '/es/messages',
    calendarHref: '/es/season/x/calendar',
    pendingId: null,
    expandedIds: new Set<string>(),
    onToggleMember: vi.fn(),
    onRetry: vi.fn(),
    onInvite: vi.fn(),
    onResendInvite: vi.fn(),
    onOpenPermissions: vi.fn(),
    onRemove: vi.fn(),
    ...over,
  };
}

describe('MyTeamView · el desplegable de trabajo por temporada', () => {
  it('cada miembro es un disparador cerrado que dice cuánto le queda', () => {
    render(<MyTeamView {...props()} />);

    const marta = screen.getByRole('button', { name: /Marta Ibáñez/ });
    expect(marta).toHaveAttribute('aria-expanded', 'false');
    expect(marta).toHaveTextContent('2 pendientes');

    // CONTROL del test: quien no tiene nada NO dice un número, dice "Al día". Si el
    // galón se pintara siempre igual, la lista no ayudaría a elegir a quién abrir.
    expect(screen.getByRole('button', { name: /Núria Camps/ })).toHaveTextContent('Al día');
  });

  it('cerrado NO enseña el panel; abierto enseña las tareas de ESTA temporada', () => {
    const { rerender } = render(<MyTeamView {...props()} />);
    expect(screen.queryByText('6 sesiones del plan sin completar')).not.toBeInTheDocument();

    rerender(<MyTeamView {...props({ expandedIds: new Set(['tm-athlete-marta']) })} />);

    expect(screen.getByRole('button', { name: /Marta Ibáñez/ })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    // El título nombra la temporada REAL, no "esta temporada".
    expect(screen.getByText('Lo que le toca en Planning anual triatlón 2026')).toBeVisible();
    expect(screen.getByText('6 sesiones del plan sin completar')).toBeVisible();
    expect(screen.getByText('Sin nada programado por delante')).toBeVisible();
  });

  it('pulsar el nombre pide abrir ese miembro y no otro', () => {
    const onToggleMember = vi.fn();
    render(<MyTeamView {...props({ onToggleMember })} />);

    fireEvent.click(screen.getByRole('button', { name: /Marta Ibáñez/ }));
    expect(onToggleMember).toHaveBeenCalledExactlyOnceWith('tm-athlete-marta');
  });

  it('el panel de quien no tiene nada lo DICE en vez de salir vacío', () => {
    render(<MyTeamView {...props({ expandedIds: new Set(['tm-athlete-nuria']) })} />);
    expect(screen.getByText('Nada pendiente por aquí.')).toBeVisible();
  });

  // Éste es el que impide repetir el error de R014: una tarea que vale para todo el
  // equipo NO puede leerse como si fuera de la temporada que estás mirando.
  it('marca la tarea que NO es de esta temporada', () => {
    render(<MyTeamView {...props({ expandedIds: new Set(['tm-assistant-guillem']) })} />);
    expect(screen.getByText('Sólo puede leer el plan')).toBeVisible();
    expect(screen.getByText('Todo el equipo')).toBeVisible();

    // CONTROL: las tareas de temporada NO llevan esa etiqueta.
    expect(screen.getAllByText('Todo el equipo')).toHaveLength(1);
  });

  it('sin temporada resuelta no afirma nada "de esta temporada"', () => {
    render(
      <MyTeamView {...props({ season: null, expandedIds: new Set(['tm-assistant-guillem']) })} />,
    );
    expect(screen.getByText('Lo que le toca ahora')).toBeVisible();
    expect(screen.queryByText(/Lo que le toca en /)).not.toBeInTheDocument();
  });

  it('la cabecera de sección dice cuánta gente lleva trabajo y se puede plegar', () => {
    render(<MyTeamView {...props()} />);

    // Dos secciones lo llevan (Marta entre los atletas, Guillem entre los asistentes)
    // y la de Staff no aparece: la línea sólo sale cuando ahí dentro queda algo.
    expect(screen.getAllByText('1 con trabajo pendiente')).toHaveLength(2);

    const section = screen.getByRole('button', { name: /Atletas/ });
    expect(section).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(section);
    expect(section).toHaveAttribute('aria-expanded', 'false');
    // Plegada, la gente desaparece de verdad (no sólo el chevrón cambia de lado).
    expect(screen.queryByRole('button', { name: /Marta Ibáñez/ })).not.toBeInTheDocument();
  });
});
