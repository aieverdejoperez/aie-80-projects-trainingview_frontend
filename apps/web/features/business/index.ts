// Barrel público del feature business (gestor de negocio del coach).
// Re-exporta contratos/queries de cada sub-feature (pantalla). Los handlers MSW
// viven en './mocks' (no aquí, para no meter msw en el bundle de componentes).
//
// 6 pantallas: dashboard (R029), clients (R030), services (R031), billing (R032),
// reports (R034), marketing (R035). Capa de datos API-ready (FE-first); UI pendiente
// de diseño (Laurent).
export * from "./dashboard";
export * from "./clients";
export * from "./services";
export * from "./subscriptions";
export * from "./billing";
export * from "./reports";
export * from "./marketing";
