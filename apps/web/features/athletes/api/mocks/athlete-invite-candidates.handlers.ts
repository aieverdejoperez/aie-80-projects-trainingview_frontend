// MSW handlers — BUSCAR A QUIÉN INVITAR (GET athletes/invitations/candidates).
//
// FRONTEND-FIRST: el endpoint no existe en el AppApi. Este mock IMPLEMENTA la semántica
// del contrato (`athlete-invite-candidates.contract.ts`) de verdad —normalización de
// acentos, prefijo de palabra, correo exacto, círculo de visibilidad, relación, tope— y
// no devuelve un JSON fijo. El motivo es doble:
//
//   1. Un mock que devuelve siempre la misma lista deja sin escribir la mitad de la
//      pantalla: "sin resultados", "ya entrena contigo", "afina la búsqueda" no se
//      pueden diseñar contra un mock que siempre dice tres nombres.
//   2. Es la SPEC EJECUTABLE. Cuando el backend implemente la ruta, el test de este
//      handler (`athlete-invite-candidates.handlers.test.ts`) es la lista de casos que
//      tiene que cumplir. Si el mock hace trampas, la spec no vale nada.
//
// La URL base se resuelve con `getApiBaseUrl()` y nunca leyendo `process.env` directo:
// en modo proxy MSW no intercepta si la base no coincide (CLAUDE.md §3).

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse, delay } from 'msw';
import candidatesFx from './fixtures/athlete-invite-candidates.json';
import requestsFx from './fixtures/athlete-requests.json';
import athletesFx from './fixtures/athletes.json';

const API = getApiBaseUrl();

/**
 * Espejo de las constantes del contrato. Se declaran aquí para que el mock no arrastre
 * `apiClient` (y con él ky y el arranque del Service Worker) dentro del bundle de mocks.
 * El test comprueba que siguen coincidiendo con las del contrato: si alguien cambia una,
 * el test cae y no se descubre en producción.
 */
const MIN_Q = 2;
const MAX_LIMIT = 10;
const DEFAULT_LIMIT = 8;

/** Handle del entrenador autenticado en el mock. Mismo valor que en el POST de invitación. */
const MI_HANDLE = 'coach';

/**
 * Consulta reservada del MOCK (no del contrato) para poder ver el estado de error de la
 * pantalla sin tirar el backend. No la escribe nadie por accidente.
 */
const Q_FORZAR_ERROR = '!error';

/** Latencia simulada: sin ella el estado "buscando…" no llega a pintarse nunca y nadie lo revisa. */
const LATENCIA_MS = process.env.NODE_ENV === 'test' ? 0 : 160;

/**
 * Normaliza para comparar: minúsculas, sin acentos y sin la arroba de delante.
 *
 * Lo de los acentos NO es un detalle: en español nadie escribe "Lucía" con tilde en un
 * buscador. Sin `NFD` + quitar diacríticos, "lucia" no encuentra a "Lucía", "nuria" no
 * encuentra a "Núria" y el buscador es inservible en el idioma en el que se usa.
 * `\p{Diacritic}` cubre también la diéresis y la cedilla (Núria, Pau Ginés, Berta Nadal).
 * La eñe se conserva como letra propia: "n" no debe encontrar "ñ" ni al revés.
 */
