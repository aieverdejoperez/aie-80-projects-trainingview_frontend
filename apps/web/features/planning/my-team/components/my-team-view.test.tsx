// La prueba vive DONDE SE VE (CLAUDE.md §3): el desplegable de Teams es una pantalla,
// no un contrato. Un test que sólo comprobara que `TeamTask` parsea seguiría verde con
// el panel sin renderizar, que es el modo de fallo que de verdad se paga.

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { TeamMemberChange } from '../api/contracts/member-activity.contract';
import type { TeamMember, TeamSeasonRef } from '../api/contracts/my-team.contract';
import { MyTeamView } from './my-team-view';
import type { MemberActivity, MyTeamViewProps } from './my-team-view-props';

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
    {
      id: 'marta-plan',
      kind: 'needs_plan',
      count: null,
      dueAtUtc: null,
      scope: seasonScope,
    },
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

/** Invitada que no ha entrado: su vacío NO es "falta el registro", es "no ha entrado". */
const pau: TeamMember = {
  id: 'tm-athlete-pau',
  name: 'Pau Vidal',
  role: 'athlete',
  status: 'invited',
  sports: ['triatlon'],
  sportLabels: ['Triatlón'],
  email: 'pau.vidal@trainingview.test',
  invitedAtUtc: '2026-08-06T09:00:00+00:00',
  expiresAtUtc: '2026-08-20T09:00:00+00:00',
  tasks: [],
};

/**
 * La MISMA invitada, con su tarea de aceptar — que es lo que el handler produce ahora.
 *
 * `pau` (arriba) llega con `tasks: []` a propósito: es el estado que producía el bug, y
 * los casos de abajo lo usan como CONTROL.
 */
const pauConTarea: TeamMember = {
  ...pau,
  tasks: [
    {
      id: 'tm-athlete-pau-accept',
      kind: 'accept_invite',
      count: null,
      dueAtUtc: '2026-08-20T09:00:00+00:00',
      scope: { kind: 'team', seasonId: null, seasonName: null },
    },
  ],
};

/** Asistente invitada: la que enseña el PERMISO antes de aceptar. */
const inesInvitada: TeamMember = {
  id: 'tm-assistant-ines',
  name: 'Inés Roca',
  role: 'assistant_coach',
  status: 'invited',
  sports: ['ciclismo'],
  sportLabels: ['Ciclismo'],
  permission: 'edit',
  coveredAthleteCount: null,
  email: 'ines.roca@trainingview.test',
  invitedAtUtc: '2026-08-06T09:00:00+00:00',
  expiresAtUtc: '2026-08-12T09:00:00+00:00',
  tasks: [
    {
      id: 'tm-assistant-ines-accept',
      kind: 'accept_invite',
      count: null,
      dueAtUtc: '2026-08-12T09:00:00+00:00',
      scope: {
        kind: 'season' as const,
        seasonId: SEASON.id,
        seasonName: SEASON.name,
      },
    },
  ],
};

/** Una escritura de esta temporada y una LECTURA que no cuelga de ninguna. */
const MARTA_ENTRIES: TeamMemberChange[] = [
  {
    id: 'act-1',
    actor: {
      personId: 'person-marta',
      name: 'Marta Ibáñez',
      avatarUrl: null,
      kind: 'athlete',
    },
    action: 'session.updated',
    resourceLabel: 'Fuerza de tren inferior · mar 21 jul',
    resourceHref: null,
    scope: seasonScope,
    atUtc: '2026-08-09T18:00:00+00:00',
  },
  {
    id: 'act-2',
    actor: {
      personId: 'person-siku',
      name: 'Siku',
      avatarUrl: null,
      kind: 'siku',
    },
    action: 'access.read',
    resourceLabel: 'Su peso y su sueño',
    resourceHref: null,
    scope: { kind: 'team', seasonId: null, seasonName: null },
    atUtc: '2026-08-08T07:00:00+00:00',
  },
];

