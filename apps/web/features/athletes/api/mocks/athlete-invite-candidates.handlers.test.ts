// Test de MOCKS — buscar a quién invitar (GET athletes/invitations/candidates).
//
// ESTE ARCHIVO ES LA SPEC DEL ENDPOINT. El backend no lo ha implementado todavía; cuando
// lo haga, éstos son los casos que tiene que cumplir. Por eso cada `it` describe una
// REGLA (acentos, prefijo de palabra, correo exacto, círculo de visibilidad, relación,
// tope) y no un detalle del fixture.
//
// Import dinámico tras fijar la env var: handler y cliente resuelven su URL base al cargar.

import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

type Contract = typeof import('../contracts/athlete-invite-candidates.contract');

let server: ReturnType<typeof setupServer>;
let contract: Contract;

beforeAll(async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = 'http://localhost/api/v1';
  const { athletesHandlers } = await import('../../mocks');
  contract = await import('../contracts/athlete-invite-candidates.contract');
  server = setupServer(...athletesHandlers);
  server.listen({ onUnhandledRequest: 'error' });
});

afterEach(() => server.resetHandlers());
afterAll(() => {
  server.close();
  process.env.NEXT_PUBLIC_API_BASE_URL = undefined;
});

const buscar = (q: string, limit?: number) => contract.getInviteCandidates({ q, limit });
const nombres = (items: { name: string }[]) => items.map((i) => i.name);

