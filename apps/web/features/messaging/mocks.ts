// Agregador de handlers MSW del feature messaging (separado del barrel público
// `index.ts` para no arrastrar msw al bundle de componentes). El worker MSW
// importa de `@/features/messaging/mocks`; el orquestador lo cablea con un solo
// import en lib/api/mocks/browser.ts.

export { messagingHandlers } from "./api/mocks";
