// El Service Worker que se sirve en `/sw.js`.
//
// ─────────────────────────────────────────────────────────────────────────────
// EL FALLO QUE ESTA PRUEBA IMPIDE QUE VUELVA
//
// `isOffline` es una constante del lado servidor —sale de `?offline=true`— y se usaba dentro
// de la plantilla del script SIN interpolar. Al Service Worker le llegaba el identificador
// crudo `isOffline`, que allí no existe.
//
// Las dos consecuencias son mudas:
//   · en `activate`, el `ReferenceError` rechaza la promesa del `waitUntil`, así que
//     `clients.claim()` NO SE EJECUTA NUNCA y el worker no toma el control de las pestañas
//     que ya estaban abiertas;
//   · en `fetch`, cada petición de la aplicación entra en un listener que lanza antes de
//     llegar a su propio `return`.
//
// Los errores de un Service Worker van a SU consola, no a la de la página, y la aplicación
// se ve bien. Por eso llevaba ahí sin que nadie lo notara.
//
// Un fichero generado por concatenación de texto no lo protege ni el compilador ni el
// linter: para el compilador es una cadena. Esta prueba es el único sitio donde puede
// saltar.

import { describe, expect, it } from 'vitest';

import { GET } from '@/app/sw.js/route';

const sirve = async (url: string) => (await GET(new Request(url))).text();

describe('/sw.js', () => {
  it('declara `isOffline` en el propio script', async () => {
    expect(await sirve('http://localhost:3100/sw.js')).toContain('const isOffline = false;');
  });

  it('CONTROL · `?offline=true` la declara a true', async () => {
    // Sin esto, escribir `const isOffline = false;` a pelo pasaría la prueba anterior y la
    // bandera dejaría de significar nada.
    expect(await sirve('http://localhost:3100/sw.js?offline=true')).toContain(
      'const isOffline = true;',
    );
  });

  it('no queda ningún identificador del servidor sin interpolar', async () => {
    // La forma general del fallo: una variable de este fichero escrita dentro de la
    // plantilla sin `${}`. Se comprueba que toda mención a `isOffline` en el script es o su
    // declaración o un uso, nunca una interpolación olvidada que emita otra declaración.
    const script = await sirve('http://localhost:3100/sw.js');
    const declaraciones = script.match(/const isOffline = (true|false);/g) ?? [];
    expect(declaraciones).toHaveLength(1);
    // Y todo lo que usa la bandera va DESPUÉS de declararla.
    const donde = script.indexOf('const isOffline =');
    const usos = [...script.matchAll(/!isOffline/g)].map((m) => m.index ?? -1);
    expect(usos.length).toBeGreaterThan(0);
    for (const u of usos) expect(u).toBeGreaterThan(donde);
  });

  it('carga MSW cuando el modo mock está activo, y no cuando no', async () => {
    // El `importScripts` es lo que mete el worker de MSW dentro de éste. Si desapareciera,
    // los mocks del navegador dejarían de funcionar enteros.
    const previo = process.env.NEXT_PUBLIC_MOCK_API;
    try {
      process.env.NEXT_PUBLIC_MOCK_API = 'true';
      expect(await sirve('http://localhost:3100/sw.js')).toContain(
        "importScripts('/mockServiceWorker.js')",
      );
      process.env.NEXT_PUBLIC_MOCK_API = 'false';
      // Se comprueba el `importScripts`, no la palabra suelta: el propio worker menciona
      // «mockServiceWorker» en el filtro que excluye esa ruta de su caché.
      expect(await sirve('http://localhost:3100/sw.js')).not.toContain('importScripts(');
    } finally {
      process.env.NEXT_PUBLIC_MOCK_API = previo;
    }
  });
});
