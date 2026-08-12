// Handlers MSW de la feature. Se agregan aparte del barrel público para no arrastrar
// `msw` al bundle de los componentes (mismo patrón que el resto de features).
export { accessGrantsHandlers } from "./api/mocks/access-grants.handlers";
