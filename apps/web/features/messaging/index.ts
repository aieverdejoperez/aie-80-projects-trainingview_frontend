// Feature messaging (R010 — mensajería coach ↔ atleta, pantalla /messages).
//
// Feature PLANO (no anidado): una sola pantalla con sub-recursos (hilos + mensajes).
// Barrel público re-exporta la capa API-ready (contratos Zod + query hooks). Los
// handlers MSW NO se re-exportan aquí (para no arrastrar msw al bundle de
// componentes); viven en api/mocks y se agregan en `./mocks` (lo cablea el worker
// MSW por separado).

export * from './api/contracts';
export * from './api/queries';
// Capa UI (split view/container): view puro (B8) + container que cablea el contrato.
export type { MessagingViewProps } from './components/messaging-view-props';
export { MessagingContainer } from './components/messaging-container';
