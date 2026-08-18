// Agregador de handlers MSW del feature social-training (todas las pantallas).
// Separado del barrel público (index.ts) para no arrastrar msw al bundle de
// componentes. El worker MSW importa `socialTrainingHandlers` desde aquí.
import { challengesHandlers } from './challenges/api/mocks/challenges.handlers';
import { eventsHandlers } from './events/api/mocks/events.handlers';
import { gamificationHandlers } from './gamification/api/mocks/gamification.handlers';
import { groupsHandlers } from './groups/api/mocks/groups.handlers';
import { routesHandlers } from './routes/api/mocks/routes.handlers';

export const socialTrainingHandlers = [
  ...groupsHandlers,
  ...challengesHandlers,
  ...routesHandlers,
  ...eventsHandlers,
  ...gamificationHandlers,
];
