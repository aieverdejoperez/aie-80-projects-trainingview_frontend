// Tests de contrato — invitaciones recibidas.
// FRONTEND-FIRST: el fixture `received-invitations.json` ES la spec. Sin backend todavía,
// así que lo que se prueba es golden + strict + las dos reglas que sostienen la pantalla:
// la DIRECCIÓN de los ámbitos y que la caducidad sea `null` y nunca ausente.

import { describe, expect, it } from 'vitest';

import receivedFx from '../mocks/fixtures/received-invitations.json';
import {
  InvitationDecisionResultSchema,
  ReceivedInvitationSchema,
  ReceivedInvitationsResponseSchema,
  scopeDirection,
} from './received-invitations.contract';

/** El fixture lleva `token` (llave del enlace) y `_doc`, que NO viajan al cliente. */
function fixtureAsResponse() {
  return {
    invitations: receivedFx.invitations.map(({ token: _token, ...rest }) => rest),
  };
}

describe('contrato received-invitations', () => {
  it('el fixture parsea contra ReceivedInvitationsResponseSchema', () => {
    expect(() => ReceivedInvitationsResponseSchema.parse(fixtureAsResponse())).not.toThrow();
  });

  it('rechaza una clave inesperada en el wrapper (strict muerde)', () => {
    const valid = ReceivedInvitationsResponseSchema.parse(fixtureAsResponse());
    expect(() => ReceivedInvitationsResponseSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });

  // El `token` es la llave del enlace del correo: si el schema lo aceptase, bastaría un
  // descuido del backend para dejarlo escrito en la bandeja de cualquiera.
  it('rechaza que el token del enlace viaje dentro de una invitación', () => {
    const [first] = ReceivedInvitationsResponseSchema.parse(fixtureAsResponse()).invitations;
    expect(() => ReceivedInvitationSchema.parse({ ...first, token: 'abc' })).toThrow();
  });

  it('rechaza un kind fuera del enum', () => {
    const [first] = ReceivedInvitationsResponseSchema.parse(fixtureAsResponse()).invitations;
    expect(() => ReceivedInvitationSchema.parse({ ...first, kind: 'friend_request' })).toThrow();
  });

  // `expiresAtUtc` es `.nullable()` y NUNCA `.optional()`: «no caduca» tiene que poder
  // decirse, y un campo ausente y un campo nulo se acaban tratando distinto en dos sitios.
  it('exige expiresAtUtc aunque sea null', () => {
    const [first] = ReceivedInvitationsResponseSchema.parse(fixtureAsResponse()).invitations;
    const { expiresAtUtc: _omitted, ...partial } = first!;
    expect(() => ReceivedInvitationSchema.parse(partial)).toThrow();
    expect(() => ReceivedInvitationSchema.parse({ ...first, expiresAtUtc: null })).not.toThrow();
  });

  // LA REGLA QUE MÁS PESA DE TODA LA FEATURE. La misma lista de ámbitos significa «lo que
  // verás» o «lo que verá de ti» según el `kind`, y equivocarse es hacer que alguien ceda
  // su salud creyendo que la recibe.
  it('los ámbitos entran conmigo y salen de mí según el kind', () => {
    expect(scopeDirection('coach_invitation')).toBe('incoming');
    expect(scopeDirection('team_invitation')).toBe('incoming');
    expect(scopeDirection('athlete_invitation')).toBe('outgoing');
    expect(scopeDirection('group_invitation')).toBe('outgoing');
  });

  // Rechazar no crea nada: `grant` a `null` es la forma de decirlo, y tiene que ser
  // aceptable. Aceptar sin concesión sería un permiso otorgado que no existe en ningún
  // sitio consultable, que es exactamente el estado del que venimos.
  it('una decisión de rechazo parsea sin concesión ni destino', () => {
    expect(() =>
      InvitationDecisionResultSchema.parse({
        id: 'inv-1',
        status: 'rejected',
        grant: null,
        relationId: null,
        landingHref: null,
      }),
    ).not.toThrow();
  });

  it('rechaza un status de decisión fuera del enum', () => {
    expect(() =>
      InvitationDecisionResultSchema.parse({
        id: 'inv-1',
        status: 'pending',
        grant: null,
        relationId: null,
        landingHref: null,
      }),
    ).toThrow();
  });
});
