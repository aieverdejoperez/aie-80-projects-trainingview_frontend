// API contract — SERVICIOS del negocio del coach (listado / alta / patch / borrado).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️
// El AppApi NO expone hoy ningún endpoint del gestor de negocio (business/*). Este
// contrato es la SPEC EJECUTABLE que el FE espera; el mock (business-services.handlers.ts
// + fixtures/business-services.json) ES la spec y los response schemas hacen strict-match a él.
// Rutas previstas (prefijo /api/v1 lo añade apiClient):
//   GET    business/services        → catálogo de servicios
//   POST   business/services        → crear un servicio          201
//   PATCH  business/services/{id}   → actualización parcial      200 · 404
//   DELETE business/services/{id}   → eliminar un servicio       204 · 404 · 409 (ver abajo)
//
// ─────────────────────────────────────────────────────────────────────────────
// UN SERVICIO NO VIVE SOLO: TIENE SUSCRIPCIONES COLGANDO
// ─────────────────────────────────────────────────────────────────────────────
//
// El catálogo era hasta ahora una lista inerte: seis filas con nombre y precio. Pero cada
// una de esas filas puede tener personas pagándola AHORA MISMO (features/business/
// subscriptions). Eso convierte dos operaciones aparentemente triviales —cambiar el precio
// y borrar— en decisiones con dinero de por medio. Las dos se declaran aquí, porque un
// backend que las resuelva a su aire producirá cobros que nadie pactó.
//
// 1) CAMBIAR EL PRECIO · por defecto NO toca a quien ya paga (`keep_existing`).
//
//    Subir la tarifa de «Coaching mensual» de 90 € a 110 € es una decisión COMERCIAL sobre
//    lo que se ofrece de aquí en adelante, no una orden de cobrarle 20 € más el día 8 a las
//    once personas que ya lo tienen contratado. Cobrar más sin avisar es, literalmente, un
//    cargo no pactado. Por eso el precio de catálogo y el precio pactado son campos
//    DISTINTOS en la suscripción (`listPriceCents` vs `agreedPriceCents`) y este PATCH sólo
//    mueve el primero.
//
//    Y hay una razón estructural además de la comercial: el schema de suscripción exige que
//    `agreedPriceCents` sea explicable como `listPriceCents` menos el descuento declarado.
//    Propagar el precio nuevo al `listPriceCents` de los contratos vivos sin tocar el
//    pactado ROMPERÍA ese invariante y dejaría toda la cartera antigua sin validar. El
//    grandfathering no es una cortesía: es lo único coherente con el modelo.
//
//    Si el coach SÍ quiere repercutirlo, lo pide explícitamente (`applyToExisting`), y
//    entonces el backend reescribe el precio pactado de las suscripciones vivas —con aviso
//    al cliente— en lugar de dejar una rebaja o un recargo fantasma que nadie sabría
//    explicar. Nunca es el comportamiento por defecto.
//
// 2) BORRAR · un servicio contratado NO se borra, se ARCHIVA.
//
//    Misma doctrina que las facturas emitidas y que las suscripciones canceladas: lo que ha
//    movido dinero es historial y el historial no se borra. Un servicio borrado dejaría
//    facturas emitidas apuntando a un concepto inexistente y suscripciones huérfanas.
//
//    Por eso DELETE responde 409 —con el recuento que lo bloquea— cuando el servicio tiene
//    CUALQUIER suscripción, viva o histórica. El borrado queda para lo único que de verdad
//    es un borrado: el servicio que se creó, nunca se vendió y sobra.
//
//    Archivar es `active: false`, que YA existía y significa exactamente eso: sigue
//    cobrándose a quien lo tiene, deja de poder contratarse. No se inventa un estado nuevo.
//
// ⚠️ SHAPE PRELIMINAR — validar con diseño (Laurent) antes de cerrar el contrato.
// Casing camelCase end-to-end. Precio en céntimos (entero) + currency ISO-4217.

import { apiClient } from '@/lib/api/client';
import { HTTPError } from 'ky';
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
    /**
     * Si el servicio está PUBLICADO (visible y contratable).
     *
     * `false` NO significa «apagado»: significa ARCHIVADO. Quien ya lo tiene contratado
     * sigue pagándolo y sigue contando en el MRR; lo único que se corta es la entrada de
     * gente nueva. Es la alternativa honesta a borrar un servicio con clientes dentro.
     */
    active: z.boolean(),
    /**
     * Plazas máximas del servicio, o `null` si no tiene tope.
     *
     * Un coach no vende software: vende sus horas. «Coaching premium» con seguimiento
     * diario no admite cincuenta personas, y el sitio donde eso se decide es el catálogo
     * —no la cabeza del coach. Con `liveSubscriptions` al lado, la pantalla puede decir
     * «8 de 10» y avisar antes de vender la plaza once.
     */
    capacity: z.number().int().min(1).nullable(),
    /**
     * Suscripciones VIVAS (activas o impagadas) que cuelgan de este servicio.
     *
     * DERIVADO y de sólo lectura: no se envía nunca en un POST/PATCH. Vive en el shape del
     * servicio —y no en una llamada aparte— porque es el dato que decide si las acciones
     * destructivas del catálogo son siquiera ofrecibles: sin él, la pantalla enseñaría
     * «Eliminar» en un servicio con once personas pagándolo y el 409 llegaría después del
     * clic, que es tarde para una decisión de este tipo.
     */
    liveSubscriptions: z.number().int().min(0),
  })
  .strict()
  .superRefine((service, ctx) => {
    // Vender más plazas de las que existen no es un caso límite: es el estado en el que el
    // catálogo deja de describir la realidad. Si el backend lo permite, que al menos no
    // pase silenciosamente por el contrato.
    if (service.capacity !== null && service.liveSubscriptions > service.capacity) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['liveSubscriptions'],
        message: 'Hay más suscripciones vivas que plazas declaradas.',
      });
    }
  });
