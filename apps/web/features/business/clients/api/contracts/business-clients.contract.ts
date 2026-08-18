// API contract — CLIENTES del negocio del coach (listado / detalle / patch).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️
// El AppApi NO expone hoy ningún endpoint del gestor de negocio (business/*). Este
// contrato es la SPEC EJECUTABLE que el FE espera; el mock (business-clients.handlers.ts
// + fixtures/business-clients.json) ES la spec y los response schemas hacen strict-match a él.
//
// Rutas previstas (el prefijo /api/v1 lo añade apiClient):
//   GET   business/clients        → listado de clientes + resumen de cartera
//   POST  business/clients        → dar de alta un cliente        201 · 409 si el email ya existe
//   GET   business/clients/{id}   → detalle de un cliente
//   PATCH business/clients/{id}   → actualización parcial (status / plan / churnRisk)
//
// ─────────────────────────────────────────────────────────────────────────────
// EN QUÉ ESTADO NACE UN CLIENTE (y por qué no lo elige quien lo crea)
// ─────────────────────────────────────────────────────────────────────────────
//
// El alta no acepta `status`: todo cliente nuevo nace `lead`, lo cree el coach a mano o
// llegue por invitación. No es una simplificación, es lo único que no rompe el embudo.
//
// `active` no es una etiqueta que se ponga: es la CONSECUENCIA de tener un servicio
// contratado (una suscripción viva). Si el formulario dejara marcar «activo» al dar de alta,
// el resumen de cartera contaría un cliente activo que aporta 0 € al MRR, y las dos cifras
// que el coach mira juntas —clientes activos y MRR— dejarían de cuadrar el primer día. Lo
// mismo con `trial`: una prueba tiene fecha de inicio y de fin, no es un adjetivo.
//
// El camino correcto es el de la vida real: se da de alta el contacto (`lead`) y sube de
// paso cuando ocurre algo que lo justifica —empieza la prueba, contrata un servicio—. Por
// eso la ficha del cliente lleva al lado el alta de suscripción: es el gesto que convierte
// un lead en un cliente que paga.
//
// MANUAL vs INVITACIÓN. Los dos nacen `lead`; lo que cambia es quién rellena la ficha. En el
// alta manual el coach teclea nombre y correo de alguien con quien ya ha hablado. Con
// `invite: true` además se le manda un correo para que se registre y complete sus datos: el
// cliente existe igual desde el minuto uno (si no, el coach no podría hacerle seguimiento
// hasta que aceptara), pero los datos los pone él.
//
// POR QUÉ CRECIÓ EL SHAPE (v1 → v2):
// La v1 era una lista plana —nombre, email, estado, plan, fecha de alta— y con eso la
// pantalla sólo podía contestar «¿a quién tengo?». Un entrenador viene a esta pantalla a
// contestar otras dos: «¿A QUIÉN VOY A PERDER?» y «¿A QUIÉN PUEDO SUBIR DE PLAN?». Eso
// exige el CICLO DE VIDA completo y las cifras que lo sostienen:
//   · status         → lead → trial → active → paused → churned (antes faltaban trial y churned,
//                      así que la mitad del embudo era invisible).
//   · lifetimeValueCents → cuánto ha dejado ese cliente en total. Ordena la cartera por valor
//                      real, no por antigüedad.
//   · planPriceCents + billingCycle → el plan deja de ser una etiqueta y pasa a ser dinero.
//   · renewsOnUtc    → cuándo se decide su continuidad. Es la fecha en la que hay que llamar.
//   · churnRisk      → señal del backend (actividad, impagos, cumplimiento) para el triaje.
//   · lastActivityUtc + sessionsLast30 → la evidencia detrás del riesgo.
//   · summary        → recuentos del embudo y MRR calculados en servidor: sobreviven a la
//                      paginación, que la vista no puede recalcular sumando la página actual.
//
// ⚠️ SHAPE PRELIMINAR — validar con diseño (Laurent) antes de cerrar el contrato.
// Casing camelCase end-to-end. Importes monetarios en *Cents (entero) + currency ISO-4217.

import { apiClient } from '@/lib/api/client';
import { HTTPError } from 'ky';
import { z } from 'zod';

/** Fecha-hora ISO 8601 con offset (siempre UTC en las respuestas). */
const IsoDateTime = z.string().datetime({ offset: true });

/**
 * Ciclo de vida comercial del cliente. El orden del enum ES el orden del embudo y la
 * vista lo respeta para pintar los pasos: nadie llega a `active` sin pasar por delante.
 */
export const ClientStatusSchema = z.enum(['lead', 'trial', 'active', 'paused', 'churned']);
export type ClientStatus = z.infer<typeof ClientStatusSchema>;

/** Riesgo de fuga estimado por el backend. Tres niveles: más granularidad no se accionaría. */
export const ClientRiskSchema = z.enum(['low', 'medium', 'high']);
export type ClientRisk = z.infer<typeof ClientRiskSchema>;

/** Periodicidad de cobro del plan contratado. */
export const BillingCycleSchema = z.enum(['one_off', 'monthly', 'quarterly', 'yearly']);
export type BillingCycle = z.infer<typeof BillingCycleSchema>;

