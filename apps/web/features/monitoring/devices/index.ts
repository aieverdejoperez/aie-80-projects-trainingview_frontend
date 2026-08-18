// Sub-feature monitoring/devices — dispositivos (pantalla pivote R021).
export * from './api/contracts';
export * from './api/queries';
// Capa UI (split view/container): view puro (B8) + container que cablea el contrato.
export type { DevicesViewProps } from './components/devices-view-props';
export { DevicesContainer } from './components/devices-container';