export type BusinessService = z.infer<typeof BusinessServiceSchema>;

/** Respuesta del listado: { services: [...] }. */
export const BusinessServicesResponseSchema = z
  .object({
    services: z.array(BusinessServiceSchema),
  })
  .strict();
export type BusinessServicesResponse = z.infer<typeof BusinessServicesResponseSchema>;

/**
 * Request de creación de servicio (sin id — lo asigna el backend).
 *
 * No lleva `liveSubscriptions`: un servicio recién creado no puede tener a nadie dentro, y
 * dejar que el cliente lo mande abriría la puerta a inventar una cartera que no existe.
 */
export const CreateServiceRequestSchema = z
  .object({
    name: z.string().min(1),
    description: z.string(),
    priceCents: z.number().int().min(0),
    currency: z.string().length(3),
    billingPeriod: BillingPeriodSchema,
    active: z.boolean(),
    /** Plazas máximas, o null si no tiene tope. */
    capacity: z.number().int().min(1).nullable(),
  })
  .strict();
export type CreateServiceRequest = z.infer<typeof CreateServiceRequestSchema>;

/**
 * Request de actualización parcial de servicio.
 *
 * `applyPriceToExisting` NO es un campo del servicio: es una INSTRUCCIÓN sobre qué hacer
 * con los contratos vivos cuando el precio cambia. Va en el request y no en el recurso
 * porque no describe cómo queda el servicio, sino qué se hace de camino —y porque su valor
 * por defecto (`false`, no tocar a quien ya paga) tiene que ser explícito en el contrato y
 * no una costumbre del backend de turno.
 *
 * Se ignora si el PATCH no cambia `priceCents`.
 */
export const UpdateServiceRequestSchema = z
  .object({
    name: z.string().min(1).optional(),
    description: z.string().optional(),
    priceCents: z.number().int().min(0).optional(),
    currency: z.string().length(3).optional(),
    billingPeriod: BillingPeriodSchema.optional(),
    active: z.boolean().optional(),
    capacity: z.number().int().min(1).nullable().optional(),
    /**
     * `false` (defecto) → el precio nuevo rige sólo para quien contrate a partir de ahora;
     * los contratos vivos conservan el suyo (grandfathering).
     * `true` → el backend reescribe además el precio pactado de las suscripciones vivas y
     * notifica a esos clientes. Es una decisión del coach, jamás un efecto colateral.
     */
    applyPriceToExisting: z.boolean().optional(),
  })
  .strict();
export type UpdateServiceRequest = z.infer<typeof UpdateServiceRequestSchema>;

/**
 * Cuerpo del 409 de DELETE: por qué no se puede borrar y cuánta gente hay detrás.
 *
 * Un 409 con `{ message: "conflict" }` obligaría a la pantalla a inventarse el aviso. Aquí
 * el servidor dice el número exacto para que el diálogo pueda ofrecer lo que sí se puede
 * hacer —archivar— en vez de un error sin salida.
 */
export const ServiceDeleteConflictSchema = z
  .object({
    message: z.string(),
    /** Suscripciones vivas (activas o impagadas) que seguirían cobrándose. */
    liveSubscriptions: z.number().int().min(0),
    /** Suscripciones de cualquier estado, incluidas las canceladas: el historial. */
    totalSubscriptions: z.number().int().min(0),
  })
  .strict();
export type ServiceDeleteConflict = z.infer<typeof ServiceDeleteConflictSchema>;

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

/**
 * Error de negocio de DELETE: el servicio tiene suscripciones y por eso no se borra.
 *
 * Se modela como error TIPADO y no como un `HTTPError` genérico porque la pantalla tiene
 * que reaccionar de forma distinta a «no se pudo borrar» (reintentar) y a «esto no se borra,
 * se archiva» (ofrecer archivar). Distinguirlo leyendo el status en cada llamante sería
 * repetir la misma decisión en tres sitios.
 */
export class ServiceHasSubscriptionsError extends Error {
  readonly liveSubscriptions: number;
  readonly totalSubscriptions: number;

  constructor(detail: ServiceDeleteConflict) {
    super(detail.message);
    this.name = 'ServiceHasSubscriptionsError';
    this.liveSubscriptions = detail.liveSubscriptions;
    this.totalSubscriptions = detail.totalSubscriptions;
  }
}

/**
 * DELETE business/services/{id} → elimina el servicio (204, respuesta vacía).
 *
 * 409 si tiene suscripciones: lo que ha movido dinero es historial. En ese caso lanza
 * `ServiceHasSubscriptionsError` para que la UI ofrezca archivar en vez de un error mudo.
 */
export async function deleteBusinessService(id: string): Promise<void> {
  try {
    await apiClient.delete(`business/services/${id}`);
  } catch (error) {
    if (error instanceof HTTPError && error.response.status === 409) {
      const body = await error.response.json().catch(() => null);
      const parsed = ServiceDeleteConflictSchema.safeParse(body);
      if (parsed.success) throw new ServiceHasSubscriptionsError(parsed.data);
    }
    throw error;
  }
}
