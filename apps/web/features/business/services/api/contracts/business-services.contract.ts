// API contract — SERVICIOS del negocio del coach (listado / alta / patch / borrado).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️
// El AppApi NO expone hoy ningún endpoint del gestor de negocio (business/*). Este
// contrato es la SPEC EJECUTABLE que el FE espera; el mock (business-services.handlers.ts
// + fixtures/business-services.json) ES la spec y los response schemas hacen strict-match a él.
// Rutas previstas (prefijo /api/v1 lo añade apiClient):
//   GET    business/services        → catálogo de servicios
//   POST   business/services        → crear un servicio
//   PATCH  business/services/{id}   → actualización parcial
//   DELETE business/services/{id}   → eliminar un servicio
//
// ⚠️ SHAPE PRELIMINAR — validar con diseño (Laurent) antes de cerrar el contrato.
// Casing camelCase end-to-end. Precio en céntimos (entero) + currency ISO-4217.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

/** Periodo de facturación del servicio. */
export const BillingPeriodSchema = z.enum(['one_time', 'monthly', 'quarterly', 'yearly']);
export type BillingPeriod = z.infer<typeof BillingPeriodSchema>;

/** Servicio ofertado por el coach. */
export const BusinessServiceSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    description: z.string(),
    /** Precio en céntimos (entero). */
    priceCents: z.number().int().min(0),
    /** Moneda ISO-4217 (p.ej. "EUR"). */
    currency: z.string().length(3),
    billingPeriod: BillingPeriodSchema,
    /** Si el servicio está activo (visible/contratable). */
    active: z.boolean(),
  })
  .strict();
export type BusinessService = z.infer<typeof BusinessServiceSchema>;

/** Respuesta del listado: { services: [...] }. */
export const BusinessServicesResponseSchema = z
  .object({
    services: z.array(BusinessServiceSchema),
  })
  .strict();
export type BusinessServicesResponse = z.infer<typeof BusinessServicesResponseSchema>;

/** Request de creación de servicio (sin id — lo asigna el backend). */
export const CreateServiceRequestSchema = z
  .object({
    name: z.string().min(1),
    description: z.string(),
    priceCents: z.number().int().min(0),
    currency: z.string().length(3),
    billingPeriod: BillingPeriodSchema,
    active: z.boolean(),
  })
  .strict();
export type CreateServiceRequest = z.infer<typeof CreateServiceRequestSchema>;

/** Request de actualización parcial de servicio. */
export const UpdateServiceRequestSchema = z
  .object({
    name: z.string().min(1).optional(),
    description: z.string().optional(),
    priceCents: z.number().int().min(0).optional(),
    currency: z.string().length(3).optional(),
    billingPeriod: BillingPeriodSchema.optional(),
    active: z.boolean().optional(),
  })
  .strict();
export type UpdateServiceRequest = z.infer<typeof UpdateServiceRequestSchema>;

/** GET business/services → catálogo de servicios del coach. */
export async function getBusinessServices(): Promise<BusinessServicesResponse> {
  const response = await apiClient.get('business/services').json();
  return BusinessServicesResponseSchema.parse(response);
}

/** POST business/services → crea un servicio y devuelve el creado. */
export async function createBusinessService(body: CreateServiceRequest): Promise<BusinessService> {
  const response = await apiClient
    .post('business/services', { json: CreateServiceRequestSchema.parse(body) })
    .json();
  return BusinessServiceSchema.parse(response);
}

/** PATCH business/services/{id} → actualización parcial del servicio. */
export async function updateBusinessService(
  id: string,
  body: UpdateServiceRequest,
): Promise<BusinessService> {
  const response = await apiClient
    .patch(`business/services/${id}`, {
      json: UpdateServiceRequestSchema.parse(body),
    })
    .json();
  return BusinessServiceSchema.parse(response);
}

/** DELETE business/services/{id} → elimina el servicio (respuesta vacía). */
export async function deleteBusinessService(id: string): Promise<void> {
  await apiClient.delete(`business/services/${id}`);
}
