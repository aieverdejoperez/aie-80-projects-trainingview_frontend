// Punto único de handlers MSW de la feature Atletas (lo consume lib/api/mocks/browser.ts).
//
// La semana vive en su propio archivo de handlers pero se sirve desde aquí: quien registra
// los mocks importa UNA lista por feature, no una por endpoint. Sin este empalme el
// contrato de la semana existía y nadie lo respondía — GET athletes/week se escapaba al
// backend real y volvía 404 (el fallo fantasma de CLAUDE.md §3).
import { athleteInvitationsHandlers } from './api/mocks/athlete-invitations.handlers';
import { athleteWeekHandlers } from './api/mocks/athlete-week.handlers';
import { athletesHandlers as rosterHandlers } from './api/mocks/athletes.handlers';

// La semana va DELANTE por el mismo motivo que `athletes/groups` va delante dentro del
// roster: `athletes/:athleteId` es un comodín y se comería `athletes/week`. MSW resuelve
// por orden de registro, así que las rutas fijas siempre preceden al comodín.
export const athletesHandlers = [
  ...athleteWeekHandlers,
  ...athleteInvitationsHandlers,
  ...rosterHandlers,
];
