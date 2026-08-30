// Un DEPORTISTA no puede ver el negocio de un entrenador ni su lista de atletas.
//
// ─────────────────────────────────────────────────────────────────────────────
// EL FALLO
//
// Laurent: «falta el apartado de negocio de la parte derecha si es entrenador; si es
// deportista no debe salir». La segunda mitad es la grave, y estaba pasando.
//
// `home-con-mensajes.tsx` llevaba escrito este comentario:
//
//     «Un ATLETA no tiene negocio: la consulta devuelve vacio o falla, `negocioDelInicio` da
//      `undefined` y la tarjeta no se pinta. No hace falta preguntar por el rol aqui.»
//
// **Es falso, y medido.** `useBusinessDashboardQuery` no tiene `enabled` —se lanza para todo
// el mundo que abra el inicio— y su handler de MSW responde 200 con facturación inventada sin
// mirar quién pregunta. Con los mocks encendidos, que es como se ve la beta, un deportista
// veía el panel de negocio de un entrenador.
//
// Y lo mismo con «Mis atletas», que nadie había mirado: `useAthletesQuery` tampoco pregunta
// por el rol. Ése es el peor de los dos — `use-viewer-role.ts` deja escrito que caer a
// «deportista» es «el lado seguro, porque enseñar de más el roster de un entrenador sería
// peor», y era exactamente lo que pasaba por la otra puerta.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ SE PRUEBAN LOS HELPERS Y NO LA PANTALLA
//
// El primer intento renderizaba `HomeConMensajes` entero. No sirve: esa capa navega y consulta,
// así que en pruebas hace falta el router de Next Y que MSW resuelva URLs relativas, que en
// Node no resuelve. La pantalla salía vacía y la ausencia de «Negocio» era cierta por la razón
// equivocada — una prueba que pasa por accidente.
//
// El gate vive en los helpers puros de `components/home/`, que es el patrón que el propio
// proyecto ya usa (`negocioDelInicio`, `atletasDelInicio`, `fasesDeLaTemporada`). Ahí se
// prueba la DECISIÓN, que es lo que se quiere proteger.
//
// LO QUE ESTO NO ES: seguridad. El rol vive en `localStorage` (`tv_active_role_v1`) y se edita
// desde la consola en cinco segundos; el backend aún no sirve `GET /users/me/context`. Esto es
// presentación. Si «Negocio» llevara facturación real, tiene que negarlo el endpoint.

import { describe, expect, it } from 'vitest';

import { atletasDelInicio } from '@/components/home/atletas-del-home';
import { negocioDelInicio } from '@/components/home/negocio-del-home';

/** Panel de negocio con la forma mínima que el helper lee. */
const PANEL = {
  month: '2026-04',
  currency: 'EUR',
  recurringRevenue: { currentCents: 250000, previousCents: 200000 },
  revenueTrend: [{ amountCents: 100 }, { amountCents: 200 }],
  activeClients: 12,
  clientFlow: { newThisMonth: 2 },
  sessionsThisWeek: 8,
  collections: { outstandingCents: 15000 },
} as never;

const ATLETAS = [
  {
    id: 'a1',
    name: 'Ana Ruiz',
    sport: 'running',
    weekLoad: 300,
    plannedLoad: 250,
    completedSessions: 3,
    plannedSessions: 4,
  },
] as never;

describe('el negocio es del entrenador, no del deportista', () => {
  it('un DEPORTISTA no recibe negocio, aunque el panel venga lleno', () => {
    // Que el panel venga LLENO es la parte que importa: el fallo era justamente que la
    // consulta traía datos y nadie preguntaba de quién eran.
    expect(negocioDelInicio(PANEL, false)).toBeUndefined();
  });

  // CONTROL. Sin esto, devolver `undefined` siempre pasaría en verde — y habríamos «arreglado»
  // el inicio escondiéndole el negocio también al entrenador, que es a quien le sirve.
  it('un ENTRENADOR sí lo recibe (control)', () => {
    expect(negocioDelInicio(PANEL, true)).toBeDefined();
  });

  it('y sin panel no hay negocio ni siendo entrenador', () => {
    expect(negocioDelInicio(undefined, true)).toBeUndefined();
  });
});

describe('la lista de atletas es del entrenador', () => {
  it('un DEPORTISTA no recibe el roster, aunque la lista venga llena', () => {
    expect(atletasDelInicio(ATLETAS, false)).toBeUndefined();
  });

  it('un ENTRENADOR sí lo recibe (control)', () => {
    expect(atletasDelInicio(ATLETAS, true)).toBeDefined();
  });

  it('y una lista vacía no pinta tarjeta ni siendo entrenador', () => {
    expect(atletasDelInicio([], true)).toBeUndefined();
    expect(atletasDelInicio(undefined, true)).toBeUndefined();
  });
});
