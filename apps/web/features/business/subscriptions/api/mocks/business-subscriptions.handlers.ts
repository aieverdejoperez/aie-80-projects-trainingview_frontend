// MSW handlers — BUSINESS / suscripciones.
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️ El AppApi NO expone hoy business/*. Estos handlers
// son la SPEC EJECUTABLE del backend que falta: no devuelven un JSON fijo, IMPLEMENTAN la
// semántica (transiciones de estado legales, 404/409, recálculo del agregado). El test
// hermano (business-subscriptions.handlers.test.ts) es la forma de decir qué significa
// cumplir el contrato, y sirve igual para validar el backend real el día que exista.
//
// Contrato: features/business/subscriptions/api/contracts/business-subscriptions.contract.ts
//
// ESTADO EN MEMORIA
// La cartera se clona del fixture al cargar el módulo y las mutaciones la modifican. Es lo
// que permite que pausar una suscripción se NOTE en el listado siguiente —y que el MRR baje
// en consecuencia—, en vez de que la UI finja un cambio que el servidor no registró.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import { readClients } from '../../../clients/api/mocks/clients-store';
import { readServices } from '../../../services/api/mocks/services-store';
import { nextChargeAfter, summarize } from '../../lib/subscription-billing';
import type { Subscription } from '../contracts/business-subscriptions.contract';
import subscriptionsFx from './fixtures/business-subscriptions.json';

const API = getApiBaseUrl();

const CURRENCY = subscriptionsFx.currency;

/** Cartera viva del mock. Clon profundo: el fixture importado no se muta jamás. */
let subscriptions: Subscription[] = structuredClone(
  subscriptionsFx.subscriptions,
) as Subscription[];

/** Lectura para otros mocks (el Resumen deriva su pulso de aquí). Copia, no la referencia. */
export function readSubscriptionsFixture(): Subscription[] {
  return structuredClone(subscriptions);
}

/** Reinicio de la cartera. Sólo lo usan los tests para no arrastrar estado entre bloques. */
export function resetSubscriptionsFixture(): void {
  subscriptions = structuredClone(subscriptionsFx.subscriptions) as Subscription[];
}

function find(id: string | readonly string[] | undefined): Subscription | undefined {
  return subscriptions.find((sub) => sub.id === id);
}

function notFound(what: string) {
  return HttpResponse.json({ message: `${what} not found` }, { status: 404 });
}

function conflict(message: string) {
  return HttpResponse.json({ message }, { status: 409 });
}

/** Cuerpo del listado: la cartera + el agregado RECALCULADO, nunca uno guardado a mano. */
function listBody() {
  return { subscriptions, summary: summarize(subscriptions, CURRENCY) };
}

