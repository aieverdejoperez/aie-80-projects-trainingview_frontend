// Barrel público del feature monitoring (monitorización de entrenamiento).
// Re-exporta cada sub-feature (pantalla). Los handlers MSW viven en './mocks'
// (no aquí, para no meter msw en el bundle de componentes).
//
// 5 pantallas: outdoor (R018) · indoor (R019) · test (R020) · devices (R021) ·
// streaming (R022). devices es la pantalla pivote.
export * from './devices';
export * from './outdoor';
export * from './indoor';
export * from './test';
export * from './streaming';
