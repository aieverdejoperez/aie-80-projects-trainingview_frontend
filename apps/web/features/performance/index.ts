// Feature performance (R016 — analítica de rendimiento).
//
// Feature PLANO (no anidado): una sola pantalla. Barrel público re-exporta
// contratos/queries (capa API-ready) + la capa UI del split view/container.
// Los handlers MSW NO se re-exportan aquí (para no arrastrar msw al bundle de
// componentes); viven en api/mocks y los registra el worker MSW por separado.

export * from './api/contracts';
export * from './api/queries';

// Capa UI (split view/container): el view es puro (B8); el container cablea el
// contrato performance. El page renderiza el container.
export type {
  PerformanceTabId,
  PerformanceViewProps,
} from './components/performance-view-props';
export { PerformanceContainer } from './components/performance-container';
export {
  TabsBar,
  PerformanceTab,
  ZonesTab,
  GoalsTab,
  AchievementsTab,
} from './components/performance-view';