function normaliza(valor: string): string {
  return valor
    .trim()
    .toLowerCase()
    .replace(/^@+/, '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '');
}

/** ¿Parece un correo COMPLETO? Sólo entonces se busca por correo (regla 1 de privacidad). */
function esCorreoCompleto(q: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(q);
}

type Persona = (typeof candidatesFx)['people'][number];

/**
 * Relación con el entrenador autenticado. Se DERIVA cruzando con los mismos fixtures que
 * usa el resto de la feature —el roster y las invitaciones enviadas— en vez de guardarla
 * en el directorio: si se guardara, aceptar una solicitud dejaría al buscador diciendo
 * "invitable" sobre alguien que ya entrena contigo.
 */
function relacionDe(
  persona: Persona,
): 'invitable' | 'already_athlete' | 'already_invited' | 'self' {
  const handle = normaliza(persona.handle);
  if (handle === MI_HANDLE) return 'self';
  if (athletesFx.athletes.some((a) => normaliza(a.handle) === handle)) return 'already_athlete';
  if (requestsFx.sent.some((r) => normaliza(r.name) === normaliza(persona.name))) {
    return 'already_invited';
  }
  return 'invitable';
}

/**
 * ¿Casa por nombre? PREFIJO DE PALABRA, no subcadena (regla 4 de privacidad): "gom"
 * encuentra "Lucía Gómez" y "ome" no encuentra a nadie. Buscar por subcadena convierte
 * dos letras en un barrido del directorio.
 */
function casaNombre(nombre: string, q: string): boolean {
  return normaliza(nombre)
    .split(/[\s'-]+/)
    .some((palabra) => palabra.startsWith(q));
}

/**
 * Orden de relevancia. No es cosmético: en un desplegable de 8 filas, quien busca mira
 * las dos primeras. El correo exacto va primero porque es la coincidencia menos ambigua
 * que existe; el handle antes que el nombre porque un handle es único y un nombre no.
 */
function rango(persona: Persona, q: string, porCorreo: boolean): number {
  if (porCorreo) return 0;
  if (normaliza(persona.handle).startsWith(q)) return 1;
  if (normaliza(persona.name).startsWith(q)) return 2;
  return 3;
}

export const athleteInviteCandidatesHandlers = [
  http.get(`${API}/athletes/invitations/candidates`, async ({ request }) => {
    const url = new URL(request.url);
    const crudo = url.searchParams.get('q') ?? '';

    if (crudo.trim() === Q_FORZAR_ERROR) {
      return HttpResponse.json({ error: 'mock: fallo forzado' }, { status: 500 });
    }

    const q = normaliza(crudo);

    // Consulta corta → 400 tipado, NUNCA un 200 con lista vacía: "no hay nadie así" y
    // "no has buscado nada" son dos frases distintas en pantalla y no pueden compartir
    // respuesta. El cliente no debería llegar aquí (tiene el mismo mínimo).
    if (q.length < MIN_Q) {
      return HttpResponse.json({ code: 'query_too_short' }, { status: 400 });
    }

    const limitCrudo = Number(url.searchParams.get('limit') ?? DEFAULT_LIMIT);
    const limit = Number.isFinite(limitCrudo)
      ? Math.min(Math.max(Math.trunc(limitCrudo), 1), MAX_LIMIT)
      : DEFAULT_LIMIT;

    const buscaCorreo = esCorreoCompleto(q);

    const encontrados = candidatesFx.people.flatMap((persona) => {
      // Correo: coincidencia EXACTA y completa, y sólo si lo que se escribió es un correo
      // entero. Un prefijo ("lucia@") no encuentra a nadie por correo — es la regla que
      // impide usar esto como enumerador de cuentas.
      const porCorreo = buscaCorreo && normaliza(persona.email) === q;

      // Nombre y handle: sólo de quien puedes ver — tu círculo o quien se ha marcado
      // localizable. Héctor Ramos no es ninguna de las dos cosas y por eso NO sale
      // escribiendo "hector": sólo con su correo entero.
      const visible = persona._discoverable || persona._inCircle;
      const porNombreOHandle =
        visible && (casaNombre(persona.name, q) || normaliza(persona.handle).startsWith(q));

      if (!porCorreo && !porNombreOHandle) return [];

      // Acierto por correo de alguien de FUERA de tu círculo → ficha mínima: nombre,
      // iniciales y foto. Sin handle y sin contexto (regla 2): ya sabías su correo, pero
      // eso no te da derecho a su identidad pública ni a saber con quién comparte grupo.
      const minima = porCorreo && !persona._inCircle;

      return [
        {
          id: persona.id,
          name: persona.name,
          handle: minima ? null : persona.handle,
          // El correo sólo se devuelve cuando la consulta ERA ese correo: se le está
          // devolviendo al entrenador lo que él mismo escribió, no revelando nada.
          email: porCorreo ? persona.email : null,
          initials: persona.initials,
          avatarUrl: persona.avatarUrl,
          contextLabel: minima ? null : persona.contextLabel,
          relation: relacionDe(persona),
          matchedOn: porCorreo
            ? ('email' as const)
            : normaliza(persona.handle).startsWith(q)
              ? ('handle' as const)
              : ('name' as const),
          _rango: rango(persona, q, porCorreo),
        },
      ];
    });

    encontrados.sort((a, b) => a._rango - b._rango || a.name.localeCompare(b.name, 'es'));

    // `hasMore` se calcula ANTES de recortar. La interfaz no pagina: pide precisión.
    const hasMore = encontrados.length > limit;
    const items = encontrados.slice(0, limit).map(({ _rango, ...item }) => item);

    await delay(LATENCIA_MS);
    return HttpResponse.json({ query: q, items, hasMore });
  }),
];
