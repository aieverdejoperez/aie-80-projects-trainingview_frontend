// Test de MOCKS + CONTRATO — concesiones de acceso.
//
// Es la BATERÍA DE ACEPTACIÓN del modelo de permisos: las mismas aserciones, apuntadas al
// backend real el día que exista, dicen si lo ha implementado bien. Lo que se fija aquí
// no es la forma del JSON sino las cuatro reglas que hacen que un permiso sirva de algo:
//
//  1. Conceder es ÚNICO por (sujeto, destinatario, origen) → 409 en el segundo intento.
//     Sin esto, aceptar dos veces la misma invitación deja dos concesiones y revocar una
//     parece no hacer nada.
//  2. Revocar NO borra: marca, vacía los ámbitos y conserva el registro, porque el rastro
//     de accesos apunta a él. Y es idempotente.
//  3. La CADUCIDAD la calcula el servidor. Un permiso pasado de fecha sale `expired` sin
//     que el cliente compare nada con su propio reloj.
//  4. El rastro de datos sensibles es del SUJETO: 403 para quien no lo es.
//
// Patrón: server msw/node + imports dinámicos tras fijar la base URL, igual que
// features/messaging/api/mocks/messaging.handlers.test.ts.

import { setupServer } from 'msw/node';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const server = setupServer();

type GrantsContract = typeof import('../contracts/access-grants.contract');
let grants: GrantsContract;

beforeAll(async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = 'http://localhost/api/v1';
  const { accessGrantsHandlers } = await import('./access-grants.handlers');
  grants = await import('../contracts/access-grants.contract');
  server.use(...accessGrantsHandlers);
  server.listen({ onUnhandledRequest: 'error' });
});

afterAll(() => server.close());

