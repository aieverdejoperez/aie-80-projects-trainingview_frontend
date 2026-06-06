// Feature marketplace (R042 — catálogo de productos + carrito + checkout).
//
// Feature PLANO (no anidado): una sola pantalla (/marketplace) con sub-recursos
// (products / cart / checkout). Barrel público re-exporta la capa API-ready
// (contratos + queries). Los handlers MSW NO se re-exportan aquí (para no arrastrar
// msw al bundle de componentes); viven en api/mocks y se agregan en `./mocks`.

export * from './api/contracts';
export * from './api/queries';
