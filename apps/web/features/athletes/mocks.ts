import { athleteInvitationsHandlers } from './api/mocks/athlete-invitations.handlers';
// Punto único de handlers MSW de la feature Atletas (lo consume lib/api/mocks/browser.ts).
//
// La semana vive en su propio archivo de handlers pero se sirve desde aquí: quien registra
// los mocks importa UNA lista por feature, no una por endpoint. Sin este empalme el
// contrato de la semana existía y nadie lo respondía — GET athletes/week se escapaba al
// backend real y volvía 404 (el fallo fantasma de CLAUDE.md §3).
import { athleteInviteCandidatesHandlers } from './api/mocks/athlete-invite-candidates.handlers';
import { athleteWeekHandlers } from './api/mocks/athlete-week.handlers';
import { athletesHandlers as rosterHandlers } from './api/mocks/athletes.handlers';

// La semana va DELANTE por el mismo motivo que `athletes/groups` va delante dentro del
// roster: `athletes/:athleteId` es un comodín y se comería `athletes/week`. MSW resuelve
// por orden de registro, así que las rutas fijas siempre preceden al comodín.
//
// El buscador de candidatos va antes que las invitaciones por la misma regla: es una
// subruta de `athletes/invitations` y las rutas más específicas se registran primero.
export const athletesHandlers = [
  ...athleteWeekHandlers,
  ...athleteInviteCandidatesHandlers,
  ...athleteInvitationsHandlers,
  ...rosterHandlers,
];
