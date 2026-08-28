// Los dos MSW tienen que servir LO MISMO.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ EXISTE ESTA PRUEBA
//
// Hay dos arranques de MSW y no son intercambiables:
//
//   · `lib/api/mocks/browser.ts` — el service worker. Actúa en `transport=direct`.
//   · `lib/api/mocks/server.ts`  — MSW de Node. Actúa en `transport=proxy`, o sea cuando
//     el navegador pide al BFF y es el servidor de Next quien sale a la red.
//
// A `server.ts` le faltaban TRES grupos que `browser.ts` sí tenía: `athletesHandlers`,
// `invitationsHandlers` y `accessGrantsHandlers`. Consecuencia: las mismas pantallas se
// comportaban distinto según el transporte — en modo directo se mockeaban, y en proxy se
// escapaban al backend real y daban error.
//
// Donde se veía: `/es/athletes` en local salía con «No se pudo cargar tu lista de
// atletas», así que esa pantalla NO SE PODÍA DISEÑAR sin un backend delante.
//
// Es un fallo silencioso de manual: nada rojo, nada en consola, y la diferencia sólo
// aparece cuando alguien abre la pantalla en el transporte equivocado. Esta prueba lo hace
// ruidoso.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const RAIZ = join(process.cwd(), 'lib', 'api', 'mocks');

/**
 * Los grupos de handlers que un fichero importa, leídos del TEXTO y no del módulo.
 *
 * Se lee el fuente a propósito: importar `browser.ts` en un test arrancaría el service
 * worker, y lo que se quiere comparar es la LISTA, no el comportamiento.
 *
 * Sólo cuentan los que se esparcen en el array (`...xHandlers`): `browser.ts` exporta
 * además una función llamada `ensureAdminHandlers`, que no es un grupo de handlers y que
 * una comparación por nombre metía como falso positivo.
 */
function gruposDe(fichero: string): Set<string> {
  const fuente = readFileSync(join(RAIZ, fichero), 'utf8');
  const grupos = new Set<string>();
  for (const m of fuente.matchAll(/\.\.\.(\w+Handlers)\b/g)) {
    grupos.add(m[1] as string);
  }
  return grupos;
}

describe('MSW · el navegador y el servidor sirven lo mismo', () => {
  const enNavegador = gruposDe('browser.ts');
  const enServidor = gruposDe('server.ts');

  it('la sonda encuentra grupos en los dos ficheros', () => {
    // CONTROL. Sin esto, un cambio de sintaxis dejaría los dos conjuntos vacíos y la
    // comparación de abajo pasaría siempre — que es exactamente el verde que no prueba
    // nada.
    expect(enNavegador.size).toBeGreaterThan(10);
    expect(enServidor.size).toBeGreaterThan(10);
  });

  it('a `server.ts` no le falta ningún grupo de `browser.ts`', () => {
    const faltan = [...enNavegador].filter((g) => !enServidor.has(g)).sort();
    expect(faltan, `server.ts no sirve: ${faltan.join(', ')}`).toEqual([]);
  });

  it('a `browser.ts` no le falta ningún grupo de `server.ts`', () => {
    // La dirección contraria importa igual: un handler sólo en el servidor haría que la
    // pantalla funcionara en proxy y fallara en directo.
    const faltan = [...enServidor].filter((g) => !enNavegador.has(g)).sort();
    expect(faltan, `browser.ts no sirve: ${faltan.join(', ')}`).toEqual([]);
  });
});
