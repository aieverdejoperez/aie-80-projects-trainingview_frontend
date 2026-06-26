// Agregador de handlers MSW del feature planning (todas las pantallas).
import { activitiesHandlers } from './activities/api/mocks/activities.handlers';
import { calendarHandlers } from './calendar/api/mocks/calendar.handlers';
import { libraryHandlers } from './library/api/mocks/library.handlers';
import { myCoachesHandlers } from './my-coaches/api/mocks/my-coaches.handlers';
import { myTeamHandlers } from './my-team/api/mocks/my-team.handlers';
import { planningActionsHandlers } from './seasons/api/mocks/planning-actions.handlers';
import { planningCycleActionsHandlers } from './seasons/api/mocks/planning-cycle-actions.handlers';
import { planningDetailHandlers } from './seasons/api/mocks/planning-detail.handlers';
import { planningListHandlers } from './seasons/api/mocks/planning-list.handlers';
import { sessionsHandlers } from './sessions/api/mocks/sessions.handlers';

export const planningHandlers = [
  ...calendarHandlers,
  ...activitiesHandlers,
  ...sessionsHandlers,
  // Ciclos granulares (create/edit/delete macro/meso/micro) ANTES del detalle
  // genérico: las rutas específicas (/macrocycle/:id/…) deben evaluarse primero.
  ...planningCycleActionsHandlers,
  // Acciones del listado (delete/duplicate/status) ANTES del detalle.
  ...planningActionsHandlers,
  ...planningDetailHandlers,
  ...planningListHandlers,
  ...libraryHandlers,
  ...myCoachesHandlers,
  ...myTeamHandlers,
];
