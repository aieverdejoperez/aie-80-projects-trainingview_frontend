// MSW handlers — BUSINESS / clients (cartera: listado / alta / detalle / patch).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️ El AppApi NO expone hoy business/*. Estos handlers son
// la SPEC EJECUTABLE del backend que falta: implementan la semántica del contrato (nacer
// `lead`, 409 por correo repetido, resumen del embudo recalculado) en vez de devolver un
// JSON fijo. Contrato: features/business/clients/api/contracts/business-clients.contract.ts.
//
// DOS COSAS QUE CAMBIAN RESPECTO A LA VERSIÓN ANTERIOR
//
// · LA CARTERA GUARDA ESTADO. Antes el fixture se servía tal cual y no había alta: no se
//   podía dar de alta a nadie. Ahora la cartera vive en memoria, el POST añade de verdad y
//   el cliente nuevo aparece en la lista siguiente.
// · EL RESUMEN SE RECALCULA. Era un objeto escrito a mano dentro del fixture, así que en
//   cuanto se diera de alta a alguien el embudo habría dicho «17 clientes» sobre una lista
//   de 18. Ahora se deriva de la propia cartera —y el MRR, de las suscripciones vivas, que
//   es la misma fuente que usan el Resumen y Servicios. Tres pantallas, un solo número.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import { readSubscriptionsFixture } from '../../../subscriptions/api/mocks/business-subscriptions.handlers';
import { isLive, monthlyValueCents } from '../../../subscriptions/lib/subscription-billing';
import type { BusinessClient, ClientsSummary } from '../contracts/business-clients.contract';
import { CLIENTS_CURRENCY, readClients, resetClientsStore, writeClients } from './clients-store';

const API = getApiBaseUrl();

/** Reinicio de la cartera. Sólo lo usan los tests para no arrastrar estado entre bloques. */
export function resetClientsFixture(): void {
  resetClientsStore();
}

/**
 * Recuentos del embudo + MRR, DERIVADOS.
 *
 * El MRR no se cuenta sumando `planPriceCents` de la cartera: se toma de las suscripciones
 * vivas normalizadas a mes, que es LA definición (subscription-billing.ts). Si se calculara
 * aquí a mano, un plan trimestral entraría por su importe completo y esta pantalla diría un
 * MRR distinto del que dice el Resumen —el defecto que el modelo de suscripciones vino a
 * arreglar.
 */
function summarize(clients: BusinessClient[]): ClientsSummary {
  const subscriptions = readSubscriptionsFixture();
  const count = (status: BusinessClient['status']) =>
    clients.filter((client) => client.status === status).length;

  return {
    total: clients.length,
    lead: count('lead'),
    trial: count('trial'),
    active: count('active'),
    paused: count('paused'),
    churned: count('churned'),
    mrrCents: subscriptions.filter(isLive).reduce((acc, sub) => acc + monthlyValueCents(sub), 0),
    atRisk: clients.filter((client) => client.churnRisk === 'high').length,
  };
}

function listBody() {
  const clients = readClients();
  return { clients, currency: CLIENTS_CURRENCY, summary: summarize(clients) };
}

function notFound() {
  return HttpResponse.json({ message: 'Client not found' }, { status: 404 });
}

export const businessClientsHandlers = [
  // GET business/clients → cartera + resumen del embudo recalculado.
  http.get(`${API}/business/clients`, () => HttpResponse.json(listBody())),

  // POST business/clients → 201 con el cliente creado · 409 si el correo ya está en cartera.
  //
  // Nace `lead` SIEMPRE, sin plan, sin LTV y con riesgo `low`: nada de eso se teclea, todo
  // sale de lo que el cliente haga después. El porqué está en la cabecera del contrato.
  http.post(`${API}/business/clients`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    const email = String(body.email ?? '')
      .trim()
      .toLowerCase();
    const clients = readClients();

    // Duplicar una persona parte su historial en dos y descuadra el LTV de la cartera.
    if (clients.some((client) => client.email.toLowerCase() === email)) {
      return HttpResponse.json({ message: 'Email already in use' }, { status: 409 });
    }

    const nowIso = new Date().toISOString().replace('.000Z', '+00:00');
    const created: BusinessClient = {
      id: `cli_${String(clients.length + 1).padStart(3, '0')}_new`,
      name: String(body.name ?? '').trim(),
      email,
      avatarUrl: null,
      status: 'lead',
      plan: null,
      planPriceCents: null,
      billingCycle: null,
      joinedAtUtc: nowIso,
      renewsOnUtc: null,
      // Un contacto recién creado no ha tenido ocasión de dar señales todavía: su última
      // actividad es el propio alta, no `null` (que la tabla leería como «nunca apareció»).
      lastActivityUtc: nowIso,
      lifetimeValueCents: 0,
      churnRisk: 'low',
      sessionsLast30: 0,
    };

    writeClients([...clients, created]);
    return HttpResponse.json(created, { status: 201 });
  }),

  // GET business/clients/:id → BusinessClient (404 si no existe).
  http.get(`${API}/business/clients/:id`, ({ params }) => {
    const client = readClients().find((item) => item.id === params.id);
    return client ? HttpResponse.json(client) : notFound();
  }),

  // PATCH business/clients/:id → merge superficial de status/plan/churnRisk.
  http.patch(`${API}/business/clients/:id`, async ({ params, request }) => {
    const clients = readClients();
    const client = clients.find((item) => item.id === params.id);
    if (!client) return notFound();

    const patch = (await request.json()) as Partial<BusinessClient>;
    const updated: BusinessClient = { ...client, ...patch };
    writeClients(clients.map((item) => (item.id === client.id ? updated : item)));
    return HttpResponse.json(updated);
  }),
];
