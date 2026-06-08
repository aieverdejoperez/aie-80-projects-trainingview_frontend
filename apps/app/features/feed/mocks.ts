// Agregador de handlers MSW del feature feed (separado del barrel público
// para no arrastrar msw al bundle de componentes). El worker MSW importa de aquí.

export { feedHandlers } from './api/mocks';
