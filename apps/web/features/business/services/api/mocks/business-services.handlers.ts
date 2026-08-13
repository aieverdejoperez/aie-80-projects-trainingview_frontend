// MSW handlers — BUSINESS / services (catálogo: listado / alta / patch / borrado).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️ El AppApi NO expone hoy business/*. Estos handlers son
// la SPEC EJECUTABLE del backend que falta: no devuelven un JSON fijo, IMPLEMENTAN la
// semántica que el contrato declara (grandfathering del precio, 409 al borrar un servicio
// contratado, recuento de plazas). El test hermano fija esa semántica y sirve igual para
// validar el backend real el día que exista.
//
// Contrato: features/business/services/api/contracts/business-services.contract.ts
//
// DOS COSAS QUE ANTES ERAN MENTIRA Y AHORA NO
//
// · EL CATÁLOGO NO GUARDABA NADA. El POST devolvía el eco del body y el servicio se
//   evaporaba: creabas «Plan Invierno», la lista se recargaba y no estaba. Ahora el
//   catálogo vive en memoria y las mutaciones lo modifican, así que crear, editar y
//   archivar se NOTAN en la petición siguiente.
// · `liveSubscriptions` SE DERIVA, no se guarda. Sale de la cartera real de suscripciones
//   (la misma que ve el Resumen), porque un contador escrito a mano en un fixture se queda
//   viejo en cuanto alguien cancela —y entonces el catálogo diría «11 personas dentro» de
//   un servicio que ya no tiene a nadie, que es justo el tipo de mentira que hace que el
//   coach deje de fiarse de la pantalla.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import { readSubscriptionsFixture } from '../../../subscriptions/api/mocks/business-subscriptions.handlers';
import { isLive } from '../../../subscriptions/lib/subscription-billing';
import type { BusinessService } from '../contracts/business-services.contract';
import {
  type StoredService,
  readServices,
  resetServicesStore,
  writeServices,
} from './services-store';

const API = getApiBaseUrl();

/** Reinicio del catálogo. Sólo lo usan los tests para no arrastrar estado entre bloques. */
export function resetServicesFixture(): void {
  resetServicesStore();
}

/** Suscripciones de un servicio, partidas en vivas y totales (histórico incluido). */
function subscriptionCounts(serviceId: string): {
  live: number;
  total: number;
} {
  const all = readSubscriptionsFixture().filter((sub) => sub.serviceId === serviceId);
  return { live: all.filter(isLive).length, total: all.length };
}

/** Servicio tal y como sale por la API: lo guardado + el recuento derivado. */
function toResponse(service: StoredService): BusinessService {
  return { ...service, liveSubscriptions: subscriptionCounts(service.id).live };
}

function notFound() {
  return HttpResponse.json({ message: 'Service not found' }, { status: 404 });
}

export const businessServicesHandlers = [
  // GET business/services → { services: BusinessService[] } con el recuento derivado.
  http.get(`${API}/business/services`, () =>
    HttpResponse.json({ services: readServices().map(toResponse) }),
  ),

  // POST business/services → 201 con el servicio creado.
  // Nace con cero suscripciones: no se acepta `liveSubscriptions` del cliente.
  http.post(`${API}/business/services`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    const services = readServices();
    const created: StoredService = {
      id: `svc_${String(services.length + 1).padStart(3, '0')}_new`,
      name: String(body.name ?? ''),
      description: String(body.description ?? ''),
      priceCents: Number(body.priceCents ?? 0),
      currency: String(body.currency ?? 'EUR'),
      billingPeriod: body.billingPeriod as StoredService['billingPeriod'],
      active: body.active !== false,
      capacity: typeof body.capacity === 'number' ? body.capacity : null,
    };
    writeServices([...services, created]);
    return HttpResponse.json(toResponse(created), { status: 201 });
  }),

  // PATCH business/services/:id → 200 con el servicio actualizado · 404 si no existe.
  //
  // GRANDFATHERING: cambiar `priceCents` mueve el precio de CATÁLOGO y nada más. Las
  // suscripciones vivas conservan su `agreedPriceCents`, que es lo que el cliente pactó.
  // Sólo con `applyPriceToExisting: true` el backend real reescribiría además esos precios
  // (y avisaría a esos clientes). El mock no toca la cartera ni en ese caso: se limita a
  // reconocer la instrucción, porque inventar aquí una reescritura de precios pactados
  // haría que el MRR del Resumen saltara sin que nadie hubiera avisado a nadie.
  http.patch(`${API}/business/services/:id`, async ({ params, request }) => {
    const services = readServices();
    const current = services.find((service) => service.id === params.id);
    if (!current) return notFound();

    const { applyPriceToExisting: _applyPriceToExisting, ...patch } =
      (await request.json()) as Record<string, unknown> & {
        applyPriceToExisting?: boolean;
      };

    const updated: StoredService = { ...current, ...patch } as StoredService;
    writeServices(services.map((service) => (service.id === current.id ? updated : service)));
    return HttpResponse.json(toResponse(updated));
  }),

  // DELETE business/services/:id → 204 · 404 · 409.
  //
  // 409 si el servicio tiene CUALQUIER suscripción, viva o cancelada: las facturas emitidas
  // la referencian y borrar el servicio las dejaría apuntando a un concepto inexistente.
  // Lo que sí puede hacer el coach es archivarlo (PATCH active:false), y el cuerpo del 409
  // lleva los recuentos para que la pantalla pueda ofrecérselo en vez de dar un error mudo.
  http.delete(`${API}/business/services/:id`, ({ params }) => {
    const services = readServices();
    const service = services.find((item) => item.id === params.id);
    if (!service) return notFound();

    const counts = subscriptionCounts(service.id);
    if (counts.total > 0) {
      return HttpResponse.json(
        {
          message: 'Service has subscriptions and cannot be deleted',
          liveSubscriptions: counts.live,
          totalSubscriptions: counts.total,
        },
        { status: 409 },
      );
    }

    writeServices(services.filter((item) => item.id !== service.id));
    return new HttpResponse(null, { status: 204 });
  }),
];
