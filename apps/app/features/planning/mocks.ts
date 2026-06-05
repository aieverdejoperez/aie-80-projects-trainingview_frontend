// Agregador de handlers MSW del feature planning (todas las pantallas).
import { activitiesHandlers } from './activities/api/mocks/activities.handlers';
import { calendarHandlers } from './calendar/api/mocks/calendar.handlers';
import { planningDetailHandlers } from './seasons/api/mocks/planning-detail.handlers';
import { sessionsHandlers } from './sessions/api/mocks/sessions.handlers';

export const planningHandlers = [
  ...calendarHandlers,
  ...activitiesHandlers,
  ...sessionsHandlers,
  ...planningDetailHandlers,
];
