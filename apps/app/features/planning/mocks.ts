// Agregador de handlers MSW del feature planning (todas las pantallas).
import { activitiesHandlers } from './activities/api/mocks/activities.handlers';
import { calendarHandlers } from './calendar/api/mocks/calendar.handlers';
import { libraryHandlers } from './library/api/mocks/library.handlers';
import { myCoachesHandlers } from './my-coaches/api/mocks/my-coaches.handlers';
import { myTeamHandlers } from './my-team/api/mocks/my-team.handlers';
import { planningDetailHandlers } from './seasons/api/mocks/planning-detail.handlers';
import { planningListHandlers } from './seasons/api/mocks/planning-list.handlers';
import { sessionsHandlers } from './sessions/api/mocks/sessions.handlers';

export const planningHandlers = [
  ...calendarHandlers,
  ...activitiesHandlers,
  ...sessionsHandlers,
  ...planningDetailHandlers,
  ...planningListHandlers,
  ...libraryHandlers,
  ...myCoachesHandlers,
  ...myTeamHandlers,
];
