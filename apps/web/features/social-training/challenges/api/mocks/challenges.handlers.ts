// MSW handlers — SOCIAL TRAINING · RETOS (R024).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️ El AppApi NO expone hoy estos endpoints.
// Estos handlers son la spec ejecutable que permite desarrollar la pantalla de
// retos sin backend. Contrato: challenges/api/contracts/challenges.contract.ts.
//   GET  social-training/challenges            → { items, totalCount, hasMore }
//   POST social-training/challenges/{id}/join  → { challenge } (joined=true, progress=0)

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import challengesFx from './fixtures/challenges.json';

const API = getApiBaseUrl();

type ChallengeFixture = (typeof challengesFx.items)[number];

/**
 * El reto, DESLIZADO hasta que su plazo caiga sobre hoy.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * POR QUE, Y QUE PASABA SIN ESTO
 *
 * El fixture tiene retos de junio de 2026. Medido el 28-08-2026: TODOS salian
 * «Terminado», la barra de plazo no decia nada y —lo peor— el bloque «Para llegar» del
 * detalle no se pintaba NUNCA, porque `ritmoNecesario` devuelve `null` con el plazo
 * vencido. O sea: la pieza mas util de la pantalla era invisible en local.
 *
 * Un reto terminado es un estado legitimo y hay que poder verlo, asi que NO se desliza
 * todo: se conserva la DURACION de cada uno tal cual esta escrita en el fixture y se mueve
 * el bloque para que el mas largo termine dentro de dos semanas. Los que ya habian
 * acabado antes que el siguen acabados, y los que estaban en marcha siguen en marcha.
 */
function conFechasVivas(reto: ChallengeFixture): ChallengeFixture {
  const inicio = new Date(reto.startAtUtc).getTime();
  const fin = new Date(reto.endAtUtc).getTime();
  if (Number.isNaN(inicio) || Number.isNaN(fin)) return reto;

  return {
    ...reto,
    startAtUtc: new Date(inicio + DESPLAZAMIENTO).toISOString(),
    endAtUtc: new Date(fin + DESPLAZAMIENTO).toISOString(),
  };
}

/**
 * Cuanto hay que mover el bloque entero: lo que falta para que el reto que termina MAS
 * TARDE lo haga dentro de 14 dias. Se calcula una vez, no por peticion, para que dos
 * llamadas seguidas no devuelvan fechas distintas.
 */
const DESPLAZAMIENTO = (() => {
  const finales = challengesFx.items
    .map((c) => new Date(c.endAtUtc).getTime())
    .filter((t) => !Number.isNaN(t));
  if (finales.length === 0) return 0;

  // Se ancla el reto que termina ANTES, no el que termina despues: asi la mayoria queda
  // EN MARCHA. Anclando el ultimo, los cortos se quedaban todos terminados y la pantalla
  // abria con cuatro retos acabados — que es un estado legitimo pero no el que hay que
  // ver por defecto. El que termina antes lo hace dentro de 12 dias.
  return Date.now() + 12 * 86_400_000 - Math.min(...finales);
})();

export const challengesHandlers = [
  // GET social-training/challenges → { items, totalCount, hasMore }
  http.get(`${API}/social-training/challenges`, ({ request }) => {
    const url = new URL(request.url);
    const limit = Number.parseInt(url.searchParams.get('limit') || '100', 10);
    const offset = Number.parseInt(url.searchParams.get('offset') || '0', 10);

    const items = challengesFx.items.slice(offset, offset + limit).map(conFechasVivas);
    return HttpResponse.json({
      items,
      totalCount: challengesFx.items.length,
      hasMore: offset + limit < challengesFx.items.length,
    });
  }),

  // POST social-training/challenges/:challengeId/join → { challenge }
  http.post(`${API}/social-training/challenges/:challengeId/join`, ({ params }) => {
    const id = String(params.challengeId);
    const found = challengesFx.items.find((c) => c.id === id) as ChallengeFixture | undefined;
    const base: ChallengeFixture =
      found ??
      ({
        id,
        name: 'Reto',
        metric: 'distance',
        goal: 1,
        unit: 'm',
        participantCount: 0,
        joined: false,
        startAtUtc: '2026-06-01T00:00:00+00:00',
        endAtUtc: '2026-06-30T23:59:59+00:00',
      } as ChallengeFixture);
    return HttpResponse.json({
      challenge: {
        ...base,
        joined: true,
        participantCount: base.joined ? base.participantCount : base.participantCount + 1,
        progress: 0,
      },
    });
  }),
];
