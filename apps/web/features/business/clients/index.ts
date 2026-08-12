// Sub-feature business/clients — cartera del coach (ciclo de vida, valor y riesgo).
// Capa de datos API-ready (FE-first) + UI (split view/container).
export * from './api/contracts/business-clients.contract';
export * from './api/queries';
// Reglas del ciclo de vida (antigüedad, MRR normalizado, candidatos a subir de plan).
export * from './lib/client-lifecycle';
// Capa UI (split view/container): view puro (B8) + container que cablea el contrato.
export type {
  ClientsViewProps,
  ClientSort,
} from './components/clients-view-props';
export { ClientsContainer } from './components/clients-container';
// Ficha del cliente (/business/clients/[clientId]): su valor, su ciclo de vida y —lo que
// no existía en ninguna otra pantalla— la gestión de sus suscripciones.
export type {
  ClientDetailViewProps,
  SubscriptionAction,
} from './components/client-detail-view-props';
export { ClientDetailContainer } from './components/client-detail-container';