describe('permissions · access-grants (spec ejecutable del backend)', () => {
  describe('GET access/grants', () => {
    it('parsea la fixture y separa lo concedido de lo recibido', async () => {
      const response = await grants.getAccessGrants();

      expect(() => grants.AccessGrantsResponseSchema.parse(response)).not.toThrow();
      expect(response.granted.length).toBeGreaterThan(0);
      expect(response.received.length).toBeGreaterThan(0);
      // Las dos listas son del MISMO usuario visto desde los dos lados.
      for (const grant of response.granted) expect(grant.subjectId).toBe('usr-me');
      for (const grant of response.received) expect(grant.granteeId).toBe('usr-me');
    });

    it('declara la caducidad SIEMPRE: `null` es "sin caducidad", no "no lo sé"', async () => {
      const { granted } = await grants.getAccessGrants();
      for (const grant of granted) {
        expect(grant).toHaveProperty('expiresAtUtc');
      }
      // Y hay al menos una sin caducidad: es el caso que la interfaz tiene que saber
      // decir con palabras ("no caduca"), porque es una puerta abierta para siempre.
      expect(granted.some((g) => g.expiresAtUtc === null)).toBe(true);
    });

    it('el estado lo calcula el SERVIDOR, no el reloj del cliente', async () => {
      const { granted } = await grants.getAccessGrants();
      // `grant-fuerza` caduca en el futuro (desplazamiento negativo en la fixture) y sale
      // activa; `grant-antiguo` está revocada y sale revocada.
      expect(granted.find((g) => g.id === 'grant-fuerza')?.status).toBe('active');
      expect(granted.find((g) => g.id === 'grant-antiguo')?.status).toBe('revoked');
    });

    it('una concesión revocada conserva su registro y se queda SIN ámbitos', async () => {
      const { granted } = await grants.getAccessGrants();
      const revocada = granted.find((g) => g.id === 'grant-antiguo');

      expect(revocada).toBeDefined();
      expect(revocada?.scopes).toEqual([]);
      expect(revocada?.revokedAtUtc).not.toBeNull();
    });
  });

  describe('POST access/grants — conceder', () => {
    it('crea la concesión con los ámbitos pedidos y sin caducidad si no se pide', async () => {
      const grant = await grants.createAccessGrant({
        granteeId: 'coach-nuevo',
        granteeRole: 'coach',
        scopes: ['plan', 'activities'],
        origin: 'invitation',
        originRef: 'inv-nuevo',
        expiresAtUtc: null,
      });

      expect(grant.scopes).toEqual(['plan', 'activities']);
      expect(grant.status).toBe('active');
      expect(grant.expiresAtUtc).toBeNull();
      // La salud NO entra sola: conceder es un acto, no una omisión.
      expect(grant.scopes).not.toContain('health');
      expect(() => grants.AccessGrantSchema.parse(grant)).not.toThrow();
    });

    it('409 al conceder DOS VECES lo mismo: la unicidad es el requisito, no un extra', async () => {
      await grants.createAccessGrant({
        granteeId: 'coach-doble',
        granteeRole: 'coach',
        scopes: ['plan'],
        origin: 'invitation',
        originRef: null,
        expiresAtUtc: null,
      });

      await expect(
        grants.createAccessGrant({
          granteeId: 'coach-doble',
          granteeRole: 'coach',
          scopes: ['plan'],
          origin: 'invitation',
          originRef: null,
          expiresAtUtc: null,
        }),
      ).rejects.toThrow();
    });

    it('un ámbito que no está en el vocabulario se rechaza antes de salir a la red', async () => {
      await expect(
        grants.createAccessGrant({
          granteeId: 'coach-x',
          granteeRole: 'coach',
          scopes: ['facturacion'] as never,
          origin: 'invitation',
          originRef: null,
          expiresAtUtc: null,
        }),
      ).rejects.toThrow();
    });
  });

  describe('PATCH access/grants/{id} — recortar', () => {
    it('quita ámbitos sin tocar el resto de la concesión', async () => {
      const actualizada = await grants.updateAccessGrant('grant-laura', {
        scopes: ['plan', 'activities'],
      });

      expect(actualizada.scopes).toEqual(['plan', 'activities']);
      expect(actualizada.status).toBe('active');
      expect(actualizada.origin).toBe('invitation');
    });

    it('403 sobre una concesión de la que NO eres el sujeto', async () => {
      // `grant-ana` la concede Ana: el entrenador no puede ampliarse el acceso a sí mismo.
      await expect(grants.updateAccessGrant('grant-ana', { scopes: ['health'] })).rejects.toThrow();
    });

    it('un PATCH vacío se rechaza en el contrato, no en el servidor', async () => {
      await expect(grants.updateAccessGrant('grant-laura', {})).rejects.toThrow();
    });
  });

  describe('DELETE access/grants/{id} — revocar', () => {
    it('deja la concesión sin ámbitos y en estado revoked, sin borrarla', async () => {
      await grants.revokeAccessGrant('grant-club');

      const { granted } = await grants.getAccessGrants();
      const revocada = granted.find((g) => g.id === 'grant-club');

      expect(revocada).toBeDefined();
      expect(revocada?.status).toBe('revoked');
      expect(revocada?.scopes).toEqual([]);
      expect(revocada?.revokedAtUtc).not.toBeNull();
    });

    it('es IDEMPOTENTE: revocar dos veces no falla ni cambia la fecha de revocación', async () => {
      await grants.revokeAccessGrant('grant-fuerza');
      const primera = (await grants.getAccessGrants()).granted.find(
        (g) => g.id === 'grant-fuerza',
      )?.revokedAtUtc;

      await expect(grants.revokeAccessGrant('grant-fuerza')).resolves.toBeUndefined();
      const segunda = (await grants.getAccessGrants()).granted.find(
        (g) => g.id === 'grant-fuerza',
      )?.revokedAtUtc;

      expect(primera).toBe(segunda);
    });
  });

  describe('GET access/grants/{id}/audit — rastro de datos sensibles', () => {
    it('devuelve quién leyó, qué y cuándo', async () => {
      const { entries } = await grants.getAccessAudit('grant-laura');

      expect(entries.length).toBeGreaterThan(0);
      for (const entry of entries) {
        // Sólo se registra lo sensible: auditar el calendario entero sería ruido.
        expect(entry.scope).toBe('health');
        expect(entry.actorName.length).toBeGreaterThan(0);
      }
      expect(() => grants.AccessAuditResponseSchema.parse({ entries })).not.toThrow();
    });

    it('403 para quien NO es el sujeto: el rastro es del dueño de los datos', async () => {
      await expect(grants.getAccessAudit('grant-ana')).rejects.toThrow();
    });
  });
});
