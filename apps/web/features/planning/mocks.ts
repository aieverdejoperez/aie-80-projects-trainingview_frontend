// Agregador de handlers MSW del feature planning (todas las pantallas).
import { sportsCatalogHandlers } from '@/shared/sports-catalog/sports-catalog.handlers';
import { activitiesHandlers } from './activities/api/mocks/activities.handlers';
import { sportsDisciplinesHandlers } from './activities/api/mocks/sports-disciplines.handlers';
import { activityVisibilityHandlers } from './calendar/api/mocks/activity-visibility.handlers';
import { calendarHandlers } from './calendar/api/mocks/calendar.handlers';
import { libraryHandlers } from './library/api/mocks/library.handlers';
import { myCoachesHandlers } from './my-coaches/api/mocks/my-coaches.handlers';
import { myTeamHandlers } from './my-team/api/mocks/my-team.handlers';
import { planDetailHandlers } from './seasons/api/mocks/plan-detail.handlers';
import { planVersionsHandlers } from './seasons/api/mocks/plan-versions.handlers';
import { planificationVisibilityHandlers } from './seasons/api/mocks/planification-visibility.handlers';
import { planningCycleActionsHandlers } from './seasons/api/mocks/planning-cycle-actions.handlers';
import { seasonListHandlers } from './seasons/api/mocks/season-list.handlers';
import { seasonVisibilityHandlers } from './seasons/api/mocks/season-visibility.handlers';
import { sessionsHandlers } from './sessions/api/mocks/sessions.handlers';

export const planningHandlers = [
  ...calendarHandlers,
  ...activityVisibilityHandlers,
  ...activitiesHandlers,
  // Catálogo de deportes y disciplinas (sports-catalog/*).
  ...sportsCatalogHandlers,
  ...sportsDisciplinesHandlers,
  ...sessionsHandlers,
  // Doctrina Temporada≠Planificación: season/* (entidad Season) + plan/* (árbol).
  // Ciclos granulares (create/edit/delete macro/meso/micro) ANTES del detalle
  // de plan genérico: las rutas específicas (/macrocycle/:id/…) van primero.
  ...planningCycleActionsHandlers,
  // Versiones (season/:id/plan/* + plan/:id/activate) ANTES de plan/:planId.
  ...planVersionsHandlers,
  ...planDetailHandlers,
  // Acciones de temporada (lista/alta).
  ...seasonVisibilityHandlers,
  ...planificationVisibilityHandlers,
  ...seasonListHandlers,
  ...libraryHandlers,
  ...myCoachesHandlers,
  ...myTeamHandlers,
];