/** Cliente del coach (forma de listado y de detalle: shape lean común). */
export const BusinessClientSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    email: z.string().email(),
    avatarUrl: z.string().url().nullable(),
    /** Paso del ciclo de vida en el que está ahora mismo. */
    status: ClientStatusSchema,
    /** Nombre del plan/servicio contratado, o null si aún no tiene (lead). */
    plan: z.string().nullable(),
    /** Precio del plan en céntimos, o null si no tiene plan. */
    planPriceCents: z.number().int().min(0).nullable(),
    /** Periodicidad del plan, o null si no tiene plan. */
    billingCycle: BillingCycleSchema.nullable(),
    /** Alta del cliente (primer contacto), ISO 8601 en UTC. Base de la antigüedad. */
    joinedAtUtc: IsoDateTime,
    /** Próxima renovación, o null si no procede (lead / baja / pago único consumido). */
    renewsOnUtc: IsoDateTime.nullable(),
    /** Última actividad registrada (sesión, mensaje, pago), o null si nunca hubo. */
    lastActivityUtc: IsoDateTime.nullable(),
    /** Valor total aportado por el cliente desde el alta, en céntimos (LTV). */
    lifetimeValueCents: z.number().int().min(0),
    /** Riesgo de fuga estimado por el backend. */
    churnRisk: ClientRiskSchema,
    /** Sesiones completadas en los últimos 30 días (evidencia del riesgo). */
    sessionsLast30: z.number().int().min(0),
  })
  .strict();
export type BusinessClient = z.infer<typeof BusinessClientSchema>;

/**
 * Recuentos de la cartera calculados en SERVIDOR. Un campo por paso del embudo (en vez de
 * un `Record<status, number>`) para que el contrato sea explícito y `.strict()` sirva de algo.
 */
export const ClientsSummarySchema = z
  .object({
    total: z.number().int().min(0),
    lead: z.number().int().min(0),
    trial: z.number().int().min(0),
    active: z.number().int().min(0),
    paused: z.number().int().min(0),
    churned: z.number().int().min(0),
    /** Ingreso recurrente mensual que aporta la cartera activa, en céntimos. */
    mrrCents: z.number().int().min(0),
    /** Clientes con churnRisk = 'high'. Es el número que dispara el trabajo de hoy. */
    atRisk: z.number().int().min(0),
  })
  .strict();
export type ClientsSummary = z.infer<typeof ClientsSummarySchema>;

/** Respuesta del listado: clientes + moneda + resumen de cartera. */
export const BusinessClientsResponseSchema = z
  .object({
    clients: z.array(BusinessClientSchema),
    /** Moneda ISO-4217 (p.ej. "EUR"). Aplica a todos los *Cents de la respuesta. */
    currency: z.string().length(3),
    summary: ClientsSummarySchema,
  })
  .strict();
export type BusinessClientsResponse = z.infer<typeof BusinessClientsResponseSchema>;

/**
 * Request de alta de cliente.
 *
 * NO lleva `status` (nace `lead` siempre, ver cabecera) ni `plan`, `lifetimeValueCents` o
 * `churnRisk`: son consecuencias de lo que el cliente haga, no datos que se tecleen. Un LTV
 * escrito a mano en el alta sería dinero inventado en la cifra de cartera.
 */
export const CreateClientRequestSchema = z
  .object({
    name: z.string().min(1),
    email: z.string().email(),
    /**
     * `true` → además de crearlo, se le envía una invitación para que se registre y
     * complete su ficha. `false` → alta manual: los datos son los que teclea el coach.
     * En los dos casos el cliente existe ya y nace `lead`.
     */
    invite: z.boolean(),
  })
  .strict();
export type CreateClientRequest = z.infer<typeof CreateClientRequestSchema>;

/** Request de actualización parcial: estado del ciclo de vida, plan y/o riesgo. */
export const UpdateClientRequestSchema = z
  .object({
    status: ClientStatusSchema.optional(),
    plan: z.string().optional(),
    churnRisk: ClientRiskSchema.optional(),
  })
  .strict();
export type UpdateClientRequest = z.infer<typeof UpdateClientRequestSchema>;

/** GET business/clients → cartera del coach + resumen del embudo. */
export async function getBusinessClients(): Promise<BusinessClientsResponse> {
  const response = await apiClient.get('business/clients').json();
  return BusinessClientsResponseSchema.parse(response);
}

/**
 * Error de negocio del alta: ya hay un cliente con ese correo.
 *
 * Tipado y no un `HTTPError` suelto porque la pantalla tiene que decir «ya lo tienes» y
 * señalar el campo del correo, no un «no se pudo guardar» que invita a reintentar lo mismo.
 * Duplicar una persona en la cartera parte su historial en dos y descuadra el LTV.
 */
export class ClientEmailTakenError extends Error {
  constructor() {
    super('A client with that email already exists');
    this.name = 'ClientEmailTakenError';
  }
}

/** POST business/clients → da de alta un cliente (nace `lead`). 409 si el email ya existe. */
export async function createBusinessClient(body: CreateClientRequest): Promise<BusinessClient> {
  try {
    const response = await apiClient
      .post('business/clients', { json: CreateClientRequestSchema.parse(body) })
      .json();
    return BusinessClientSchema.parse(response);
  } catch (error) {
    if (error instanceof HTTPError && error.response.status === 409) {
      throw new ClientEmailTakenError();
    }
    throw error;
  }
}

/** GET business/clients/{id} → detalle de un cliente. */
export async function getBusinessClient(id: string): Promise<BusinessClient> {
  const response = await apiClient.get(`business/clients/${id}`).json();
  return BusinessClientSchema.parse(response);
}

/** PATCH business/clients/{id} → actualización parcial (status / plan / churnRisk). */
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