export const businessSubscriptionsHandlers = [
  // GET business/subscriptions → cartera + agregado.
  http.get(`${API}/business/subscriptions`, () => HttpResponse.json(listBody())),

  // GET business/subscriptions/:id → una suscripción · 404 si no existe.
  http.get(`${API}/business/subscriptions/:id`, ({ params }) => {
    const sub = find(params.id);
    return sub ? HttpResponse.json(sub) : notFound('Subscription');
  }),

  // POST business/subscriptions → contratar.
  // 404 si el servicio no está en el catálogo (no se contrata lo que no se vende).
  // 409 si el cliente YA tiene una suscripción viva a ese servicio: contratar dos veces lo
  // mismo no es un alta, es un doble cobro.
  http.post(`${API}/business/subscriptions`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    const clientId = String(body.clientId ?? '');
    const serviceId = String(body.serviceId ?? '');

    // El catálogo se lee del ALMACÉN, no del JSON: un servicio recién creado tiene que
    // poder contratarse en el mismo minuto en que se crea.
    const service = readServices().find((svc) => svc.id === serviceId);
    if (!service) return notFound('Service');

    // Y el nombre del cliente, de la cartera de clientes. Antes se sacaba de una
    // suscripción previa suya, lo que hacía imposible el caso que más importa: contratarle
    // el PRIMER servicio a alguien recién dado de alta —justo el gesto que convierte un
    // lead en un cliente que paga— porque todavía no tenía ninguna de la que copiar.
    const client = readClients().find((item) => item.id === clientId);
    if (!client) return notFound('Client');

    const duplicated = subscriptions.some(
      (sub) =>
        sub.clientId === clientId &&
        sub.serviceId === serviceId &&
        (sub.status === 'active' || sub.status === 'past_due'),
    );
    if (duplicated) {
      return conflict('Client already has a live subscription to this service');
    }

    const now = new Date().toISOString().replace('.000Z', '+00:00');
    const billingPeriod = String(body.billingPeriod ?? service.billingPeriod);
    const firstCharge = typeof body.firstChargeAtUtc === 'string' ? body.firstChargeAtUtc : now;

    const created: Subscription = {
      id: `sub_${String(subscriptions.length + 1).padStart(3, '0')}_new`,
      clientId,
      clientName: client.name,
      serviceId,
      serviceName: service.name,
      listPriceCents: service.priceCents,
      agreedPriceCents:
        typeof body.agreedPriceCents === 'number' ? body.agreedPriceCents : service.priceCents,
      discount: (body.discount ?? null) as Subscription['discount'],
      currency: service.currency,
      billingPeriod: billingPeriod as Subscription['billingPeriod'],
      payment: body.payment as Subscription['payment'],
      startedAtUtc: now,
      lastChargeAtUtc: null,
      lastInvoiceId: null,
      nextChargeAtUtc: billingPeriod === 'one_time' ? null : firstCharge,
      autoRenew: body.autoRenew !== false,
      status: 'active',
      statusSinceUtc: now,
    };

    subscriptions = [...subscriptions, created];
    return HttpResponse.json(created, { status: 201 });
  }),

  // PATCH business/subscriptions/:id → precio pactado, método, periodo, renovación.
  // 409 si está cancelada: un contrato terminado no se edita, se contrata otro.
  http.patch(`${API}/business/subscriptions/:id`, async ({ params, request }) => {
    const sub = find(params.id);
    if (!sub) return notFound('Subscription');
    if (sub.status === 'canceled') {
      return conflict('A canceled subscription cannot be edited');
    }

    const patch = (await request.json()) as Partial<Subscription> & {
      discount?: never;
    };
    const updated: Subscription = { ...sub, ...patch };
    subscriptions = subscriptions.map((item) => (item.id === sub.id ? updated : item));
    return HttpResponse.json(updated);
  }),

  // POST business/subscriptions/:id/pause → sale del MRR y deja de generar cargos.
  // 409 si no estaba viva: pausar una baja no significa nada.
  http.post(`${API}/business/subscriptions/:id/pause`, ({ params }) => {
    const sub = find(params.id);
    if (!sub) return notFound('Subscription');
    if (sub.status !== 'active' && sub.status !== 'past_due') {
      return conflict('Only a live subscription can be paused');
    }
    const updated: Subscription = {
      ...sub,
      status: 'paused',
      statusSinceUtc: new Date().toISOString().replace('.000Z', '+00:00'),
      // El próximo cargo se BORRA, no se conserva «por si acaso»: una suscripción en pausa
      // que siguiera anunciando un cobro le prometería al coach dinero que no va a entrar.
      nextChargeAtUtc: null,
    };
    subscriptions = subscriptions.map((item) => (item.id === sub.id ? updated : item));
    return HttpResponse.json(updated);
  }),

  // POST business/subscriptions/:id/resume → vuelve a generar cargos.
  // El próximo cargo se recalcula desde el último cobrado, no desde la fecha de la pausa.
  http.post(`${API}/business/subscriptions/:id/resume`, ({ params }) => {
    const sub = find(params.id);
    if (!sub) return notFound('Subscription');
    if (sub.status !== 'paused') {
      return conflict('Only a paused subscription can be resumed');
    }
    const now = new Date();
    const nowIso = now.toISOString().replace('.000Z', '+00:00');
    // Se avanza el ciclo desde el último cargo hasta pasar de hoy: reanudar no puede
    // disparar de golpe los cobros de todos los meses que estuvo pausada.
    let next = sub.lastChargeAtUtc ?? nowIso;
    if (sub.billingPeriod !== 'one_time') {
      let guard = 0;
      while (new Date(next).getTime() <= now.getTime() && guard < 120) {
        next = nextChargeAfter(next, sub.billingPeriod) ?? nowIso;
        guard += 1;
      }
    }
    const updated: Subscription = {
      ...sub,
      status: 'active',
      statusSinceUtc: nowIso,
      nextChargeAtUtc: sub.billingPeriod === 'one_time' ? null : next,
    };
    subscriptions = subscriptions.map((item) => (item.id === sub.id ? updated : item));
    return HttpResponse.json(updated);
  }),

  // POST business/subscriptions/:id/cancel → baja. NO borra: es historial de facturación.
  http.post(`${API}/business/subscriptions/:id/cancel`, ({ params }) => {
    const sub = find(params.id);
    if (!sub) return notFound('Subscription');
    if (sub.status === 'canceled') {
      return conflict('Subscription is already canceled');
    }
    const updated: Subscription = {
      ...sub,
      status: 'canceled',
      statusSinceUtc: new Date().toISOString().replace('.000Z', '+00:00'),
      nextChargeAtUtc: null,
    };
    subscriptions = subscriptions.map((item) => (item.id === sub.id ? updated : item));
    return HttpResponse.json(updated);
  }),
];
