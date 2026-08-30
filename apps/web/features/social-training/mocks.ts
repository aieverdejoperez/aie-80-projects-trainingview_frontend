// Punto único de handlers MSW de social-training (lo consumen `lib/api/mocks/browser.ts`
// y `server.ts`).
//
// ─────────────────────────────────────────────────────────────────────────────
// ESTE FICHERO EXPORTABA UN ARRAY VACÍO
//
// Literalmente `export const socialTrainingHandlers = []`. Los cinco ficheros de handlers
// existían —retos, quedadas, grupos, rutas y gamificación— y ninguno estaba enchufado, así
// que TODAS las peticiones de social-training se escapaban al backend real. Medido en
// local: `FAIL http://localhost:5174/api/v1/social-training/challenges net::ERR_FAILED`.
//
// Y no saltaba nada, que es lo peor. Cada contrato del módulo envuelve su petición en
// `respaldoDeDesarrollo()`, que en desarrollo **se traga el error y sirve el fixture crudo
// con un `console.warn`**. Resultado: las pantallas parecían funcionar, con datos
// congelados, y cualquier cambio en un handler MSW era invisible —los retos salían todos
// «Terminado» porque el fixture es de junio y el handler que desliza las fechas nunca
// llegaba a ejecutarse—.
//
// EN PRODUCCIÓN ES PEOR, y por eso esto no es sólo una molestia de desarrollo:
// `respaldo-de-desarrollo.ts:48` hace `throw error` cuando `NODE_ENV === "production"`.
// Beta es un build de producción. O sea: con los handlers sin registrar y sin backend
// detrás, las cinco pantallas de social-training caen en su estado de error EN BETA.
//
// Es el tercer caso de esta misma clase esta semana (los siete handlers de atletas
// comentados en bloque, dos suites de tests que no transpilaban). Todos se leen como éxito.

import { challengesHandlers } from './challenges/api/mocks/challenges.handlers';
import { leagueHandlers } from './challenges/api/mocks/league.handlers';
import { eventsHandlers } from './events/api/mocks/events.handlers';
import { gamificationHandlers } from './gamification/api/mocks/gamification.handlers';
import { groupsHandlers } from './groups/api/mocks/groups.handlers';
import { routesHandlers } from './routes/api/mocks/routes.handlers';

export const socialTrainingHandlers = [
  ...challengesHandlers,
  ...leagueHandlers,
  ...eventsHandlers,
  ...groupsHandlers,
  ...routesHandlers,
  ...gamificationHandlers,
];
