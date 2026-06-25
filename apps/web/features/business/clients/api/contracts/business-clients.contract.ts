// API contract — CLIENTES del negocio del coach (listado / detalle / patch).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️
// El AppApi NO expone hoy ningún endpoint del gestor de negocio (business/*). Este
// contrato es la SPEC EJECUTABLE que el FE espera; el mock (business-clients.handlers.ts
// + fixtures/business-clients.json) ES la spec y los response schemas hacen strict-match a él.
// Rutas previstas (prefijo /api/v1 lo añade apiClient):
//   GET   business/clients        → listado de clientes
//   GET   business/clients/{id}   → detalle de un cliente
//   PATCH business/clients/{id}   → actualización parcial (status / plan)
//
// ⚠️ SHAPE PRELIMINAR — validar con diseño (Laurent) antes de cerrar el contrato.
// Casing camelCase end-to-end.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

/** Estado comercial del cliente respecto al coach. */
export const ClientStatusSchema = z.enum(['active', 'paused', 'lead']);
export type ClientStatus = z.infer<typeof ClientStatusSchema>;

/** Cliente del coach (forma de listado y de detalle: shape lean común). */
export const BusinessClientSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    email: z.string().email(),
    avatarUrl: z.string().url().nullable().optional(),
    status: ClientStatusSchema,
    /** Nombre del plan/servicio contratado (libre). */
    plan: z.string().optional(),
    /** Alta del cliente, ISO 8601 en UTC (offset Z). */
    joinedAtUtc: z.string().datetime({ offset: true }),
  })
  .strict();
export type BusinessClient = z.infer<typeof BusinessClientSchema>;

/** Respuesta del listado: { clients: [...] }. */
export const BusinessClientsResponseSchema = z
  .object({
    clients: z.array(BusinessClientSchema),
  })
  .strict();
export type BusinessClientsResponse = z.infer<typeof BusinessClientsResponseSchema>;

/** Request de actualización parcial: solo status y/o plan. */
export const UpdateClientRequestSchema = z
  .object({
    status: ClientStatusSchema.optional(),
    plan: z.string().optional(),
  })
  .strict();
export type UpdateClientRequest = z.infer<typeof UpdateClientRequestSchema>;

/** GET business/clients → listado de clientes del coach. */
export async function getBusinessClients(): Promise<BusinessClientsResponse> {
  const response = await apiClient.get('business/clients').json();
  return BusinessClientsResponseSchema.parse(response);
}

/** GET business/clients/{id} → detalle de un cliente. */
export async function getBusinessClient(id: string): Promise<BusinessClient> {
  const response = await apiClient.get(`business/clients/${id}`).json();
  return BusinessClientSchema.parse(response);
}

/** PATCH business/clients/{id} → actualización parcial (status / plan). */
export async function updateBusinessClient(
  id: string,
  body: UpdateClientRequest,
): Promise<BusinessClient> {
  const response = await apiClient
    .patch(`business/clients/${id}`, {
      json: UpdateClientRequestSchema.parse(body),
    })
    .json();
  return BusinessClientSchema.parse(response);
}
