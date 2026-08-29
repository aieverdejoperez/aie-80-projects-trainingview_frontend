// Intentar el servicio real y caer al respaldo: el `.catch` sólo cubría la mitad.
//
// ─────────────────────────────────────────────────────────────────────────────
// EL FALLO
//
// Los handlers de SIKU no sirven un mock: hacen `bypass` al servicio real y sólo caen al
// respaldo si el `fetch` falla:
//
//     return fetch(bypass(request)).then((res) => res).catch(() => RESPALDO)
//
// Un `fetch` sólo RECHAZA cuando la petición no llega a ninguna parte. Un 404, un 500 o un
// 503 **resuelven** con `res.ok === false`, así que ese `.catch` no se dispara y el handler
// devuelve la respuesta mala tal cual. El respaldo parecía cubrirlo y cubría la mitad.
//
// Consecuencia medida el 29-08-2026: con el servicio de SIKU sin levantar,
// `GET /api/siku/daily` devolvía el HTML 404 de Next y la banda del consejo del inicio no
// se ha podido ver NUNCA. Y el diagnóstico costó dos ciclos porque el síntoma —«MSW no
// intercepta»— apuntaba a otro sitio: un handler de prueba en `/api/siku/prueba` responde
// perfectamente. MSW interceptaba; era el propio handler el que iba a la red.
//
// El caso de CONTROL es el del 404: sin él, un helper que devolviera siempre la respuesta
// del servicio pasaría las demás.

import { afterEach, describe, expect, it, vi } from 'vitest';

import { servicioRealORespaldo } from './servicio-real';

const RESPALDO = () => new Response('respaldo', { status: 200 });
const peticion = () => new Request('http://localhost:3300/api/siku/daily');

afterEach(() => {
  vi.unstubAllGlobals();
});

/**
 * Deja `fetch` devolviendo lo que se le diga, y CONSUMIENDO el cuerpo de la petición.
 *
 * Lo segundo no es un adorno: un `fetch` de verdad lee el cuerpo, y sin eso la prueba del
 * clonado pasaba igual con `request` que con `request.clone()` — o sea que no comprobaba
 * nada. Se descubrió sabotéandola: quitar el `.clone()` no la ponía roja.
 */
function conFetch(resultado: Response | Error) {
  const espia = vi.fn(async (entrada: Request) => {
    if (entrada.body) await entrada.text();
    if (resultado instanceof Error) throw resultado;
    return resultado;
  });
  vi.stubGlobal('fetch', espia);
  return espia;
}

describe('servicioRealORespaldo', () => {
  it('si el servicio ATIENDE, se devuelve lo suyo', async () => {
    conFetch(new Response('del servicio', { status: 200 }));
    const r = await servicioRealORespaldo(peticion(), RESPALDO);
    expect(await r.text()).toBe('del servicio');
  });

  it('CONTROL · un 404 NO es un error de red, y aun así cae al respaldo', async () => {
    // Ésta es la que importa: es exactamente lo que pasaba en local, y el `.catch` no la
    // veía porque `fetch` resuelve.
    conFetch(new Response('<!DOCTYPE html>', { status: 404 }));
    const r = await servicioRealORespaldo(peticion(), RESPALDO);
    expect(await r.text()).toBe('respaldo');
  });

  it('un 503 tampoco pasa: el servicio contesta, pero no atiende', async () => {
    conFetch(new Response('sin clave', { status: 503 }));
    expect(await (await servicioRealORespaldo(peticion(), RESPALDO)).text()).toBe('respaldo');
  });

  it('y si el `fetch` rechaza —sin red, DNS, CORS— también', async () => {
    conFetch(new TypeError('Failed to fetch'));
    expect(await (await servicioRealORespaldo(peticion(), RESPALDO)).text()).toBe('respaldo');
  });

  it('CONTROL · el respaldo NO se construye cuando el servicio atiende', async () => {
    // Es una función y no un valor a propósito: construirlo siempre significaría parsear su
    // fixture contra el esquema en cada petición que el servicio sí contesta.
    conFetch(new Response('del servicio', { status: 200 }));
    const respaldo = vi.fn(RESPALDO);
    await servicioRealORespaldo(peticion(), respaldo);
    expect(respaldo).not.toHaveBeenCalled();
  });

  // NO hay prueba del clonado, y es a propósito: se escribió una, se saboteó quitando el
  // `.clone()`, y no se puso roja ni con este `fetch` que sí lee el cuerpo. `bypass()`
  // construye su propia petición, así que no había nada que proteger. La prueba pasaba sin
  // medir nada y el `.clone()` se ha quitado con ella.
});
