// Reglas de cálculo del ciclo de cobro. PURO: sin red, sin React, sin fechas implícitas
// (el «hoy» siempre entra por parámetro).
//
// Existe como módulo aparte porque las MISMAS reglas las necesitan tres consumidores que no
// pueden verse entre sí: el mock MSW (que hace de backend), el test que fija la semántica, y
// el container que prepara el view. Si cada uno normalizara el MRR a su manera acabaríamos
// con tres MRR distintos en tres pantallas —que es exactamente el problema que este modelo
// venía a resolver.

import {
  LIVE_SUBSCRIPTION_STATUSES,
  type PaymentMethodBreakdown,
  type Subscription,
  type SubscriptionPaymentMethod,
  type SubscriptionsSummary,
} from '../api/contracts/business-subscriptions.contract';

/** Meses que dura cada periodo de facturación. `one_time` no se repite: no tiene periodo. */
const MONTHS_PER_PERIOD: Record<string, number | null> = {
  one_time: null,
  monthly: 1,
  quarterly: 3,
  yearly: 12,
};

/** ¿Cuenta esta suscripción en el ingreso recurrente? (activa o impagada: el servicio se presta). */
export function isLive(sub: Subscription): boolean {
  return LIVE_SUBSCRIPTION_STATUSES.includes(sub.status);
}

/**
 * Valor MENSUAL de una suscripción, en céntimos.
 *
 * Un plan trimestral de 240 € no son 240 €/mes ni 240 € en el mes que toca cobrarlo: son
 * 80 €/mes de ingreso recurrente. Sin esta normalización el MRR daría un diente de sierra
 * y compararlo con el mes anterior no significaría nada.
 *
 * Un pago único aporta 0: es ingreso, pero no RECURRENTE. Meterlo inflaría el MRR con
 * dinero que no volverá el mes que viene.
 */
export function monthlyValueCents(sub: Subscription): number {
  const months = MONTHS_PER_PERIOD[sub.billingPeriod];
  if (months === null || months === undefined) return 0;
  return Math.round(sub.agreedPriceCents / months);
}

/** MRR: suma normalizada a mes de las suscripciones vivas. LA definición, en un sitio. */
export function mrrCents(subs: readonly Subscription[]): number {
  return subs.filter(isLive).reduce((acc, sub) => acc + monthlyValueCents(sub), 0);
}

/**
 * ¿Va a fallar el próximo cargo automático?
 *
 * `expiring` NO cuenta como fallo inminente: la tarjeta caduca DESPUÉS del cargo siguiente,
 * así que ese cargo entra. Es un aviso, no una incidencia — y confundirlos haría que el
 * contador de «cobros que van a fallar» gritara por cosas que no fallan.
 */
export function willFail(sub: Subscription): boolean {
  if (!sub.payment.automatic) return false;
  return sub.payment.health === 'expired' || sub.payment.health === 'missing';
}

/** ¿El medio de pago necesita atención, aunque el próximo cargo aún pase? */
export function needsAttention(sub: Subscription): boolean {
  return sub.payment.health !== 'ok';
}

/** Días naturales entre dos instantes, redondeando hacia arriba (hoy = 0, mañana = 1). */
export function daysBetween(fromIso: string | Date, toIso: string): number {
  const from = typeof fromIso === 'string' ? new Date(fromIso) : fromIso;
  const to = new Date(toIso);
  const fromDay = Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate());
  const toDay = Date.UTC(to.getUTCFullYear(), to.getUTCMonth(), to.getUTCDate());
  return Math.round((toDay - fromDay) / 86_400_000);
}

/** Avanza una fecha ISO el periodo de la suscripción. Devuelve null para el pago único. */
export function nextChargeAfter(iso: string, billingPeriod: string): string | null {
  const months = MONTHS_PER_PERIOD[billingPeriod];
  if (months === null || months === undefined) return null;
  const date = new Date(iso);
  date.setUTCMonth(date.getUTCMonth() + months);
  return date.toISOString().replace('.000Z', '+00:00');
}

/** Clave YYYY-MM de un instante ISO, en UTC. */
export function monthKey(iso: string | Date): string {
  const date = typeof iso === 'string' ? new Date(iso) : iso;
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

/** Orden fijo de los métodos: de «se cobra solo» a «hay que ir a por él». */
const METHOD_ORDER: readonly SubscriptionPaymentMethod[] = [
  'direct_debit',
  'card',
  'transfer',
  'cash',
];

/** Desglose del MRR por forma de cobro. Sólo aparecen los métodos con suscripciones vivas. */
export function breakdownByMethod(subs: readonly Subscription[]): PaymentMethodBreakdown[] {
  const live = subs.filter(isLive);
  return METHOD_ORDER.map((method) => {
    const ofMethod = live.filter((sub) => sub.payment.method === method);
    return {
      method,
      subscriptions: ofMethod.length,
      monthlyCents: ofMethod.reduce((acc, sub) => acc + monthlyValueCents(sub), 0),
      automatic: ofMethod.filter((sub) => sub.payment.automatic).length,
    };
  }).filter((row) => row.subscriptions > 0);
}

/** Agregado completo de la cartera de suscripciones. */
export function summarize(subs: readonly Subscription[], currency: string): SubscriptionsSummary {
  const live = subs.filter(isLive);
  const automatic = live.filter((sub) => sub.payment.automatic);
  const manual = live.filter((sub) => !sub.payment.automatic);
  return {
    currency,
    mrrCents: mrrCents(subs),
    automaticMrrCents: automatic.reduce((acc, sub) => acc + monthlyValueCents(sub), 0),
    manualMrrCents: manual.reduce((acc, sub) => acc + monthlyValueCents(sub), 0),
    active: subs.filter((sub) => sub.status === 'active').length,
    pastDue: subs.filter((sub) => sub.status === 'past_due').length,
    paused: subs.filter((sub) => sub.status === 'paused').length,
    canceled: subs.filter((sub) => sub.status === 'canceled').length,
    atRiskOfFailure: live.filter(needsAttention).length,
    byMethod: breakdownByMethod(subs),
  };
}