describe('mock buscador de invitables · GET athletes/invitations/candidates', () => {
  // ─── Lo que pidió Laurent: escribir el nombre y que aparezca la gente ───────────

  it('busca POR NOMBRE y devuelve la ficha completa para pintar la fila', async () => {
    // "navas" es apellido y no empieza ningún handle: aísla la búsqueda por nombre.
    const { items } = await buscar('navas');
    expect(items.length).toBeGreaterThan(0);
    const sergio = items[0];
    // Todo lo que la fila necesita: foto (o iniciales) y nombre; debajo, handle o correo.
    expect(sergio?.name).toBe('Sergio Navas');
    expect(sergio?.initials).toBe('SN');
    expect(sergio?.handle).toBeTruthy();
    expect(sergio?.matchedOn).toBe('name');
  });

  it('cuando casan nombre y handle a la vez, `matchedOn` dice el más preciso', async () => {
    // "sergio" casa el nombre de pila Y el handle `sergio_navas`. La segunda línea de la
    // fila enseña el handle, así que `matchedOn` tiene que decir 'handle' o el texto de
    // debajo no cuadraría con el motivo por el que salió.
    const { items } = await buscar('sergio');
    expect(items[0]?.matchedOn).toBe('handle');
  });

  /**
   * EL CASO QUE HACE ÚTIL AL BUSCADOR EN ESPAÑOL. Nadie escribe tildes en un buscador:
   * si "lucia" no encuentra a "Lucía", el campo no sirve para nada en este idioma.
   */
  it('SIN ACENTO encuentra a quien SÍ lo lleva (lucia → Lucía, nuria → Núria)', async () => {
    const lucias = await buscar('lucia');
    expect(nombres(lucias.items)).toEqual(
      expect.arrayContaining(['Lucía Gómez', 'Lucía Pons', 'Luciano Bravo']),
    );

    const nurias = await buscar('nuria');
    expect(nombres(nurias.items)).toContain('Núria Vidal');

    // Y al revés: escribirlo CON tilde también encuentra. La normalización va en los dos
    // lados de la comparación, no sólo en la consulta.
    const conTilde = await buscar('lucía');
    expect(nombres(conTilde.items)).toContain('Lucía Gómez');
  });

  it('encuentra por apellido, no sólo por el nombre de pila', async () => {
    const { items } = await buscar('gom');
    expect(nombres(items)).toContain('Lucía Gómez');
  });

  it('busca por HANDLE, con arroba o sin ella', async () => {
    const sin = await buscar('lucia_pons');
    const con = await buscar('@lucia_pons');
    expect(nombres(sin.items)).toContain('Lucía Pons');
    expect(nombres(con.items)).toEqual(nombres(sin.items));
    expect(con.items[0]?.matchedOn).toBe('handle');
  });

  // ─── Relación: sin esto la lista miente ────────────────────────────────────────

  it('marca a quien YA ENTRENA CONTIGO en vez de esconderlo', async () => {
    const { items } = await buscar('lucia');
    const gomez = items.find((i) => i.name === 'Lucía Gómez');
    // Sale (si no, el entrenador cree que no está en TrainingView)…
    expect(gomez).toBeDefined();
    // …pero dice que ya es tuya, y por eso la interfaz no deja volver a invitarla.
    expect(gomez?.relation).toBe('already_athlete');
  });

  it('marca a quien YA TIENE UNA INVITACIÓN TUYA pendiente', async () => {
    const { items } = await buscar('carla');
    expect(items.find((i) => i.name === 'Carla Ortega')?.relation).toBe('already_invited');
  });

  it('marca tu propia cuenta como `self`', async () => {
    const { items } = await buscar('@coach');
    expect(items[0]?.relation).toBe('self');
  });

  it('a quien no conoces de nada lo marca `invitable`', async () => {
    const { items } = await buscar('lucia_pons');
    expect(items[0]?.relation).toBe('invitable');
  });

  // ─── Desambiguación ────────────────────────────────────────────────────────────

  it('dos personas con el MISMO nombre se distinguen por handle y contexto', async () => {
    const { items } = await buscar('navas');
    const sergios = items.filter((i) => i.name === 'Sergio Navas');
    expect(sergios).toHaveLength(2);
    expect(new Set(sergios.map((s) => s.handle)).size).toBe(2);
    expect(new Set(sergios.map((s) => s.contextLabel)).size).toBe(2);
  });

  // ─── PRIVACIDAD: las reglas del contrato, ejecutables ──────────────────────────

  /**
   * La regla que impide que esto sea un enumerador de usuarios. Héctor Ramos no está en
   * tu círculo y no se ha marcado localizable: por nombre NO existe. Sólo aparece si ya
   * sabías su correo entero — y entonces no se te está revelando nada.
   */
  it('quien no es tuyo y no quiere ser localizable NO sale por nombre', async () => {
    const porNombre = await buscar('hector');
    expect(nombres(porNombre.items)).not.toContain('Héctor Ramos');

    const porHandle = await buscar('hramos');
    expect(nombres(porHandle.items)).not.toContain('Héctor Ramos');

    const porCorreo = await buscar('hector.ramos@mail.es');
    expect(nombres(porCorreo.items)).toContain('Héctor Ramos');
  });

  it('el correo se busca ENTERO: un prefijo o el dominio suelto no encuentran a nadie', async () => {
    const prefijo = await buscar('hector.ramos@');
    expect(nombres(prefijo.items)).not.toContain('Héctor Ramos');

    const dominio = await buscar('mail.es');
    expect(nombres(dominio.items)).not.toContain('Héctor Ramos');

    const trozo = await buscar('ramos@mail.es');
    expect(nombres(trozo.items)).not.toContain('Héctor Ramos');
  });

  it('un acierto por correo de alguien de FUERA de tu círculo va sin handle ni contexto', async () => {
    const { items } = await buscar('hector.ramos@mail.es');
    const hector = items[0];
    expect(hector?.name).toBe('Héctor Ramos');
    expect(hector?.handle).toBeNull();
    expect(hector?.contextLabel).toBeNull();
    // El correo sí vuelve: es literalmente lo que acabas de escribir.
    expect(hector?.email).toBe('hector.ramos@mail.es');
    expect(hector?.matchedOn).toBe('email');
  });

  it('el correo NO se devuelve cuando has encontrado a alguien por su nombre', async () => {
    const { items } = await buscar('lucia');
    expect(items.every((i) => i.email === null)).toBe(true);
  });

  it('la coincidencia es por PREFIJO DE PALABRA, nunca por subcadena', async () => {
    // "ome" está dentro de "Gómez" pero no empieza ninguna palabra: no barre el directorio.
    const dentro = await buscar('ome');
    expect(nombres(dentro.items)).not.toContain('Lucía Gómez');
    // El prefijo del apellido sí.
    const prefijo = await buscar('gome');
    expect(nombres(prefijo.items)).toContain('Lucía Gómez');
  });

  // ─── Tope y consulta corta ─────────────────────────────────────────────────────

  it('respeta el `limit` y avisa con `hasMore` en vez de paginar', async () => {
    const { items, hasMore } = await buscar('elena', 1);
    expect(items).toHaveLength(1);
    expect(hasMore).toBe(true);

    const amplio = await buscar('elena', 10);
    expect(amplio.items.length).toBeGreaterThan(1);
    expect(amplio.hasMore).toBe(false);
  });

  it('nunca devuelve más de MAX_CANDIDATE_RESULTS aunque se pida más', async () => {
    const { items } = await buscar('e', 999).catch(() => ({ items: [] }));
    // (con 'e' falla por corta; el tope se comprueba con un término válido)
    expect(items).toHaveLength(0);

    const muchos = await buscar('el', 999);
    expect(muchos.items.length).toBeLessThanOrEqual(contract.MAX_CANDIDATE_RESULTS);
  });

  /**
   * 400 tipado y NO un 200 vacío: "no hay nadie así" y "no has buscado nada" son dos
   * frases distintas en pantalla y no pueden compartir respuesta.
   */
  it('una consulta más corta que el mínimo es un 400 tipado, no una lista vacía', async () => {
    await expect(buscar('l')).rejects.toMatchObject({
      code: 'query_too_short',
    });
    await expect(buscar('  ')).rejects.toMatchObject({
      code: 'query_too_short',
    });
    // Y el mínimo del mock es EXACTAMENTE el que declara el contrato.
    expect(contract.MIN_QUERY_LENGTH).toBe(2);
    await expect(buscar('lu')).resolves.toBeDefined();
  });

  it('sin coincidencias devuelve 200 con lista vacía (que es un estado, no un error)', async () => {
    const { items, hasMore } = await buscar('zzzzq');
    expect(items).toEqual([]);
    expect(hasMore).toBe(false);
  });

  // ─── Orden ─────────────────────────────────────────────────────────────────────

  it('ordena poniendo primero la coincidencia menos ambigua', async () => {
    // Con un correo exacto, ese resultado va el primero aunque haya más gente que case.
    const { items } = await buscar('lucia.pons@gmail.com');
    expect(items[0]?.name).toBe('Lucía Pons');
    expect(items[0]?.matchedOn).toBe('email');
  });

  // ─── Forma de la respuesta ─────────────────────────────────────────────────────

  it('la respuesta pasa el contrato .strict() y hace eco del término normalizado', async () => {
    const respuesta = await buscar('  @Lucía  ');
    // El parse lo hace `getInviteCandidates`: si llegara un campo de más, esto ya habría
    // reventado. El eco confirma que el servidor normaliza (sin tilde, sin arroba).
    expect(respuesta.query).toBe('lucia');
    expect(respuesta.items.length).toBeGreaterThan(0);
  });

  it('acepta avatares reales (URL o data:) y `null` sin avatar', async () => {
    const { items } = await buscar('lucia');
    const conFoto = items.find((i) => i.avatarUrl !== null);
    expect(conFoto?.avatarUrl).toMatch(/^data:image\/svg\+xml/);
    expect(items.some((i) => i.avatarUrl === null)).toBe(true);
  });
});
