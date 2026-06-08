// API contract — monitoring/devices (pantalla pivote R021 · dispositivos).
//
// FRONTEND-FIRST: el backend (AppApi) NO expone estas rutas. El contrato Zod
// (.strict()) + el mock MSW SON la spec ejecutable. Casing camelCase.
//
// ⚠️ Shape PRELIMINAR — validar con diseño Laurent antes de conectar backend real.
//
// Endpoints:
//   GET  monitoring/devices              → { devices: MonitoringDevice[] }
//   POST monitoring/devices/{id}/connect    → { ok: true, device }
//   POST monitoring/devices/{id}/disconnect → { ok: true, device }

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

/** Tipos de dispositivo de monitorización soportados. */
export const MonitoringDeviceTypeSchema = z.enum([
  'watch',
  'hr_strap',
  'power_meter',
  'trainer',
  'bike_computer',
]);
export type MonitoringDeviceType = z.infer<typeof MonitoringDeviceTypeSchema>;

export const MonitoringDeviceSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    type: MonitoringDeviceTypeSchema,
    brand: z.string().min(1),
    connected: z.boolean(),
    batteryPct: z.number().int().min(0).max(100).optional(),
    lastSyncUtc: z.string().datetime({ offset: true }).optional(),
  })
  .strict();
export type MonitoringDevice = z.infer<typeof MonitoringDeviceSchema>;

export const DevicesResponseSchema = z
  .object({
    devices: z.array(MonitoringDeviceSchema),
  })
  .strict();
export type DevicesResponse = z.infer<typeof DevicesResponseSchema>;

/** Respuesta de connect/disconnect: ack + estado actualizado del dispositivo. */
export const DeviceConnectionResponseSchema = z
  .object({
    ok: z.literal(true),
    device: MonitoringDeviceSchema,
  })
  .strict();
export type DeviceConnectionResponse = z.infer<typeof DeviceConnectionResponseSchema>;

/** GET monitoring/devices — lista de dispositivos del usuario. */
export async function getDevices(): Promise<DevicesResponse> {
  const response = await apiClient.get('monitoring/devices').json();
  return DevicesResponseSchema.parse(response);
}

/** POST monitoring/devices/{id}/connect — empareja/activa un dispositivo. */
export async function connectDevice(id: string): Promise<DeviceConnectionResponse> {
  const response = await apiClient.post(`monitoring/devices/${id}/connect`).json();
  return DeviceConnectionResponseSchema.parse(response);
}

/** POST monitoring/devices/{id}/disconnect — desempareja/desactiva un dispositivo. */
export async function disconnectDevice(id: string): Promise<DeviceConnectionResponse> {
  const response = await apiClient.post(`monitoring/devices/${id}/disconnect`).json();
  return DeviceConnectionResponseSchema.parse(response);
}
