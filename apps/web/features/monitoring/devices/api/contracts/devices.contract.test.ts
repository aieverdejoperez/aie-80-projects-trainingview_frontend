// Tests de contrato — monitoring/devices.contract.ts
//
// Verifican que el contrato Zod y sus fixtures MSW siguen alineados (las fixtures SON
// la spec ejecutable del backend FE-first: el backend NO expone monitoring/devices).
// Dos fixtures: la lista (DevicesResponseSchema) y el ack de connect/disconnect
// (DeviceConnectionResponseSchema). Sin red/MSW/providers: golden + strict. Casing
// camelCase (batteryPct, lastSyncUtc). Drift fixture↔schema = FINDING.

import { describe, expect, it } from 'vitest';

import connectionFixture from '../mocks/fixtures/device-connection.json';
import devicesFixture from '../mocks/fixtures/devices.json';
import {
  DeviceConnectionResponseSchema,
  DevicesResponseSchema,
  MonitoringDeviceSchema,
} from './devices.contract';

describe('monitoring · devices.contract', () => {
  describe('DevicesResponseSchema (golden)', () => {
    it('parsea la fixture devices.json sin lanzar', () => {
      expect(() => DevicesResponseSchema.parse(devicesFixture)).not.toThrow();
    });

    it('cada dispositivo de la fixture parsea MonitoringDeviceSchema', () => {
      const parsed = DevicesResponseSchema.parse(devicesFixture);
      expect(parsed.devices.length).toBeGreaterThan(0);
      for (const device of parsed.devices) {
        expect(() => MonitoringDeviceSchema.parse(device)).not.toThrow();
      }
    });
  });

  describe('DeviceConnectionResponseSchema (golden)', () => {
    it('parsea la fixture device-connection.json sin lanzar', () => {
      expect(() => DeviceConnectionResponseSchema.parse(connectionFixture)).not.toThrow();
    });
  });

  describe('strict', () => {
    it('rechaza una clave extra en la respuesta de lista (`.strict()`)', () => {
      const valid = DevicesResponseSchema.parse(devicesFixture);
      expect(() => DevicesResponseSchema.parse({ ...valid, __extra: 1 })).toThrow();
    });

    it('rechaza una clave extra dentro de un dispositivo (`.strict()`)', () => {
      const valid = DevicesResponseSchema.parse(devicesFixture);
      const [first, ...rest] = valid.devices;
      expect(() =>
        DevicesResponseSchema.parse({
          devices: [{ ...first, __extra: 1 }, ...rest],
        }),
      ).toThrow();
    });

    it('rechaza un type de dispositivo fuera del enum', () => {
      const valid = DevicesResponseSchema.parse(devicesFixture);
      const [first, ...rest] = valid.devices;
      expect(() =>
        DevicesResponseSchema.parse({
          devices: [{ ...first, type: 'smart_scale' }, ...rest],
        }),
      ).toThrow();
    });
  });
});
