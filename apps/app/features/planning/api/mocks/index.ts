// Barrel — handlers MSW del feature planning (calendario / sesiones / actividades / temporadas).
// Agrega todos los handlers del feature en un solo array consumido por el worker MSW.

import { activitiesHandlers } from './activities.handlers';
import { calendarHandlers } from './handlers';
import { planningDetailHandlers } from './planning-detail.handlers';
import { sessionsHandlers } from './sessions.handlers';

export const planningHandlers = [
  ...calendarHandlers,
  ...activitiesHandlers,
  ...sessionsHandlers,
  ...planningDetailHandlers,
];
