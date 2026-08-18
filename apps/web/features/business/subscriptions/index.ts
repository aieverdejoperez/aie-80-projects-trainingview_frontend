// Sub-feature business/subscriptions — el vínculo cliente ↔ servicio con su ciclo de cobro.
//
// No tiene pantalla propia (todavía): es el MODELO DE DOMINIO que le faltaba al gestor de
// negocio y del que se alimenta el Resumen para contestar a quién, cuánto, cuándo y cómo
// se cobra. Las reglas de cálculo (normalización a mes, MRR, salud del medio de pago) viven
// en `lib/subscription-billing.ts` y son puras: las comparten mock, test y containers.
export * from './api/contracts/business-subscriptions.contract';
export * from './api/queries';
export {
  breakdownByMethod,
  daysBetween,
  isLive,
  monthKey,
  monthlyValueCents,
  mrrCents,
  needsAttention,
  nextChargeAfter,
  summarize,
  willFail,
} from './lib/subscription-billing';