function activity(over: Partial<MemberActivity> = {}): MemberActivity {
  return { entries: [], hasMore: false, loading: false, error: false, ...over };
}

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
    activityByMember: new Map<string, MemberActivity>(),
    onToggleMember: vi.fn(),
    onRetryActivity: vi.fn(),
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

    const marta = screen.getByRole('button', {
      name: 'Marta Ibáñez · 2 pendientes',
    });
    expect(marta).toHaveAttribute('aria-expanded', 'false');

    // CONTROL del test: quien no tiene nada NO dice un número, dice "Al día". Si el
    // galón se pintara siempre igual, la lista no ayudaría a elegir a quién abrir, y
    // quien escucha la pantalla no tendría ni el galón.
    expect(screen.getByRole('button', { name: 'Núria Camps · Al día' })).toBeInTheDocument();
  });

  it('cerrado NO enseña el panel; abierto enseña las tareas de ESTA temporada', () => {
    const { rerender } = render(<MyTeamView {...props()} />);
    expect(screen.queryByText('6 sesiones del plan sin completar')).not.toBeInTheDocument();

    rerender(<MyTeamView {...props({ expandedIds: new Set(['tm-athlete-marta']) })} />);

    expect(screen.getByRole('button', { name: /^Marta Ibáñez/ })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    // El título nombra la temporada REAL, no "esta temporada".
    expect(screen.getByText('Lo que le toca en Planning anual triatlón 2026')).toBeVisible();
    expect(screen.getByText('6 sesiones del plan sin completar')).toBeVisible();
    expect(screen.getByText('Sin nada programado por delante')).toBeVisible();
  });

  it('pulsar la tarjeta pide abrir ese miembro y no otro', () => {
    const onToggleMember = vi.fn();
    render(<MyTeamView {...props({ onToggleMember })} />);

    fireEvent.click(screen.getByRole('button', { name: /^Marta Ibáñez/ }));
    expect(onToggleMember).toHaveBeenCalledExactlyOnceWith('tm-athlete-marta');
  });

  // ── El encargo del diseñador, comprobado donde se ve ────────────────────────
  //
  // "que no lleve al apartado ese, y no solamente clicar en ese nombre pequeñito sino en
  // el grupo grande". Son dos afirmaciones y las dos se pueden refutar aquí.

  it('el disparador CUBRE la tarjeta entera y no es un enlace: despliega, no navega', () => {
    render(<MyTeamView {...props()} />);
    const trigger = screen.getByRole('button', { name: /^Marta Ibáñez/ });

    // 1. Es un botón, no un enlace. Un <a> se llevaría al usuario a otra pantalla, que es
    //    exactamente lo que el encargo pide que NO pase.
    expect(trigger.tagName).toBe('BUTTON');
    expect(trigger).not.toHaveAttribute('href');

    // 2. Cubre el bloque entero, no el texto del nombre. En jsdom no hay geometría que
    //    medir: lo que se afirma es la técnica que la produce —capa a `inset-0`—, que es
    //    lo único que distingue "toda la tarjeta" de "ese nombre pequeñito".
    expect(trigger.className).toMatch(/\babsolute\b/);
    expect(trigger.className).toMatch(/\binset-0\b/);
  });

  it('CONTROL de accesibilidad · el disparador NO envuelve a los botones de la tarjeta', () => {
    render(<MyTeamView {...props()} />);
    const trigger = screen.getByRole('button', { name: /^Marta Ibáñez/ });

    // Un control dentro de otro no es alcanzable con el tabulador ni anunciable por un
    // lector. Si alguien "simplificara" esto envolviendo la tarjeta en un <button>, este
    // test se pone rojo: los enlaces quedarían DENTRO del disparador.
    const links = screen.getAllByRole('link', {
      name: /Mensaje|Ver calendario/,
    });
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) expect(trigger).not.toContainElement(link);

    // Y siguen siendo controles de verdad, no adorno: quitar a alguien sigue teniendo su
    // propio botón, alcanzable por separado.
    expect(screen.getAllByRole('button', { name: 'Quitar' }).length).toBeGreaterThan(0);
  });

  it('la cabecera de sección se pulsa ENTERA: el recuento también es disparador', () => {
    render(<MyTeamView {...props()} />);
    // El botón de la sección incluye el título, el número y el recuento de trabajo: si
    // el disparador volviera a ser sólo el chevrón, este nombre accesible no casaría.
    const section = screen.getByRole('button', {
      name: /Atletas\s+2\s+1 con trabajo pendiente/,
    });
    expect(section).toHaveAttribute('aria-expanded', 'true');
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
      <MyTeamView
        {...props({
          season: null,
          expandedIds: new Set(['tm-assistant-guillem']),
        })}
      />,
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

// ─────────────────────────────────────────────────────────────────────────────
// QUÉ HA HECHO CADA UNO — el registro dentro del desplegable
// ─────────────────────────────────────────────────────────────────────────────

describe('MyTeamView · el registro de actividad de cada miembro', () => {
  it('desplegado, enseña QUÉ hizo, SOBRE QUÉ y CUÁNDO', () => {
    render(
      <MyTeamView
        {...props({
          expandedIds: new Set(['tm-athlete-marta']),
          activityByMember: new Map([
            ['tm-athlete-marta', activity({ entries: MARTA_ENTRIES, hasMore: true })],
          ]),
        })}
      />,
    );

    expect(screen.getByText('Qué ha hecho')).toBeVisible();
    // No un contador: qué hizo y sobre qué cosa concreta.
    expect(screen.getByText('Cambió')).toBeVisible();
    expect(screen.getByText('Fuerza de tren inferior · mar 21 jul')).toBeVisible();
    // Y de qué temporada es cada entrada, por su nombre real, junto a cuándo fue.
    expect(screen.getByText(/^Planning anual triatlón 2026 · /)).toBeVisible();
    // Hay más de lo que cabe, y se dice.
    expect(screen.getByText('Se enseñan las 2 últimas. Hay más.')).toBeVisible();
  });

  it('la LECTURA se distingue de una escritura, y dice que no es de esta temporada', () => {
    render(
      <MyTeamView
        {...props({
          expandedIds: new Set(['tm-athlete-marta']),
          activityByMember: new Map([['tm-athlete-marta', activity({ entries: MARTA_ENTRIES })]]),
        })}
      />,
    );

    expect(screen.getByText('Miró')).toBeVisible();
    expect(screen.getByText('Lectura')).toBeVisible();
    // La entrada que no cuelga de la temporada lo dice: si se callara, bajo el título de
    // una temporada se leería como suya.
    // Y quien la hizo NO fue la persona: el asistente actuó por ella. Las tres cosas
    // —ámbito, cuándo y por quién— viajan en la misma línea de la entrada.
    expect(
      screen.getByText(/^Fuera de esta temporada · .* · Lo hizo el asistente, no esta persona$/),
    ).toBeVisible();

    // CONTROL: la escritura NO lleva la chapa de lectura. Si la llevaran las dos, la
    // marca no distinguiría nada.
    expect(screen.getAllByText('Lectura')).toHaveLength(1);
  });

  it('sin entradas dice que falta el REGISTRO, no que no haya hecho nada', () => {
    render(
      <MyTeamView
        {...props({
          expandedIds: new Set(['tm-athlete-nuria']),
          activityByMember: new Map([['tm-athlete-nuria', activity()]]),
        })}
      />,
    );

    expect(screen.getByText('Aquí no falta actividad: falta el registro')).toBeVisible();
    expect(screen.getByText(/No significa que Núria Camps no haya hecho nada/)).toBeVisible();
  });

  it('CONTROL · a quien no ha aceptado la invitación SÍ se le puede decir por qué', () => {
    render(
      <MyTeamView
        {...props({
          members: [pau],
          expandedIds: new Set(['tm-athlete-pau']),
          activityByMember: new Map([['tm-athlete-pau', activity()]]),
        })}
      />,
    );

    // Aquí hay productor —su propio `status`—, así que el vacío se explica de verdad y
    // NO se excusa con el hueco del backend. Si las dos ramas dijeran lo mismo, la
    // distinción no existiría.
    expect(screen.getByText('Todavía no ha entrado')).toBeVisible();
    expect(
      screen.queryByText('Aquí no falta actividad: falta el registro'),
    ).not.toBeInTheDocument();
  });

  it('un error del registro es un ESTADO con salida, no una pantalla rota', () => {
    const onRetryActivity = vi.fn();
    render(
      <MyTeamView
        {...props({
          onRetryActivity,
          expandedIds: new Set(['tm-athlete-marta']),
          activityByMember: new Map([['tm-athlete-marta', activity({ error: true })]]),
        })}
      />,
    );

    expect(
      screen.getByText('No se pudo cargar lo que ha hecho. Reintenta en unos segundos.'),
    ).toBeVisible();
    // El resto de la tarjeta sigue en pie: lo que le toca no depende del registro.
    expect(screen.getByText('6 sesiones del plan sin completar')).toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(onRetryActivity).toHaveBeenCalledExactlyOnceWith('tm-athlete-marta');
  });
});

// ─── Invitaciones pendientes ─────────────────────────────────────────────────
//
// POR QUÉ ESTE BLOQUE
//
// En `/my-team` una invitación sin aceptar ponía **«Al día»** al lado del nombre. La causa
// estaba en el handler —`derivedTasks` devolvía `[]` sin temporada, y `/my-team` es una
// ruta transversal que nunca manda `?season`— pero el síntoma se ve AQUÍ, en la pantalla,
// y por eso la prueba vive aquí y no en el contrato: un test de handler habría pasado en
// verde con la pantalla mintiendo.
//
// Y la fila estaba a medias: los deportes, el permiso y el ámbito están en el contrato
// desde siempre, se eligen al invitar, y luego no se veían hasta que la persona aceptaba.

describe('MyTeamView · la fila de una invitación pendiente', () => {
  it('NO dice «Al día» de quien no ha entrado: dice lo que le queda', () => {
    render(<MyTeamView {...props({ members: [pauConTarea] })} />);

    const fila = screen.getByRole('button', { name: /Pau Vidal/i });
    expect(fila.getAttribute('aria-label')).not.toMatch(/al día/i);
    expect(fila.getAttribute('aria-label')).toMatch(/1 pendiente/i);
  });

  it('CONTROL · con la lista de tareas vacía SÍ decía «Al día» — el fallo, reproducido', () => {
    // Éste es el estado exacto que producía el handler antes del arreglo. Si alguien
    // vuelve a atar `accept_invite` a que exista temporada, el caso de arriba se pone
    // rojo y éste sigue verde: los dos juntos dicen cuál de los dos mundos es.
    render(<MyTeamView {...props({ members: [pau] })} />);

    const fila = screen.getByRole('button', { name: /Pau Vidal/i });
    expect(fila.getAttribute('aria-label')).toMatch(/al día/i);
  });

  it('enseña los DEPORTES, que estaban en el contrato y no se pintaban', () => {
    const { container } = render(<MyTeamView {...props({ members: [pauConTarea] })} />);
    expect(container.textContent).toContain('Triatlón');
  });

  it('enseña el PERMISO de una asistente invitada', () => {
    const { container } = render(<MyTeamView {...props({ members: [inesInvitada] })} />);
    // «Edita el plan» es lo que ya pintan las filas de asistente ACTIVA; la invitada
    // no lo pintaba, así que el mismo dato se veía o no según hubiera aceptado.
    expect(container.textContent).toMatch(/edita el plan/i);
  });

  it('enseña el ÁMBITO: a todo el equipo o a una temporada concreta', () => {
    const { container: equipo } = render(<MyTeamView {...props({ members: [pauConTarea] })} />);
    expect(equipo.textContent).toMatch(/a todo el equipo/i);

    const { container: temporada } = render(<MyTeamView {...props({ members: [inesInvitada] })} />);
    expect(temporada.textContent).toContain(SEASON.name);
  });

  it('la caducidad urgente se distingue por algo MÁS que el color', () => {
    // Con `now` en el 11 de agosto, Inés caduca el 12 (urgente) y Pau el 20 (no).
    // El chip urgente lleva fondo propio; el normal, el gris de siempre. Se compara la
    // CLASE, no el color calculado: en jsdom no hay cascada real.
    const { container: urgente } = render(<MyTeamView {...props({ members: [inesInvitada] })} />);
    const { container: tranquilo } = render(<MyTeamView {...props({ members: [pauConTarea] })} />);

    const chip = (root: HTMLElement) =>
      Array.from(root.querySelectorAll('span')).find((e) => /Caduca/i.test(e.textContent ?? ''));

    expect(chip(urgente)?.className).toMatch(/danger/);
    expect(chip(tranquilo)?.className).not.toMatch(/danger/);
  });

  it('el resultado del reenvío se DICE, y sólo en la fila que lo produjo', () => {
    // Antes no se decía nada: el botón giraba, volvía a su sitio y ya. Ni al fallar.
    render(
      <MyTeamView
        {...props({
          members: [pauConTarea, inesInvitada],
          reenvio: { memberId: pauConTarea.id, estado: 'error' },
        })}
      />,
    );

    const aviso = screen.getByRole('status');
    expect(aviso.textContent).toMatch(/no se ha podido reenviar/i);
    // Y una sola vez: con dos invitaciones en pantalla, un aviso global no diría a
    // cuál de las dos se refiere.
    expect(screen.getAllByRole('status')).toHaveLength(1);
  });

  it('CONTROL · sin reenvío no hay ningún aviso', () => {
    render(<MyTeamView {...props({ members: [pauConTarea] })} />);
    expect(screen.queryByRole('status')).toBeNull();
  });
});
