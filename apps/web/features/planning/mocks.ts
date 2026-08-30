// Agregador de handlers MSW del feature planning (todas las pantallas).
import { activitiesHandlers } from './activities/api/mocks/activities.handlers';
import { trainingResourceHandlers } from './explorer/api/mocks/training-resource.handlers';
import { libraryHandlers } from './library/api/mocks/library.handlers';
import { myCoachesHandlers } from './my-coaches/api/mocks/my-coaches.handlers';
import { myTeamHandlers } from './my-team/api/mocks/my-team.handlers';
import { activityVisibilityHandlers } from './programming/api/mocks/activity-visibility.handlers';
import { programmingHandlers } from './programming/api/mocks/programming.handlers';
import { planDetailHandlers } from './seasons/api/mocks/plan-detail.handlers';
import { planVersionsHandlers } from './seasons/api/mocks/plan-versions.handlers';
import { planningCycleActionsHandlers } from './seasons/api/mocks/planning-cycle-actions.handlers';
import { seasonActionsHandlers } from './seasons/api/mocks/season-actions.handlers';
import { seasonListHandlers } from './seasons/api/mocks/season-list.handlers';
import { seasonVisibilityHandlers } from './seasons/api/mocks/season-visibility.handlers';
import { visibilityReviewHandlers } from './seasons/api/mocks/visibility-review.handlers';
import { sessionsHandlers } from './sessions/api/mocks/sessions.handlers';

export const planningHandlers = [
  ...programmingHandlers,
  ...activityVisibilityHandlers,
  ...activitiesHandlers,
  // El catálogo deportivo (sports-catalog/*) YA NO viaja con planning: es un módulo
  // compartido y sus handlers se registran directos en lib/api/mocks/{browser,server}.
  ...sessionsHandlers,
  // Doctrina Temporada≠Planificación: season/* (entidad Season) + plan/* (árbol).
  // Ciclos granulares (create/edit/delete macro/meso/micro) ANTES del detalle
  // de plan genérico: las rutas específicas (/macrocycle/:id/…) van primero.
  ...planningCycleActionsHandlers,
  // Versiones (season/:id/plan/* + plan/:id/activate) ANTES de plan/:planId.
  ...planVersionsHandlers,
  ...planDetailHandlers,
  // Acciones de temporada (lista/alta/estado).
  //
  // `seasonActionsHandlers` NO ESTABA REGISTRADO. Medido el 30-08-2026: el fichero existe
  // con `PATCH season/:id/status`, `POST season/:id/duplicate` y el borrado, y nadie lo
  // importaba — asi que en mockeado esas tres peticiones salian y no las contestaba nadie.
  // Se ve exactamente como «pulso y no pasa nada»: sin error en pantalla y sin respuesta
  // en la red. Es el tercer eslabon del fallo de la temporada que no se activa.
  ...seasonActionsHandlers,
  ...seasonVisibilityHandlers,
  ...visibilityReviewHandlers,
  ...seasonListHandlers,
  ...libraryHandlers,
  ...myCoachesHandlers,
  ...myTeamHandlers,
  ...trainingResourceHandlers,
];
