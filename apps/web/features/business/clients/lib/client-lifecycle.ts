// client-lifecycle.ts — derivaciones del CICLO DE VIDA de un cliente.
//
// Vive fuera del view a propósito: son reglas de negocio (qué es «riesgo alto», quién es
// candidato a subir de plan, cómo se normaliza un plan trimestral a euros/mes), no
// decisiones de pintado. Mismo papel que `features/athletes/lib/athlete-health.ts`.
// Sin dependencias de React ni de api/: se puede testear en aislamiento.

import type {
  BillingCycle,
  BusinessClient,
  ClientRisk,
  ClientStatus,
} from '../api/contracts/business-clients.contract';

/**
 * El embudo, en orden. Es el orden en que se pintan los pasos y en que se recorre el
 * ciclo: lead → prueba → activo → pausa → baja. Declarado UNA vez para que la cabecera,
 * el filtro y la ordenación no puedan discrepar.
 */
export const LIFECYCLE_ORDER = ['lead', 'trial', 'active', 'paused', 'churned'] as const;

/**
 * Color del punto de estado. Sólo se tiñe lo que exige una decisión:
 * activo = verde (todo bien), pausa = ámbar (ojo), baja = rojo (se perdió).
 * Lead y prueba van en gris de rótulo: todavía no son dinero, no merecen color.
 */
export const STATUS_DOT: Record<ClientStatus, string> = {
  lead: 'var(--color-label)',
  trial: 'var(--color-label)',
  active: 'var(--color-success)',
  paused: 'var(--color-warn)',
  churned: 'var(--color-danger)',
};

/** Color del riesgo de fuga. El bajo NO se colorea: lo normal no se señala. */
export const RISK_COLOR: Record<ClientRisk, string> = {
  low: 'var(--color-label)',
  medium: 'var(--color-warn)',
  high: 'var(--color-danger)',
};

/** Peso del riesgo para ordenar la cartera de peor a mejor. */
export const RISK_WEIGHT: Record<ClientRisk, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

/** Meses cumplidos desde el alta. Antigüedad = confianza ganada, y es una columna. */
export function seniorityMonths(joinedAtUtc: string, now: Date = new Date()): number {
  const joined = new Date(joinedAtUtc);
  const months =
    (now.getFullYear() - joined.getFullYear()) * 12 + (now.getMonth() - joined.getMonth());
  return Math.max(0, months);
}

/**
 * Precio del plan normalizado a EUROS/MES (en céntimos). Sin esto no se pueden comparar
 * un mensual de 90 € con un trimestral de 240 €: el segundo vale más al mes.
 */
export function monthlyPriceCents(client: BusinessClient): number {
  if (client.planPriceCents === null || client.billingCycle === null) return 0;
  const divisor: Record<BillingCycle, number> = {
    monthly: 1,
    quarterly: 3,
    yearly: 12,
    one_off: 0, // un pago único no es recurrente: no aporta MRR.
  };
  const d = divisor[client.billingCycle];
  return d === 0 ? 0 : Math.round(client.planPriceCents / d);
}

/**
 * Candidato a SUBIR DE PLAN: cliente activo, sin riesgo, que entrena mucho más de lo que
 * paga. Doce sesiones en 30 días es entrenar casi cada dos días; si además está en el
 * tramo bajo de precio (< 120 €/mes), el plan se le queda corto. Es la otra mitad del
 * trabajo de esta pantalla —la de ganar dinero, no sólo la de no perderlo.
 */
export const UPSELL_SESSIONS_THRESHOLD = 12;
export const UPSELL_PRICE_CEILING_CENTS = 12000;

export function isUpsellCandidate(client: BusinessClient): boolean {
  return (
    client.status === 'active' &&
    client.churnRisk === 'low' &&
    client.sessionsLast30 >= UPSELL_SESSIONS_THRESHOLD &&
    monthlyPriceCents(client) > 0 &&
    monthlyPriceCents(client) < UPSELL_PRICE_CEILING_CENTS
  );
}

/**
 * El riesgo sólo se muestra donde significa algo: en un lead o en una baja no hay nada
 * que retener. Devolver `null` deja la celda vacía en vez de mentir con un «Bajo».
 */
export function visibleRisk(client: BusinessClient): ClientRisk | null {
  if (client.status === 'lead' || client.status === 'churned') return null;
  return client.churnRisk;
}
