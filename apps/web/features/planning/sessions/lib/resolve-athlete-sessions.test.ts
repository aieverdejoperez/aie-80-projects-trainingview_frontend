// Tests de la RESOLUCIÓN del calendario de un atleta.
//
// Es la pieza que decide qué entrena cada persona: un fallo aquí no rompe la pantalla,
// da un entrenamiento equivocado y nadie se entera. Por eso se prueban los cinco casos
// del modelo (sin grupo · con grupo · sobrescrita · excluida · divergente) y también los
// bordes que en producción aparecen solos: la sobrescritura huérfana, el atleta que se
// va del grupo y el que está en dos grupos a la vez.

import { describe, expect, it } from 'vitest';
import type { SessionException } from '../api/contracts/session-scope.contract';
import {
  type ScopedSessionRecord,
  type TrainingGroupMembership,
  listGroupSessionDeviations,
  resolveAthleteSessions,
  resolveGroupSessions,
} from './resolve-athlete-sessions';

const ANA = 'ath-ana-serrano';
const JAVIER = 'ath-javier-martinez';

const GROUPS: TrainingGroupMembership[] = [
  { groupId: 'grp-tri', groupName: 'Triatlón Élite', memberIds: [ANA, JAVIER] },
  { groupId: 'grp-nat', groupName: 'Natación Máster', memberIds: [ANA] },
  {
    groupId: 'grp-otro',
    groupName: 'Trail Pirineos',
    memberIds: ['ath-diego-torres'],
  },
];

function personal(
  id: string,
  athleteId: string,
  overrides: Partial<ScopedSessionRecord> = {},
): ScopedSessionRecord {
  return {
    id,
    scope: { kind: 'athlete', athleteId },
    date: '2026-08-10',
    time: '07:00',
    overrideOf: null,
    overrideBaseVersion: null,
    version: 1,
    ...overrides,
  };
}

function grupal(
  id: string,
  groupId: string,
  overrides: Partial<ScopedSessionRecord> = {},
): ScopedSessionRecord {
  return {
    id,
    scope: { kind: 'group', groupId },
    date: '2026-08-11',
    time: '18:00',
    overrideOf: null,
    overrideBaseVersion: null,
    version: 1,
    ...overrides,
  };
}

function resolve(
  personalSessions: ScopedSessionRecord[],
  groupSessions: ScopedSessionRecord[],
  exceptions: SessionException[] = [],
  athleteId = ANA,
) {
  return resolveAthleteSessions({
    athleteId,
    personalSessions,
    groupSessions,
    groups: GROUPS,
    exceptions,
  });
}

