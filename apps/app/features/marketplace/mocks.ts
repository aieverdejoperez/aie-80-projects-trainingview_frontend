// Agregador de handlers MSW del feature marketplace (separado del barrel público
// para no arrastrar msw al bundle de componentes). El worker MSW importa de aquí.

export { marketplaceHandlers } from './api/mocks';
