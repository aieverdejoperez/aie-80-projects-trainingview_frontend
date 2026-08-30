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

  // Se ancla el SEGUNDO que termina antes, no el primero ni el ultimo.
  //
  // Anclando el ULTIMO, los cortos se quedaban todos terminados y la pantalla abria con
  // cuatro retos acabados. Anclando el PRIMERO no quedaba ninguno terminado, y entonces
  // «Ver historico» (`19150:7865`) no tenia nada que enseñar nunca y el chip «Terminado»
  // no se veia jamas: dos estados que existen en el codigo y que ninguna pantalla
  // ejercitaba. Con el segundo, uno queda atras —el historico— y el resto en marcha, que
  // son los dos estados que el nodo dibuja.
  const orden = [...finales].sort((a, b) => a - b);
  const ancla = orden[1] ?? orden[0] ?? 0;
  return Date.now() + 12 * 86_400_000 - ancla;
})();

/**
 * Los retos CREADOS desde «Crear un reto» (`19150:7777`).
 *
 * Van aparte de los del fixture por una razón concreta: a los del fixture se les DESLIZA la
 * fecha para que caigan sobre hoy, y a uno recién creado no se le puede tocar el plazo que
 * acaba de elegir su autor. Deslizarlo daría un reto que se crea «para el 15 de septiembre»
 * y aparece terminando otro día.
 */
const creados: ChallengeFixture[] = [];

export const challengesHandlers = [
  // GET social-training/challenges → { items, totalCount, hasMore }
  http.get(`${API}/social-training/challenges`, ({ request }) => {
    const url = new URL(request.url);
    const limit = Number.parseInt(url.searchParams.get('limit') || '100', 10);
    const offset = Number.parseInt(url.searchParams.get('offset') || '0', 10);

    // Los creados van DELANTE: acabas de hacerlo, es lo primero que quieres ver.
    const todos = [...creados, ...challengesFx.items.map(conFechasVivas)];
    return HttpResponse.json({
      items: todos.slice(offset, offset + limit),
      totalCount: todos.length,
      hasMore: offset + limit < todos.length,
    });
  }),

  // POST social-training/challenges → { challenge }, Y SE QUEDA EN LA LISTA.
  http.post(`${API}/social-training/challenges`, async ({ request }) => {
    const cuerpo = (await request.json()) as {
      name?: string;
      metric?: string;
      goal?: number;
      unit?: string;
      endAtUtc?: string;
      reward?: string | null;
    };
    if (!cuerpo?.name || !cuerpo.goal || !cuerpo.endAtUtc) {
      return HttpResponse.json(
        { error: 'Un reto necesita nombre, meta y fecha de fin' },
        { status: 400 },
      );
    }
    const challenge = {
      id: `chl-nuevo-${creados.length + 1}`,
      name: cuerpo.name,
      metric: (cuerpo.metric ?? 'distance') as ChallengeFixture['metric'],
      goal: cuerpo.goal,
      unit: cuerpo.unit ?? 'm',
      // Quien lo crea es el primero dentro: un reto con cero participantes recién
      // creado por alguien que sí está en él sería una cuenta que no cuadra.
      participantCount: 1,
      joined: true,
      startAtUtc: new Date().toISOString(),
      endAtUtc: cuerpo.endAtUtc,
      progress: 0,
      ...(cuerpo.reward ? { reward: cuerpo.reward } : {}),
    } as ChallengeFixture;
    creados.unshift(challenge);
    return HttpResponse.json({ challenge }, { status: 201 });
  }),

  // POST social-training/challenges/:challengeId/join → { challenge }
  http.post(`${API}/social-training/challenges/:challengeId/join`, ({ params }) => {
    const id = String(params.challengeId);
    const found = [...creados, ...challengesFx.items].find((c) => c.id === id) as
      | ChallengeFixture
      | undefined;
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