describe('resolveAthleteSessions', () => {
  it('sin grupos: devuelve sólo sus personales, y ninguna de otro atleta', () => {
    const resolved = resolve([personal('p1', ANA), personal('p2', JAVIER)], []);

    expect(resolved.map((s) => s.id)).toEqual(['p1']);
    expect(resolved[0]?.origin).toEqual({ kind: 'personal' });
    expect(resolved[0]?.overrideOf).toBeNull();
    expect(resolved[0]?.divergedFromGroup).toBe(false);
  });

  it('hereda las sesiones de los grupos a los que pertenece, con el NOMBRE del grupo', () => {
    const resolved = resolve([personal('p1', ANA)], [grupal('g1', 'grp-tri')]);

    expect(resolved.map((s) => s.id)).toEqual(['p1', 'g1']);
    expect(resolved[1]?.origin).toEqual({
      kind: 'group',
      groupId: 'grp-tri',
      groupName: 'Triatlón Élite',
    });
    // El ámbito propio sigue siendo el grupo: editarla ahí les cambia a todos.
    expect(resolved[1]?.scope).toEqual({ kind: 'group', groupId: 'grp-tri' });
  });

  it('NO hereda las de grupos ajenos', () => {
    const resolved = resolve([], [grupal('g-ajena', 'grp-otro')]);
    expect(resolved).toEqual([]);
  });

  it('acumula las de TODOS sus grupos cuando está en varios', () => {
    const resolved = resolve(
      [],
      [
        grupal('g-tri', 'grp-tri', { time: '08:00' }),
        grupal('g-nat', 'grp-nat', { time: '20:00' }),
      ],
    );
    expect(resolved.map((s) => s.id)).toEqual(['g-tri', 'g-nat']);
  });

  describe('sobrescritura', () => {
    const base = grupal('g1', 'grp-tri', { version: 3 });
    const override = personal('o1', ANA, {
      overrideOf: 'g1',
      overrideBaseVersion: 3,
      date: '2026-08-11',
      time: '19:30',
    });

    it('la personal TAPA a la de grupo: sale una sola fila, la suya', () => {
      const resolved = resolve([override], [base]);
      expect(resolved.map((s) => s.id)).toEqual(['o1']);
    });

    it('la fila que sale conserva la PROCEDENCIA del grupo y apunta a la original', () => {
      const [row] = resolve([override], [base]);
      expect(row?.origin).toEqual({
        kind: 'group',
        groupId: 'grp-tri',
        groupName: 'Triatlón Élite',
      });
      expect(row?.overrideOf).toBe('g1');
      expect(row?.scope).toEqual({ kind: 'athlete', athleteId: ANA });
    });

    it('a los DEMÁS miembros no les cambia nada: siguen viendo la del grupo', () => {
      const resolved = resolve([override], [base], [], JAVIER);
      expect(resolved.map((s) => s.id)).toEqual(['g1']);
      expect(resolved[0]?.overrideOf).toBeNull();
    });

    it('sin divergencia mientras la de grupo no se toque', () => {
      const [row] = resolve([override], [base]);
      expect(row?.divergedFromGroup).toBe(false);
    });
  });

  describe('divergencia', () => {
    it('marca divergente cuando la de grupo cambió DESPUÉS de sobrescribirla', () => {
      const base = grupal('g1', 'grp-tri', { version: 4 }); // el coach la editó
      const override = personal('o1', ANA, {
        overrideOf: 'g1',
        overrideBaseVersion: 3,
      });

      const [row] = resolve([override], [base]);
      expect(row?.divergedFromGroup).toBe(true);
      // Y NO se pisa la del atleta: sigue siendo la suya la que sale.
      expect(row?.id).toBe('o1');
    });

    it('no marca divergente a quien no tiene sobrescritura', () => {
      const resolved = resolve([], [grupal('g1', 'grp-tri', { version: 9 })]);
      expect(resolved[0]?.divergedFromGroup).toBe(false);
    });
  });

  describe('exclusión', () => {
    const base = grupal('g1', 'grp-tri');
    const excluded: SessionException[] = [{ athleteId: ANA, sessionId: 'g1', kind: 'removed' }];

    it('la quita del calendario del atleta que la excluyó', () => {
      expect(resolve([], [base], excluded)).toEqual([]);
    });

    it('la del grupo sigue viva para el resto', () => {
      const resolved = resolve([], [base], excluded, JAVIER);
      expect(resolved.map((s) => s.id)).toEqual(['g1']);
    });

    it('la excepción de OTRO atleta no afecta a este', () => {
      const otra: SessionException[] = [{ athleteId: JAVIER, sessionId: 'g1', kind: 'removed' }];
      expect(resolve([], [base], otra).map((s) => s.id)).toEqual(['g1']);
    });
  });

  describe('bordes que aparecen solos en producción', () => {
    it('sobrescritura HUÉRFANA (borraron la de grupo): se degrada a personal, no se pierde', () => {
      const override = personal('o1', ANA, {
        overrideOf: 'g-borrada',
        overrideBaseVersion: 2,
      });
      const [row] = resolve([override], []);

      expect(row?.id).toBe('o1');
      expect(row?.origin).toEqual({ kind: 'personal' });
      expect(row?.divergedFromGroup).toBe(false);
      // El puntero se conserva tal cual está guardado: el resolver no reescribe el registro.
      expect(row?.overrideOf).toBe('g-borrada');
    });

    it('si el atleta SALE del grupo, su sobrescritura se queda como sesión personal', () => {
      const base = grupal('g1', 'grp-otro'); // grupo del que Ana no es miembro
      const override = personal('o1', ANA, {
        overrideOf: 'g1',
        overrideBaseVersion: 1,
      });

      const [row] = resolve([override], [base]);
      expect(row?.origin).toEqual({ kind: 'personal' });
      expect(resolve([override], [base])).toHaveLength(1);
    });

    it('ordena por fecha, hora e id: el resultado no depende del orden de entrada', () => {
      const a = personal('p-tarde', ANA, { date: '2026-08-12', time: '19:00' });
      const b = personal('p-pronto', ANA, {
        date: '2026-08-10',
        time: '06:00',
      });
      const c = grupal('g-medio', 'grp-tri', {
        date: '2026-08-11',
        time: '18:00',
      });

      expect(resolve([a, b], [c]).map((s) => s.id)).toEqual(['p-pronto', 'g-medio', 'p-tarde']);
      expect(resolve([b, a], [c]).map((s) => s.id)).toEqual(['p-pronto', 'g-medio', 'p-tarde']);
    });

    it('es pura: no muta las entradas', () => {
      const base = grupal('g1', 'grp-tri');
      const snapshot = JSON.stringify(base);
      resolve([], [base]);
      expect(JSON.stringify(base)).toBe(snapshot);
    });
  });
});

describe('resolveGroupSessions', () => {
  it('devuelve SÓLO las de ámbito grupo de ese grupo, con su procedencia', () => {
    const rows = resolveGroupSessions(
      'grp-tri',
      [grupal('g1', 'grp-tri'), grupal('g2', 'grp-nat')],
      GROUPS,
    );

    expect(rows.map((s) => s.id)).toEqual(['g1']);
    expect(rows[0]?.origin).toEqual({
      kind: 'group',
      groupId: 'grp-tri',
      groupName: 'Triatlón Élite',
    });
    expect(rows[0]?.overrideOf).toBeNull();
    expect(rows[0]?.divergedFromGroup).toBe(false);
  });

  it('no se inventa nada con un grupo desconocido: lista vacía', () => {
    expect(resolveGroupSessions('grp-fantasma', [grupal('g1', 'grp-tri')], GROUPS)).toEqual([]);
  });
});

describe('listGroupSessionDeviations', () => {
  it('dice quién se ha salido del guion del grupo, y por qué vía', () => {
    const deviations = listGroupSessionDeviations(
      'g1',
      [personal('o1', ANA, { overrideOf: 'g1', overrideBaseVersion: 1 }), personal('p2', JAVIER)],
      [{ athleteId: JAVIER, sessionId: 'g1', kind: 'removed' }],
    );

    expect(deviations).toEqual({ overriddenBy: [ANA], removedBy: [JAVIER] });
  });
});
