// Test de MOCKS — invitar a un deportista (POST athletes/invitations).
//
// El mock ES la spec: fija los cuatro rechazos y la forma de la respuesta, que es lo que el
// backend tendrá que cumplir. Y cubre lo que la pantalla necesita para contar cada caso por
// separado — un "algo ha ido mal" común deja al entrenador reintentando lo mismo.
//
// Import dinámico tras fijar la env var: handler y cliente resuelven su URL base al cargar.

import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

type Contract = typeof import('../contracts/athlete-invitations.contract');

let server: ReturnType<typeof setupServer>;
let contract: Contract;

beforeAll(async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = 'http://localhost/api/v1';
  const { athletesHandlers } = await import('../../mocks');
  contract = await import('../contracts/athlete-invitations.contract');
  server = setupServer(...athletesHandlers);
  server.listen({ onUnhandledRequest: 'error' });
});

afterEach(() => server.resetHandlers());
afterAll(() => {
  server.close();
  process.env.NEXT_PUBLIC_API_BASE_URL = undefined;
});

const A_ENTRENAR = { kind: 'coaching', groupId: null } as const;

describe('mock invitaciones · POST athletes/invitations', () => {
  it('devuelve la invitación con forma de solicitud ENVIADA y pendiente', async () => {
    const invitacion = await contract.sendAthleteInvitation({
      identifier: 'laura.pons@club.es',
      target: A_ENTRENAR,
      message: 'Te espero el martes',
    });
    expect(invitacion.status).toBe('pending');
    expect(invitacion.target.kind).toBe('coaching');
    expect(invitacion.message).toBe('Te espero el martes');
    // El nombre se deriva del identificador: sin él, la lista de enviadas saldría vacía.
    expect(invitacion.name).toBe('Laura Pons');
  });

  it('a un grupo, la invitación lleva el grupo resuelto', async () => {
    const invitacion = await contract.sendAthleteInvitation({
      identifier: 'nuevo.socio@club.es',
      target: { kind: 'group', groupId: 'grp-running-madrid' },
      message: null,
    });
    expect(invitacion.target.kind).toBe('group');
    expect(invitacion.target.groupId).toBe('grp-running-madrid');
    expect(invitacion.target.groupName).toBeTruthy();
  });

  /** Los cuatro rechazos, cada uno con su código: son cuatro salidas distintas. */
  it('rechaza a quien ya entrena contigo', async () => {
    await expect(
      contract.sendAthleteInvitation({
        identifier: '@ana_swim',
        target: A_ENTRENAR,
        message: null,
      }),
    ).rejects.toMatchObject({ code: 'already_member' });
  });

  it('rechaza invitarse a uno mismo', async () => {
    await expect(
      contract.sendAthleteInvitation({
        identifier: '@coach',
        target: A_ENTRENAR,
        message: null,
      }),
    ).rejects.toMatchObject({ code: 'self' });
  });

  it('rechaza un identificador que no parece de nadie', async () => {
    await expect(
      contract.sendAthleteInvitation({
        identifier: 'xyz',
        target: A_ENTRENAR,
        message: null,
      }),
    ).rejects.toMatchObject({ code: 'not_found' });
  });

  /**
   * El contrato exige el grupo cuando el destino es un grupo. Se valida ANTES de salir a
   * la red: mandar una invitación "a un grupo" sin grupo es un 422 asegurado.
   */
  it('no deja mandar una invitación a un grupo sin grupo', async () => {
    await expect(
      contract.sendAthleteInvitation({
        identifier: 'alguien@club.es',
        target: { kind: 'group', groupId: null },
        message: null,
      }),
    ).rejects.toThrow();
  });
});
